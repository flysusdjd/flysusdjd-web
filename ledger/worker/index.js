/**
 * 家庭记账本 — Cloudflare Worker (API)
 * Family Ledger — Cloudflare Worker (API)
 *
 * 设计要点 / Design notes
 * 1. 密码永不出浏览器：前端做 600k 次 PBKDF2，只把拉伸结果 authHash 发上来。
 *    Password never leaves the browser: the client runs PBKDF2 (600k) and posts only `authHash`.
 * 2. Worker 只做一次 HMAC-SHA256(pepper, authHash)（约 0.1ms），远低于 10ms CPU 预算。
 *    The worker adds one HMAC with a server-side pepper (~0.1 ms), well inside the CPU budget.
 * 3. 「合并」是视图不是复制：entries.household_id + created_by，个人/家庭只是不同的 WHERE。
 *    "Merge" is a view, not a copy: entries.household_id + created_by, filtered by scope.
 * 4. 金额用整数分。Money is integer cents.
 */

const JSON_HEADERS = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };

const ok = (data, extra = {}) =>
  new Response(JSON.stringify(data), { status: 200, headers: { ...JSON_HEADERS, ...extra } });

const fail = (status, code, message, extra = {}) =>
  new Response(JSON.stringify({ error: code, message, ...extra }), { status, headers: JSON_HEADERS });

const bad = (message) => fail(400, 'bad_request', message);
const unauth = () => fail(401, 'unauthorized', '请先登录 / Please sign in');
const ownerOnly = () => fail(403, 'forbidden', '仅创建者可以执行此操作');
const contextChanged = () => fail(409, 'context_changed', '账号或账本已切换，请刷新后再操作');

const now = () => Math.floor(Date.now() / 1000);
const uid = () => crypto.randomUUID();

/* ------------------------------------------------------------------ 工具 */

async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function hmacHex(key, text) {
  const k = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(key),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(text));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** 定长比较，避免计时侧信道 / constant-time compare */
function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function parseCookies(request) {
  const raw = request.headers.get('Cookie') || '';
  const out = {};
  for (const part of raw.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

function sessionCookie(token, request, maxAge = 60 * 60 * 24 * 30) {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return `sid=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

const isDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s)
  && Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s;
const isMonth = (s) => /^\d{4}-(0[1-9]|1[0-2])$/.test(s);
const isAmount = (n) => Number.isSafeInteger(n) && n > 0 && n <= 100_000_000;
const clampInt = (v, min, max, dflt) => {
  const n = Number.parseInt(v, 10);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : dflt;
};

/* ------------------------------------------------------------- 账号与会话 */

async function currentUser(request, env) {
  const token = parseCookies(request).sid;
  if (!token) return null;
  const hash = await sha256Hex(token);
  const row = await env.DB.prepare(
    `SELECT s.user_id, s.expires_at, u.username, u.display_name
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ?`,
  )
    .bind(hash)
    .first();
  if (!row) return null;
  if (row.expires_at < now()) {
    await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(hash).run();
    return null;
  }
  const member = await env.DB.prepare(
    `SELECT m.household_id, m.role, h.name AS household_name
       FROM household_members m JOIN households h ON h.id = m.household_id
       LEFT JOIN active_households a ON a.user_id = m.user_id
      WHERE m.user_id = ?
      ORDER BY (m.household_id = ?) DESC, (a.household_id = m.household_id) DESC, m.joined_at DESC, m.rowid DESC LIMIT 1`,
  )
    .bind(row.user_id,request.headers.get('X-Ledger-Book')||'')
    .first();
  return {
    id: row.user_id,
    username: row.username,
    displayName: row.display_name,
    householdId: member?.household_id ?? null,
    householdName: member?.household_name ?? null,
    role: member?.role ?? null,
  };
}

async function startSession(env, userId, request) {
  const token = [...crypto.getRandomValues(new Uint8Array(32))]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  const t = now();
  await env.DB.prepare(
    'INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)',
  )
    .bind(await sha256Hex(token), userId, t, t + 60 * 60 * 24 * 30)
    .run();
  return sessionCookie(token, request);
}

const DEFAULT_CATEGORIES = [
  ['餐饮', '🍚', 'expense'], ['买菜', '🥬', 'expense'], ['交通', '🚌', 'expense'],
  ['日用', '🧴', 'expense'], ['住房', '🏠', 'expense'], ['医疗', '💊', 'expense'],
  ['娱乐', '🎮', 'expense'], ['学习', '📚', 'expense'], ['人情', '🎁', 'expense'],
  ['其他', '📦', 'expense'],
  ['工资', '💰', 'income'], ['奖金', '🎉', 'income'], ['其他收入', '✨', 'income'],
];

function defaultCategories(env, householdId) {
  return DEFAULT_CATEGORIES.map(([name, emoji, direction], i) =>
    env.DB.prepare(
      `INSERT INTO categories (id, household_id, name, emoji, direction, sort)
       SELECT ?, id, ?, ?, ?, ? FROM households WHERE id = ?`,
    ).bind(uid(), name, emoji, direction, i, householdId),
  );
}

/* ------------------------------------------------------------------ 路由 */

async function register(request, env) {
  const body = await request.json().catch(() => null);
  if (!body) return bad('请求格式不对 / Malformed body');

  const username = String(body.username || '').trim().toLowerCase();
  const displayName = String(body.displayName || body.username || '').trim().slice(0, 24);
  const authHash = String(body.authHash || '');

  if (!/^[a-z0-9_]{3,20}$/.test(username)) return bad('用户名 3-20 位，只能用字母数字下划线');
  if (!/^[a-f0-9]{64}$/.test(authHash)) return bad('凭据格式不对 / Bad credential');
  if (!displayName) return bad('请填一个昵称 / Display name required');

  const exists = await env.DB.prepare('SELECT id FROM users WHERE username = ?').bind(username).first();
  if (exists) return fail(409, 'username_taken', '这个用户名已经有人用了');

  const t = now();
  const userId = uid();
  const householdId = uid();
  const pwdHash = await hmacHex(env.AUTH_PEPPER, authHash);

  await env.DB.batch([
    env.DB.prepare(
      'INSERT INTO users (id, username, display_name, pwd_hash, created_at) VALUES (?, ?, ?, ?, ?)',
    ).bind(userId, username, displayName, pwdHash, t),
    ...newHousehold(env, userId, householdId, '我们的家'),
  ]);

  const cookie = await startSession(env, userId, request);
  return ok({ ok: true, user: { id: userId, username, displayName } }, { 'Set-Cookie': cookie });
}

async function login(request, env) {
  const body = await request.json().catch(() => null);
  if (!body) return bad('请求格式不对 / Malformed body');
  const username = String(body.username || '').trim().toLowerCase();
  const authHash = String(body.authHash || '');
  if (!username || !/^[a-f0-9]{64}$/.test(authHash)) return bad('用户名或密码不对');

  const user = await env.DB.prepare(
    'SELECT id, username, display_name, pwd_hash FROM users WHERE username = ?',
  )
    .bind(username)
    .first();

  // 无论用户是否存在都做一次 HMAC，避免用响应时间探测账号 / equal-cost path
  const candidate = await hmacHex(env.AUTH_PEPPER, authHash);
  if (!user || !safeEqual(user.pwd_hash, candidate)) {
    return fail(401, 'bad_credentials', '用户名或密码不对');
  }

  const cookie = await startSession(env, user.id, request);
  return ok(
    { ok: true, user: { id: user.id, username: user.username, displayName: user.display_name } },
    { 'Set-Cookie': cookie },
  );
}

async function logout(request, env) {
  const token = parseCookies(request).sid;
  if (token) await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(await sha256Hex(token)).run();
  return ok({ ok: true }, { 'Set-Cookie': sessionCookie('', request, 0) });
}

async function me(request, env, user) {
  const self = await env.DB.prepare('SELECT avatar FROM users WHERE id = ?').bind(user.id).first();
  const members = await env.DB.prepare(
    `SELECT u.id, u.username, u.display_name, u.avatar, m.role
       FROM household_members m JOIN users u ON u.id = m.user_id
      WHERE m.household_id = ? ORDER BY m.joined_at`,
  )
    .bind(user.householdId)
    .all();
  const history=await env.DB.prepare(`SELECT DISTINCT u.id,u.display_name FROM entries e JOIN users u ON u.id=e.created_by
    WHERE e.household_id=? AND NOT EXISTS(SELECT 1 FROM household_members m WHERE m.household_id=e.household_id AND m.user_id=u.id)`).bind(user.householdId).all();
  const span=await env.DB.prepare('SELECT min(occurred_on) AS start,max(occurred_on) AS end FROM ledger_rows WHERE household_id=? AND deleted_at IS NULL').bind(user.householdId).first();
  return ok({ user: { ...user, avatar: self?.avatar ?? null }, members: members.results ?? [],history:history.results,span });
}

/* ------------------------------------------------------------ 改资料 */

const AVATAR_EMOJI = /^emoji:(initial|cat|dog|fox|bear|rabbit|panda|fish)$/;
const AVATAR_IMAGE = /^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]{100,40000}$/;

async function updateMe(request, env, user) {
  const body = await request.json().catch(() => null);
  if (!body) return bad('请求格式不对 / Malformed body');

  const sets = [];
  const params = [];

  if (body.displayName !== undefined) {
    const name = String(body.displayName || '').trim();
    if (name.length < 1 || name.length > 10) return bad('称呼请填 1–10 个字');
    sets.push('display_name = ?');
    params.push(name);
  }

  if (body.avatar !== undefined) {
    const av = body.avatar === null ? null : String(body.avatar);
    if (av !== null && !AVATAR_EMOJI.test(av) && !AVATAR_IMAGE.test(av)) {
      return bad('头像格式不支持');
    }
    if (av !== null && av.length > 40000) return bad('头像太大了，换一张小点的');
    sets.push('avatar = ?');
    params.push(av);
  }

  if (!sets.length) return bad('没有要改的内容');

  params.push(user.id);
  await env.DB.prepare(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`).bind(...params).run();

  return ok({ ok: true, displayName: body.displayName ?? undefined, avatar: body.avatar ?? undefined });
}

/* ------------------------------------------------------------------ 分类 */

async function listCategories(env, user) {
  const rows = await env.DB.prepare(
    `SELECT id, name, emoji, direction, sort FROM categories
      WHERE household_id = ? AND archived_at IS NULL ORDER BY direction, sort, name`,
  )
    .bind(user.householdId)
    .all();
  return ok({ categories: rows.results ?? [] });
}

async function createCategory(request, env, user) {
  if(user.role!=='owner')return ownerOnly();
  const body = await request.json().catch(() => null);
  if (!body) return bad('请求格式不对');
  const name = String(body.name || '').trim().slice(0, 12);
  const emoji = String(body.emoji || '📦').slice(0, 8);
  const direction = body.direction === 'income' ? 'income' : 'expense';
  if (!name) return bad('请填分类名 / Name required');
  if(await env.DB.prepare('SELECT 1 FROM categories WHERE household_id=? AND direction=? AND name=? COLLATE NOCASE').bind(user.householdId,direction,name).first())return bad('分类已存在，请检查归档');
  const id = uid();
  await env.DB.prepare(
    'INSERT INTO categories (id, household_id, name, emoji, direction, sort) VALUES (?, ?, ?, ?, ?, 99)',
  )
    .bind(id, user.householdId, name, emoji, direction)
    .run();
  return ok({ ok: true, category: { id, name, emoji, direction } });
}

/* ------------------------------------------------------------- 账单 CRUD */

/** 统一的会员筛选：all=全家, me=只看我, <userId>=看某个人 */
function memberClause(scope, user) {
  if (!scope || scope === 'all') return { sql: '', params: [] };
  if (scope === 'me') return { sql: ' AND created_by = ?', params: [user.id] };
  return { sql: ' AND created_by = ?', params: [String(scope)] };
}

/**
 * 显式指定范围时，不要在日期输错后悄悄导出另一个月。
 */
function rangeClause(url) {
  const from = url.searchParams.get('from');
  const to = url.searchParams.get('to');
  if (from !== null || to !== null) {
    if (!isDate(from) || !isDate(to) || from > to) return null;
    return {
      sql: ' AND occurred_on BETWEEN ? AND ?',
      params: [from, to],
      range: { kind: 'range', from, to },
    };
  }
  const month = url.searchParams.get('month') ?? new Date().toISOString().slice(0, 7);
  if (!isMonth(month)) return null;
  return {
    sql: ' AND occurred_on LIKE ?',
    params: [`${month}-%`],
    range: { kind: 'month', month },
  };
}

// 同一条记录每次写入都追加一条历史。未留历史的旧数据也能直接按版本 0 编辑。
const VERSION_SQL = '(SELECT COUNT(*) FROM entry_log l WHERE l.entry_id = e.id)';
const ENTRY_SQL = `SELECT e.id, e.amount_cents, e.direction, e.category_id, e.note, e.occurred_on,
                          e.created_by, e.client_uuid, e.updated_at, e.deleted_at, ${VERSION_SQL} AS version,
                          u.display_name AS author_name, c.name AS category_name, c.emoji AS category_emoji
                     FROM entries e
                     JOIN users u ON u.id = e.created_by
                     LEFT JOIN categories c ON c.id = e.category_id AND c.household_id = e.household_id
                    WHERE e.household_id = ?`;

function findEntry(env, user, id) {
  return env.DB.prepare(`${ENTRY_SQL} AND e.id = ?`).bind(user.householdId, id).first();
}

async function listEntries(request, env, user) {
  const url = new URL(request.url);
  const p = url.searchParams;
  const r = rangeClause(url);
  if (!r) return bad('日期范围不对 / Bad date range');
  const scope = p.get('member') || 'all';
  const q = (p.get('q') || '').trim();
  const m = memberClause(scope, user);
  const report=ENTRY_SQL.replace('FROM entries e','FROM ledger_rows e').replace('SELECT e.id','SELECT e.source_id,e.id');
  let sql = `${report} AND e.deleted_at IS NULL${r.sql}${m.sql}`;
  const params = [user.householdId, ...r.params, ...m.params];
  if (q) {
    sql += ' AND (e.note LIKE ? OR c.name LIKE ?)';
    params.push(`%${q}%`, `%${q}%`);
  }
  if (p.get('direction') && p.get('direction') !== 'all') {
    if (!['expense', 'income'].includes(p.get('direction'))) return bad('收支方向不对');
    sql += ' AND e.direction = ?';
    params.push(p.get('direction'));
  }
  if (p.get('categoryId') && p.get('categoryId') !== 'all') {
    sql += ' AND e.category_id = ?';
    params.push(p.get('categoryId'));
  }
  for (const [key, op] of [['minCents', '>='], ['maxCents', '<=']]) {
    if (!p.get(key)) continue;
    const amount = Number(p.get(key));
    if (!Number.isSafeInteger(amount) || amount < 0) return bad('金额范围不对');
    sql += ` AND e.amount_cents ${op} ?`;
    params.push(amount);
  }
  // 全量导出在一次 SELECT 内取快照，避免翻页时混入后来确认的记录。
  const complete = p.get('all') === '1';
  sql += ' ORDER BY e.occurred_on DESC, e.created_at DESC, e.seq DESC';
  if (!complete) {
    sql += ' LIMIT ? OFFSET ?';
    params.push(clampInt(p.get('limit'), 1, 500, 500), clampInt(p.get('offset'), 0, 2147483647, 0));
  }
  if(!complete&&p.get('paged')==='1'){
    const [part,count,stamp]=await env.DB.batch([
      env.DB.prepare(sql).bind(...params),
      env.DB.prepare('SELECT COUNT(*) AS n FROM ('+sql.split(' ORDER BY e.occurred_on')[0]+')').bind(...params.slice(0,-2)),
      env.DB.prepare(`SELECT (SELECT max(l.id) FROM entry_log l JOIN entries e ON e.id=l.entry_id WHERE e.household_id=?) AS last_entry,
        (SELECT max(id) FROM household_log WHERE household_id=?) AS last_event`).bind(user.householdId,user.householdId)
    ]);
    return ok({entries:part.results,range:r.range,scope,complete:false,total:count.results[0].n,snapshot:await sha256Hex(JSON.stringify(stamp.results[0]))});
  }
  const rows = await env.DB.prepare(sql).bind(...params).all();
  const entries = rows.results ?? [];
  return ok({ entries, range: r.range, month: r.range.month, scope, complete,
    ...(complete ? { total: entries.length } : {}) });
}

function entrySnapshot(row) {
  const { amount_cents, direction, category_id, category_name, note, occurred_on, deleted_at } = row;
  return { amount_cents, direction, category_id, category_name, note, occurred_on, deleted_at };
}

async function createEntry(request, env, user) {
  const body = await request.json().catch(() => null);
  if (!body) return bad('请求格式不对');
  const { amountCents, direction = 'expense', categoryId, occurredOn = new Date().toISOString().slice(0, 10) } = body;
  if (!isAmount(amountCents)) return bad('金额须为正整数分，最多 100 万元');
  if (!isDate(occurredOn)) return bad('日期不对');
  if (!['income', 'expense'].includes(direction)) return bad('收支方向不对');
  if (typeof categoryId !== 'string') return bad('请选择分类');
  if(String(body.note||'').length>120)return bad('备注超过 120 字');
  const note = String(body.note || '');
  const clientUuid = body.clientUuid ?? uid();
  if (typeof clientUuid !== 'string' || !clientUuid.trim() || clientUuid.length > 64) return bad('记录编号不对');
  const existing=await env.DB.prepare(ENTRY_SQL+' AND e.client_uuid = ?').bind(user.householdId,clientUuid).first();
  if(existing&&existing.created_by===user.id)return ok({ok:true,duplicate:true,entry:{...existing,amountCents:existing.amount_cents,categoryId:existing.category_id,occurredOn:existing.occurred_on,createdBy:user.id,clientUuid}});
  const cat = await env.DB.prepare(
    'SELECT name FROM categories WHERE id = ? AND household_id = ? AND direction = ? AND archived_at IS NULL',
  ).bind(categoryId, user.householdId, direction).first();
  if (!cat) return bad('分类不存在、已归档或收支方向不匹配');

  const id = uid();
  const t = now();
  const after = { amount_cents: amountCents, direction, category_id: categoryId, category_name: cat.name,
    note, occurred_on: occurredOn, deleted_at: null };
  // 唯一索引同时处理并发重试；只有成功插入的新 ID 才追加创建历史。
  const [insert, , rows] = await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO entries (id, household_id, created_by, amount_cents, direction, category_id, note,
                            occurred_on, client_uuid, created_at, updated_at)
       SELECT ?, household_id, user_id, ?, ?, ?, ?, ?, ?, ?, ? FROM household_members
        WHERE household_id = ? AND user_id = ?
       ON CONFLICT(household_id, client_uuid) DO NOTHING`,
    ).bind(id, amountCents, direction, categoryId, note, occurredOn, clientUuid, t, t, user.householdId, user.id),
    env.DB.prepare(
      `INSERT INTO entry_log (entry_id, actor_id, action, detail, created_at)
       SELECT id, created_by, 'create', ?, created_at FROM entries WHERE id = ?`,
    ).bind(JSON.stringify({ before: null, after, reason: '' }), id),
    env.DB.prepare(`${ENTRY_SQL} AND e.client_uuid = ?`).bind(user.householdId, clientUuid),
  ]);
  const row = rows.results[0];
  if (!row) return contextChanged();
  if (row.created_by !== user.id) return fail(409, 'client_uuid_conflict', '记录编号冲突，请重新记账');
  return ok({ ok: true, duplicate: !insert.meta.changes, entry: {
    ...row, amountCents: row.amount_cents, categoryId: row.category_id,
    occurredOn: row.occurred_on, createdBy: row.created_by, clientUuid: row.client_uuid,
  } });
}

const versionConflict = (current) => fail(409, 'version_conflict', '这笔账已变更，请核对最新记录再操作', { current });

async function changeEntry(request, env, user, id, action) {
  const body = request.body ? await request.json().catch(() => null) : {};
  if (!body || typeof body !== 'object' || Array.isArray(body)) return bad('请求格式不对');
  const row = await findEntry(env, user, id);
  if (!row) return fail(404, 'not_found', '这笔账不存在');
  const own = row.created_by === user.id;
  if (!own && user.role !== 'owner') return fail(403, 'forbidden', '普通成员只能修改自己的记录');
  const reason = typeof body.reason === 'string' ? body.reason.trim() : '';
  if (!own && !reason) return bad('请填写代为操作的原因');
  if (reason.length > 120) return bad('原因请控制在 120 字以内');
  // 兼容旧客户端不带版本的自有记录操作；新版用读到的版本校验，包括删除和恢复。
  const legacy = own && body.version === undefined && !request.headers.has('X-Household-Id');
  if (!legacy && body.version !== row.version) return versionConflict(row);
  if ((row.deleted_at !== null) !== (action === 'restore')) return versionConflict(row);

  const t = now();
  const before = entrySnapshot(row);
  const after = { ...before };
  if (action === 'update') {
    if (body.amountCents !== undefined) after.amount_cents = body.amountCents;
    if (body.direction !== undefined) after.direction = body.direction;
    if (body.categoryId !== undefined) after.category_id = body.categoryId;
    if (body.occurredOn !== undefined) after.occurred_on = body.occurredOn;
    if (body.note !== undefined) after.note = String(body.note).slice(0, 120);
    if (!isAmount(after.amount_cents)) return bad('金额须为正整数分，最多 100 万元');
    if (!isDate(after.occurred_on)) return bad('日期不对');
    if (!['expense', 'income'].includes(after.direction)) return bad('收支方向不对');
    if (typeof after.category_id !== 'string') return bad('请选择分类');
    if (after.category_id !== before.category_id || after.direction !== before.direction) {
      const category = await env.DB.prepare(
        'SELECT name FROM categories WHERE id = ? AND household_id = ? AND direction = ? AND archived_at IS NULL',
      ).bind(after.category_id, user.householdId, after.direction).first();
      if (!category) return bad('分类不存在、已归档或收支方向不匹配');
      after.category_name = category.name;
    }
  } else {
    after.deleted_at = action === 'delete' ? t : null;
  }

  // 写入时再次核对角色和版本，历史与账目在同一事务中提交，冲突不追加历史。
  const [write, , rows] = await env.DB.batch([
    env.DB.prepare(
      `UPDATE entries AS e SET amount_cents = ?, direction = ?, note = ?, occurred_on = ?,
                               category_id = ?, updated_at = ?, deleted_at = ?
        WHERE id = ? AND household_id = ? AND ${VERSION_SQL} = ?
          AND NOT EXISTS(SELECT 1 FROM refunds r WHERE r.entry_id=e.id AND r.status<>'cancelled'
            AND (? IS NOT NULL OR ?<>'expense' OR r.day<? OR ?<(SELECT sum(cents) FROM refunds WHERE entry_id=e.id AND status<>'cancelled')))
          AND EXISTS (SELECT 1 FROM household_members m WHERE m.household_id = e.household_id
                      AND m.user_id = ? AND (m.role = 'owner' OR e.created_by = m.user_id))`,
    ).bind(after.amount_cents, after.direction, after.note, after.occurred_on, after.category_id, t,
      after.deleted_at, id, user.householdId, row.version,after.deleted_at,after.direction,after.occurred_on,after.amount_cents,user.id),
    env.DB.prepare(
      `INSERT INTO entry_log (entry_id, actor_id, action, detail, created_at)
       SELECT ?, ?, ?, ?, ? WHERE changes() = 1`,
    ).bind(id, user.id, action, JSON.stringify({ before, after, reason }), t),
    env.DB.prepare(`${ENTRY_SQL} AND e.id = ?
      AND EXISTS (SELECT 1 FROM household_members WHERE household_id = e.household_id AND user_id = ?)`)
      .bind(user.householdId, id, user.id),
  ]);
  const current = rows.results[0];
  if (!current) return contextChanged();
  if (!write.meta.changes) return versionConflict(current);
  return ok({ ok: true, version: current.version, entry: current });
}

async function entryHistory(env, user, id) {
  if (!(await findEntry(env, user, id))) return fail(404, 'not_found', '这笔账不存在');
  const rows = await env.DB.prepare(
    `SELECT l.action, l.actor_id, u.display_name AS actor_name, l.detail, l.created_at
       FROM entry_log l LEFT JOIN users u ON u.id = l.actor_id
      WHERE l.entry_id = ? ORDER BY l.id DESC`,
  ).bind(id).all();
  const history = rows.results.map((row) => {
    const item = { ...row, reason: '', before: null, after: null };
    if (row.detail.startsWith('{')) {
      const { reason, before, after } = JSON.parse(row.detail);
      Object.assign(item, { reason, before, after, detail: '' });
    }
    return item;
  });
  return ok({ history });
}

async function listDeleted(env, user) {
  const rows = await env.DB.prepare(
    `${ENTRY_SQL} AND e.deleted_at IS NOT NULL ORDER BY e.deleted_at DESC, e.rowid DESC`,
  ).bind(user.householdId).all();
  return ok({ entries: rows.results ?? [] });
}

/* ------------------------------------------------------------------ 统计 */

async function stats(request, env, user) {
  const url = new URL(request.url);
  const r = rangeClause(url);
  if (!r) return bad('日期范围不对 / Bad date range');
  const scope = url.searchParams.get('member') || 'all';
  const m = memberClause(scope, user);
  const params = [user.householdId, ...r.params, ...m.params];
  const where = `e.household_id = ? AND e.deleted_at IS NULL${r.sql}${m.sql}`;
  const [totals, byCategory, byMember, byDay] = await env.DB.batch([
    env.DB.prepare(
      `SELECT direction, SUM(amount_cents) AS cents, COUNT(*) AS n
         FROM ledger_rows e WHERE ${where} GROUP BY direction`,
    ).bind(...params),
    env.DB.prepare(
      `SELECT c.id, c.name, c.emoji, e.direction, SUM(e.amount_cents) AS cents, COUNT(*) AS n
         FROM ledger_rows e LEFT JOIN categories c ON c.id = e.category_id AND c.household_id = e.household_id
        WHERE ${where} GROUP BY c.id, e.direction ORDER BY cents DESC`,
    ).bind(...params),
    env.DB.prepare(
      `SELECT u.id, u.display_name, e.direction, SUM(e.amount_cents) AS cents
         FROM ledger_rows e JOIN users u ON u.id = e.created_by
        WHERE ${where} GROUP BY u.id, e.direction`,
    ).bind(...params),
    env.DB.prepare(
      `SELECT occurred_on AS day, direction, SUM(amount_cents) AS cents
         FROM ledger_rows e WHERE ${where} GROUP BY occurred_on, direction ORDER BY occurred_on`,
    ).bind(...params),
  ]);

  const pick = (rows, dir) => rows.find((r) => r.direction === dir)?.cents ?? 0;
  const t = totals.results ?? [];
  const expense = pick(t, 'expense');
  const income = pick(t, 'income');

  return ok({
    range: r.range,
    month: r.range.month,
    scope,
    total: { expense, income, balance: income - expense },
    byCategory: byCategory.results ?? [],
    byMember: byMember.results ?? [],
    byDay: byDay.results ?? [],
  });
}

/* -------------------------------------------------------------- 家庭与预算 */

// 仅在紧挨着的上一条变更成功时留痕，家庭日志不保存邀请码。
function householdLog(env, user, action, detail = {}) {
  return env.DB.prepare(
    `INSERT INTO household_log (household_id, actor_id, action, detail, created_at)
     SELECT ?, ?, ?, ?, ? WHERE changes() = 1`,
  ).bind(user.householdId, user.id, action, JSON.stringify(detail), now());
}

const OWNER_SQL = `EXISTS (SELECT 1 FROM household_members
                            WHERE household_id = ? AND user_id = ? AND role = 'owner')`;

async function budget(request, env, user) {
  const month = new URL(request.url).searchParams.get('month');
  if (!isMonth(month)) return bad('月份格式应为 YYYY-MM');
  if (request.method === 'GET') {
    const row = await env.DB.prepare(
      'SELECT amount_cents FROM monthly_budgets WHERE household_id = ? AND month = ?',
    ).bind(user.householdId, month).first();
    const history=await env.DB.prepare("SELECT id,created_at,json_extract(detail,'$.amountCents') AS amount FROM household_log WHERE household_id=? AND action='budget' AND json_extract(detail,'$.month')=? ORDER BY id DESC LIMIT 8").bind(user.householdId,month).all();
    return ok({month,amountCents:row?.amount_cents??null,history:history.results,revision:history.results[0]?.id||0});
  }
  if (user.role !== 'owner') return ownerOnly();
  const body = await request.json().catch(() => null);
  const amountCents = body?.amountCents;
  if (amountCents !== null && !isAmount(amountCents)) return bad('预算须为正整数分，最多 100 万元');
  const guarded=body.revision!==undefined;
  if(guarded&&(!Number.isSafeInteger(body.revision)||body.revision<0))return bad('版本错误');
  const check=guarded?" AND (SELECT coalesce(max(id),0) FROM household_log WHERE household_id=? AND action='budget' AND json_extract(detail,'$.month')=?)=?":"";
  const args=guarded?[user.householdId,month,body.revision]:[];
  const change = amountCents === null
    ? env.DB.prepare(`DELETE FROM monthly_budgets WHERE household_id = ? AND month = ? AND ${OWNER_SQL}${check}`)
      .bind(user.householdId, month, user.householdId, user.id,...args)
    : env.DB.prepare(
      `INSERT INTO monthly_budgets (household_id, month, amount_cents)
       SELECT ?, ?, ? WHERE ${OWNER_SQL}${check}
       ON CONFLICT(household_id, month) DO UPDATE SET amount_cents = excluded.amount_cents`,
    ).bind(user.householdId, month, amountCents, user.householdId, user.id,...args);
  const [write] = await env.DB.batch([change, householdLog(env, user, 'budget', { month, amountCents })]);
  if(guarded&&!write.meta.changes)return fail(409,'budget_changed','预算已修改，关闭后刷新再核对');
  if (!write.meta.changes && amountCents !== null) return contextChanged();
  return ok({ month, amountCents });
}

async function householdList(env, user) {
  const rows = await env.DB.prepare(
    `SELECT h.id, h.name, m.role,
            (SELECT COUNT(*) FROM household_members x WHERE x.household_id = h.id) AS memberCount,
            (SELECT COUNT(*) FROM entries e WHERE e.household_id = h.id AND e.deleted_at IS NULL) AS entryCount,
            (SELECT COUNT(*) FROM entries e WHERE e.household_id = h.id AND e.deleted_at IS NULL
                                         AND e.created_by = m.user_id) AS myEntryCount
       FROM household_members m JOIN households h ON h.id = m.household_id
      WHERE m.user_id = ?
      ORDER BY (h.id = ?) DESC, (m.role = 'owner') DESC, m.joined_at DESC, m.rowid DESC`,
  ).bind(user.id, user.householdId).all();
  return rows.results;
}

function selectHousehold(env, userId, householdId, afterChange = false) {
  return env.DB.prepare(
    `INSERT INTO active_households (user_id, household_id)
     SELECT user_id, household_id FROM household_members WHERE user_id = ? AND household_id = ?
       ${afterChange ? 'AND changes() = 1' : ''}
     ON CONFLICT(user_id) DO UPDATE SET household_id = excluded.household_id`,
  ).bind(userId, householdId);
}

async function switchHousehold(request, env, user) {
  const body = await request.json().catch(() => null);
  if (typeof body?.householdId !== 'string') return bad('请选择账本');
  const write = await selectHousehold(env, user.id, body.householdId).run();
  if (!write.meta.changes) return fail(403, 'forbidden', '你无权访问此账本');
  return ok({ ok: true, householdId: body.householdId });
}

function newHousehold(env, userId, id, name, afterChange = false) {
  const t = now();
  return [
    env.DB.prepare(
      `INSERT INTO households (id, name, created_at) SELECT ?, ?, ? ${afterChange ? 'WHERE changes() = 1' : ''}`,
    ).bind(id, name, t),
    env.DB.prepare(
      `INSERT INTO household_members (household_id, user_id, role, joined_at)
       SELECT id, ?, 'owner', ? FROM households WHERE id = ?`,
    ).bind(userId, t, id),
    ...defaultCategories(env, id),
  ];
}

async function createHousehold(request, env, user) {
  const body = await request.json().catch(() => null);
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  if (!name || name.length > 24) return bad('账本名称请填 1–24 个字');
  const id = uid();
  await env.DB.batch([...newHousehold(env, user.id, id, name), selectHousehold(env, user.id, id)]);
  return ok({ ok: true, householdId: id, householdName: name });
}

function inviteCode() {
  const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return [...bytes].map((b) => alphabet[b % alphabet.length]).join('');
}

async function updateInvite(env, user, revoke = false, request) {
  if (user.role !== 'owner') return ownerOnly();
  const old=revoke?(await request.json().catch(()=>null))?.code:null;
  const code = revoke ? null : inviteCode();
  const expires = revoke ? null : now() + 600;
  const [write] = await env.DB.batch([
    env.DB.prepare(
      `UPDATE households SET invite_code = ?, invite_expires_at = ?
        WHERE id = ? AND ${OWNER_SQL} AND NOT EXISTS (SELECT 1 FROM households WHERE invite_code = ?) AND (? IS NULL OR invite_code=?)`,
    ).bind(code, expires, user.householdId, user.householdId, user.id, code,old??null,old??null),
    householdLog(env, user, revoke ? 'revoke' : 'invite'),
  ]);
  if (!write.meta.changes) return fail(409, 'invite_conflict', '无法更新邀请码，请刷新后重试');
  return ok(revoke ? { ok: true } : { ok: true, code, expiresAt: expires, ttlSeconds: 600 });
}

async function joinHousehold(request, env, user, preview = false) {
  const body = await request.json().catch(() => null);
  const code = String(body?.code || '').trim().toUpperCase();
  if (!code) return bad('请输入邀请码');
  const house = await env.DB.prepare(
    `SELECT h.id, h.name, h.invite_expires_at, u.display_name AS inviterName,
            (SELECT COUNT(*) FROM household_members x WHERE x.household_id = h.id) AS memberCount,
            EXISTS (SELECT 1 FROM household_members x WHERE x.household_id = h.id AND x.user_id = ?) AS already
       FROM households h JOIN household_members m ON m.household_id = h.id AND m.role = 'owner'
       JOIN users u ON u.id = m.user_id WHERE h.invite_code = ?`,
  ).bind(user.id, code).first();
  if (!house) return fail(404, 'invalid_code', '邀请码无效或已使用');
  if (!house.invite_expires_at || house.invite_expires_at <= now())
    return fail(410, 'expired', '邀请码已过期，让对方重新生成一个');
  const info = { householdName: house.name, inviterName: house.inviterName,
    memberCount: house.memberCount, already: Boolean(house.already) };
  if (preview) return ok(info);
  if (house.already) {
    await selectHousehold(env, user.id, house.id).run();
    return ok({ ok: true, householdId: house.id, ...info });
  }

  // 在同一事务中再次校验邀请码、创建成员、消耗邀请码并切换。任何旧账本均保留。
  const t = now();
  const [joined] = await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO household_members (household_id, user_id, role, joined_at)
       SELECT id, ?, 'member', ? FROM households WHERE id = ? AND invite_code = ? AND invite_expires_at > ?
       ON CONFLICT(household_id, user_id) DO NOTHING`,
    ).bind(user.id, t, house.id, code, t),
    env.DB.prepare(
      'UPDATE households SET invite_code = NULL, invite_expires_at = NULL WHERE id = ? AND changes() = 1',
    ).bind(house.id),
    householdLog(env, { ...user, householdId: house.id }, 'join'),
    selectHousehold(env, user.id, house.id, true),
  ]);
  if (!joined.meta.changes) return fail(409, 'invalid_code', '邀请码无效或已使用');
  return ok({ ok: true, householdId: house.id, householdName: house.name, joinedAt: t });
}

async function leaveHousehold(request, env, user) {
  const houses = await householdList(env, user);
  const current = houses.find((h) => h.id === user.householdId);
  if (!current) return contextChanged();
  const successor = user.role === 'owner' ? await env.DB.prepare(
    `SELECT m.user_id AS id, u.display_name AS displayName
       FROM household_members m JOIN users u ON u.id = m.user_id
      WHERE m.household_id = ? AND m.user_id <> ? ORDER BY m.joined_at, m.rowid LIMIT 1`,
  ).bind(user.householdId, user.id).first() : null;
  // 优先回到独立拥有的原账本。旧版若清理过所有空账本，才需要补建一本。
  const others = houses.filter((h) => h !== current);
  const fallback = others.find((h) => h.role === 'owner' && h.memberCount === 1) || others[0];
  const name = fallback?.name || `${user.displayName}的账本`;
  if (request.method === 'GET') {
    return ok({ householdId: current.id, householdName: current.name, memberCount: current.memberCount,
      myEntryCount: current.myEntryCount, totalCount: current.entryCount, canLeave: current.memberCount > 1,
      transferTo: successor, nextHouseholdName: current.memberCount > 1 ? name : current.name });
  }
  const body = await request.json().catch(() => null);
  if (body?.confirm !== true) return fail(400, 'need_confirm', '请先确认退出后的记录归属');
  if (body.householdId !== undefined && body.householdId !== current.id) return contextChanged();
  if (current.memberCount === 1) return fail(409, 'last_member', '只剩你一人，账本已保留，可切换到其他账本');
  if (user.role === 'owner' && (!successor || body.transferTo !== successor.id)) {
    return fail(409, 'need_transfer', '请先确认接手的家庭成员');
  }

  const nextId = fallback?.id || uid();
  const steps = [];
  if (successor) {
    steps.push(env.DB.prepare(
      `UPDATE household_members SET role = 'owner' WHERE household_id = ? AND user_id = ? AND ${OWNER_SQL}`,
    ).bind(current.id, successor.id, current.id, user.id));
    steps.push(env.DB.prepare(
      'UPDATE households SET invite_code = NULL, invite_expires_at = NULL WHERE id = ? AND changes() = 1',
    ).bind(current.id));
  }
  const leaveIndex = steps.length;
  steps.push(env.DB.prepare(
    `DELETE FROM household_members WHERE household_id = ? AND user_id = ? AND role = ?
       AND EXISTS (SELECT 1 FROM household_members m WHERE m.household_id = ?
                   AND m.user_id <> ? AND m.role = 'owner')`,
  ).bind(current.id, user.id, user.role, current.id, user.id));
  steps.push(householdLog(env, user, 'leave', { transferTo: successor?.id ?? null }));
  // 另一端已先退出或交接失败时，后续步骤不能新建或切换账本。
  if (!fallback) steps.push(...newHousehold(env, user.id, nextId, name, true));
  steps.push(selectHousehold(env, user.id, nextId, true));
  const results = await env.DB.batch(steps);
  if (!results[leaveIndex].meta.changes) return contextChanged();
  return ok({ ok: true, householdId: nextId, householdName: name, moved: 0 });
}

/* ------------------------------------------------------------------ 入口 */

async function refunds(request,env,user,id){
  const parent=await findEntry(env,user,id);
  if(!parent||parent.deleted_at||parent.direction!=='expense')return bad('请选择有效支出');
  const h=user.householdId,u=user.id;
  const query=(sql,...args)=>env.DB.prepare(sql).bind(...args);
  if(request.method==='GET'){
    const rows=await query('SELECT * FROM refunds WHERE entry_id=? ORDER BY changed DESC',id).all();
    return ok({parent,rows:rows.results});
  }
  const own=parent.created_by===u;
  if(!own&&user.role!=='owner')return ownerOnly();
  const b=await request.json().catch(()=>null);
  if(!b||!['pending','paid','cancelled'].includes(b.status)||!isAmount(b.cents)||!isDate(b.day)||b.day<parent.occurred_on||
      !/^[a-z0-9-]{10,64}$/i.test(b.id)||typeof b.reason!=='string'||b.reason.length>120)return bad('请核对金额、日期与原因');
  if((!own||b.status==='cancelled'||b.version)&&!b.reason.trim())return bad('请填写操作原因');
  const condition=`EXISTS(SELECT 1 FROM entries e JOIN household_members m ON m.household_id=e.household_id
      WHERE e.id=? AND e.household_id=? AND e.deleted_at IS NULL AND e.direction='expense'
      AND e.occurred_on<=? AND m.user_id=? AND (m.role='owner' OR e.created_by=m.user_id)
      AND e.amount_cents>=?+(SELECT coalesce(sum(cents),0) FROM refunds WHERE entry_id=e.id AND id<>? AND status<>'cancelled'))`;
  const args=[id,h,b.day,u,b.status==='cancelled'?0:b.cents,b.id];
  if(!b.version&&b.status==='cancelled')return bad('请选择原退款');
  const write=b.version?
    query("UPDATE refunds SET cents=?,day=?,status=?,actor=?,changed=?,version=version+1 WHERE id=? AND entry_id=? AND version=? AND status<>'cancelled' AND "+condition,b.cents,b.day,b.status,u,now(),b.id,id,b.version,...args):
    query("INSERT OR IGNORE INTO refunds(id,entry_id,cents,day,status,actor,changed) SELECT ?,?,?,?,?,?,? WHERE "+condition,b.id,id,b.cents,b.day,b.status,u,now(),...args);
  const steps=[write];
  if(b.version){
    const prior=await query('SELECT * FROM refunds WHERE id=? AND entry_id=? AND version=?',b.id,id,b.version).first();
    if(!prior)return fail(409,'refund_changed','退款已变化，请核对原单');
    if(b.status==='paid'&&prior.status==='pending'){
      if(b.cents>prior.cents||b.day<prior.day)return bad('核对待到账额度和时间');
      if(b.cents<prior.cents){
        steps.push(query("INSERT INTO refunds(id,entry_id,cents,day,status,actor,changed) SELECT ?,?,?,?,'pending',?,? WHERE changes()=1",
          uid(),id,prior.cents-b.cents,prior.day,u,now()));
      }
    }else if(b.status!=='cancelled'||b.cents!==prior.cents||b.day!==prior.day)return bad('更正前请先撤销原记录');
  }
  steps.push(householdLog(env,user,'refund',{entry:id,refund:b.id,status:b.status,cents:b.cents,day:b.day,reason:b.reason}));
  const [res]=await env.DB.batch(steps);
  return res.meta.changes?ok({ok:true}):fail(409,'refund_changed','可退金额不足或状态已变化，请刷新原单');
}
async function reconcile(request,env,user,month){
  if(!isMonth(month))return bad('月份无效');
  const h=user.householdId,u=user.id;
  const stmt=(sql,...args)=>env.DB.prepare(sql).bind(...args);
  const [rows,checks,wait,limit]=await env.DB.batch([
    stmt(`SELECT id,direction,amount_cents,updated_at,occurred_on,category_id,note,created_by FROM ledger_rows WHERE household_id=? AND deleted_at IS NULL AND occurred_on LIKE ? ORDER BY id`,h,month+'-%'),
    stmt('SELECT * FROM month_checks WHERE household_id=? AND month=?',h,month),
    stmt("SELECT r.entry_id,r.cents FROM refunds r JOIN entries e ON e.id=r.entry_id WHERE e.household_id=? AND r.status='pending' AND r.day<=? ORDER BY r.id",h,month+'-31'),
    stmt('SELECT amount_cents FROM monthly_budgets WHERE household_id=? AND month=?',h,month)
  ]);
  const budget=limit.results[0]?.amount_cents??null;
  const revision=await sha256Hex(JSON.stringify([rows.results,budget,wait.results]));
  let gross=0,paid=0,income=0;
  for(const row of rows.results){
    if(row.direction==='income')income+=row.amount_cents;
    else if(row.amount_cents<0)paid-=row.amount_cents;
    else gross+=row.amount_cents;
  }
  if(request.method==='POST'){
    const body=await request.json();
    if(body.revision!==revision)return fail(409,'stale','本月数据已变化，请重新核对');
    await stmt('INSERT OR REPLACE INTO month_checks(household_id,user_id,month,revision,confirmed,expense) VALUES(?,?,?,?,?,?)',h,u,month,revision,now(),gross-paid).run();
  }
  return ok({revision,budget,gross,paid,income,pending:wait.results,checks:checks.results.filter(c=>c.user_id===u||user.role==='owner')});
}

async function manage(request,env,user){
  const h=user.householdId,u=user.id,owner=user.role==='owner';
  const q=(sql,...args)=>env.DB.prepare(sql).bind(...args);
  const conflict=()=>fail(409,'stale','内容或权限已经变化，请刷新后再试');
  const token=await sha256Hex(parseCookies(request).sid);
  if(request.method==='GET'){
    const [events,categories,devices,invite,transfer]=await env.DB.batch([
      q('SELECT l.action,l.created_at,u.display_name FROM household_log l JOIN users u ON u.id=l.actor_id WHERE l.household_id=? ORDER BY l.id DESC LIMIT 20',h),
      q('SELECT id,name,direction,archived_at,sort FROM categories WHERE household_id=? ORDER BY direction,sort,name',h),
      q('SELECT created_at,expires_at,token_hash=? AS current FROM sessions WHERE user_id=? AND expires_at>? ORDER BY created_at DESC',token,u,now()),
      q('SELECT invite_expires_at FROM households WHERE id=? AND invite_expires_at>?',h,now()),
      q('SELECT recipient,expires FROM handovers WHERE household_id=? AND expires>?',h,now())
    ]);
    return ok({events:events.results,categories:categories.results,devices:devices.results,expires:owner?invite.results[0]?.invite_expires_at:null,transfer:transfer.results[0]});
  }
  const b=await request.json().catch(()=>null);
  if(!b)return bad('缺少参数');
  const {action,id}=b;
  if(action==='sessions'||action==='password'){
    const ops=[];
    if(action==='password'){
      if(!/^[a-f0-9]{64}$/.test(b.next)||!/^[a-f0-9]{64}$/.test(b.old))return bad('请核对密码');
      const previous=await hmacHex(env.AUTH_PEPPER,b.old);
      const row=await q('SELECT pwd_hash FROM users WHERE id=?',u).first();
      if(!safeEqual(previous,row.pwd_hash))return bad('原密码不正确');
      ops.push(q('UPDATE users SET pwd_hash=? WHERE id=? AND pwd_hash=?',await hmacHex(env.AUTH_PEPPER,b.next),u,previous));
    }
    ops.push(q('DELETE FROM sessions WHERE user_id=? AND token_hash<>?',u,token));
    const [result]=await env.DB.batch(ops);
    return action==='password'&&!result.meta.changes?conflict():ok({ok:true});
  }
  if(action==='accept'){
    const [result]=await env.DB.batch([
      q(`UPDATE household_members SET role=CASE WHEN user_id=? THEN 'owner' ELSE 'member' END
        WHERE household_id=? AND (role='owner' OR user_id=?) AND EXISTS
        (SELECT 1 FROM handovers t JOIN household_members m ON m.household_id=t.household_id AND m.user_id=t.sender AND m.role='owner'
        JOIN household_members r ON r.household_id=t.household_id AND r.user_id=t.recipient AND r.role='member'
        WHERE t.household_id=? AND t.recipient=? AND t.expires>?)`,u,h,u,h,u,now()),
      q('UPDATE households SET invite_code=NULL,invite_expires_at=NULL WHERE id=? AND changes()=2',h),
      q('DELETE FROM handovers WHERE household_id=? AND changes()=1',h),
      householdLog(env,user,action)]);
    return result.meta.changes===2?ok({ok:true}):conflict();
  }
  const guard="EXISTS(SELECT 1 FROM household_members WHERE household_id=? AND user_id=? AND role='owner')";
  const cmd=(sql,...args)=>q(sql+' AND '+guard,...args,h,u);
  let change;
  if(action==='cancelTransfer')change=q('DELETE FROM handovers WHERE household_id=? AND (sender=? OR recipient=?)',h,u,u);
  else if(!owner)return ownerOnly();
  else if(action==='transfer')change=cmd(`INSERT OR REPLACE INTO handovers(household_id,sender,recipient,expires) SELECT household_id,?,user_id,? FROM household_members WHERE household_id=? AND user_id=? AND role='member'`,u,now()+86400,h,id);
  else if(action==='remove')change=cmd(`DELETE FROM household_members WHERE household_id=? AND user_id=? AND role='member' AND EXISTS(SELECT 1 FROM household_members WHERE user_id=? AND household_id<>?)`,h,id,id,h);
  else if(action==='rename'&&b.name?.trim())change=cmd('UPDATE households SET name=? WHERE id=?',b.name.trim().slice(0,24),h);
  else if(action==='revoke')change=cmd('UPDATE households SET invite_code=NULL,invite_expires_at=NULL WHERE id=? AND invite_expires_at=?',h,b.expires);
  else if(action==='archive')change=cmd('UPDATE categories SET archived_at=? WHERE household_id=? AND id=? AND (SELECT count(*) FROM categories c WHERE c.household_id=? AND c.direction=categories.direction AND c.archived_at IS NULL)>1',now(),h,id,h);
  else if(action==='recover')change=cmd('UPDATE categories SET archived_at=NULL WHERE household_id=? AND id=?',h,id);
  else if(action==='first')change=cmd('UPDATE categories SET sort=(SELECT min(sort)-1 FROM categories WHERE household_id=?) WHERE household_id=? AND id=?',h,h,id);
  else if(action==='category'&&b.name?.trim())change=cmd('UPDATE categories SET name=? WHERE household_id=? AND id=? AND NOT EXISTS(SELECT 1 FROM categories c WHERE c.household_id=? AND c.direction=categories.direction AND c.name=? COLLATE NOCASE)',b.name.trim().slice(0,12),h,id,h,b.name.trim().slice(0,12));
  else return bad('请选择有效操作');
  const [result]=await env.DB.batch([change,householdLog(env,user,action)]);
  return result.meta.changes?ok({ok:true}):conflict();
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname } = url;
    const method = request.method.toUpperCase();

    if (!pathname.startsWith('/api/')) return fail(404, 'not_found', 'Not an API route');
    if (method === 'GET' && pathname === '/api/health') return ok({ ok: true, ts: now() });

    try {
      // ---- 免登录 ----
      if (pathname === '/api/auth/register' && method === 'POST') return await register(request, env);
      if (pathname === '/api/auth/login' && method === 'POST') return await login(request, env);
      if (pathname === '/api/auth/logout' && method === 'POST') return await logout(request, env);

      // ---- 需要登录 ----
      const user = await currentUser(request, env);
      if (!user) return unauth();
      if (!user.householdId) return fail(409, 'no_household', '账号还没有账本');

      if (pathname === '/api/me' && method === 'GET') return await me(request, env, user);
      const expectedUser = request.headers.get('X-User-Id');
      const expectedHouse = request.headers.get('X-Household-Id');
      if ((expectedUser && expectedUser !== user.id) || (expectedHouse && expectedHouse !== user.householdId)) {
        return contextChanged();
      }
      if (pathname === '/api/me' && method === 'PATCH') return await updateMe(request, env, user);
      const refundPath=pathname.match(/^\/api\/refunds\/([\w-]+)$/);
      if(refundPath&&['GET','POST'].includes(method))return await refunds(request,env,user,refundPath[1]);
      if(pathname==='/api/reconcile'&&['GET','POST'].includes(method))return await reconcile(request,env,user,url.searchParams.get('month'));
      if(!request.headers.has('X-Ledger-Version')&&['/api/entries','/api/stats'].includes(pathname)&&method==='GET'&&
          await env.DB.prepare("SELECT 1 FROM refunds r JOIN entries e ON e.id=r.entry_id WHERE e.household_id=? AND r.status='paid' LIMIT 1").bind(user.householdId).first())
        return fail(426,'upgrade','本账本已有退款，请更新页面后查看');
      if(pathname==='/api/manage' && ['GET','POST'].includes(method))return await manage(request,env,user);
      if (pathname === '/api/categories' && method === 'GET') return await listCategories(env, user);
      if (pathname === '/api/categories' && method === 'POST') return await createCategory(request, env, user);

      if (pathname === '/api/entries' && method === 'GET') return await listEntries(request, env, user);
      if (pathname === '/api/entries' && method === 'POST') return await createEntry(request, env, user);
      if (pathname === '/api/entries/deleted' && method === 'GET') return await listDeleted(env, user);

      const entryMatch = pathname.match(/^\/api\/entries\/([\w-]+)$/);
      if (entryMatch) {
        const id = entryMatch[1];
        if (method === 'PATCH' || method === 'PUT') return await changeEntry(request, env, user, id, 'update');
        if (method === 'DELETE') return await changeEntry(request, env, user, id, 'delete');
      }
      const restoreMatch = pathname.match(/^\/api\/entries\/([\w-]+)\/restore$/);
      if (restoreMatch && method === 'POST') return await changeEntry(request, env, user, restoreMatch[1], 'restore');
      const historyMatch = pathname.match(/^\/api\/entries\/([\w-]+)\/history$/);
      if (historyMatch && method === 'GET') return await entryHistory(env, user, historyMatch[1]);

      if (pathname === '/api/stats' && method === 'GET') return await stats(request, env, user);

      if (pathname === '/api/budget' && ['GET', 'PUT'].includes(method)) return await budget(request, env, user);
      if (pathname === '/api/households' && method === 'GET') {
        return ok({ householdId: user.householdId, households: await householdList(env, user) });
      }
      if (pathname === '/api/households' && method === 'POST') return await createHousehold(request, env, user);
      if (pathname === '/api/households/switch' && method === 'POST') return await switchHousehold(request, env, user);
      if (pathname === '/api/household/invite' && method === 'POST') return await updateInvite(env, user);
      if (pathname === '/api/household/revoke' && method === 'POST') return await updateInvite(env, user, true, request);
      if (pathname === '/api/household/preview' && method === 'POST') return await joinHousehold(request, env, user, true);
      if (pathname === '/api/household/join' && method === 'POST') return await joinHousehold(request, env, user);
      if (pathname === '/api/household/leave' && ['GET', 'POST'].includes(method)) return await leaveHousehold(request, env, user);

      return fail(404, 'not_found', '没有这个接口 / Unknown endpoint');
    } catch (err) {
      console.error('worker error', err?.stack || err);
      return fail(500, 'server_error', '服务器出错了，稍后再试');
    }
  },
};
