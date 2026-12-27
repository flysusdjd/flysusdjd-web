// node --test ledger/scripts/v14-api.test.mjs — 仅使用内存库，不启动服务或连接真实账本。
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import worker from '../worker/index.js';

// 用同步内存 SQLite 模拟 D1 的事务约束，可以直接核对迁移前后的数据。
class LocalD1 {
  constructor(db) { this.db = db; }
  prepare(sql) {
    const stmt = this.db.prepare(sql);
    const query = (...params) => ({
      bind: query,
      first: () => stmt.get(...params) ?? null,
      all: () => ({ results: stmt.all(...params) }),
      run: () => ({ meta: stmt.run(...params) }),
      read: stmt.columns().length > 0,
    });
    return query();
  }
  batch(statements) {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const result = statements.map((s) => s.read ? s.all() : s.run());
      this.db.exec('COMMIT');
      return result;
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }
}

const schema = await readFile(new URL('../worker/schema.sql', import.meta.url), 'utf8');
const april = '/entries?month=2026-04';
const budget = '/budget?month=2026-04';

function setup(t) {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(schema);
  return { db, DB: new LocalD1(db), AUTH_PEPPER: 'test-only' };
}

async function account(env, username) {
  let cookie = '';
  async function api(method, path, body, expected = 200, headers = {}) {
    const request = new Request('https://ledger.test/api' + path, {
      method, headers: { cookie, 'content-type': 'application/json', ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const response = await worker.fetch(request, env);
    if (response.headers.has('set-cookie')) cookie = response.headers.get('set-cookie').split(';')[0];
    assert.equal(response.headers.get('cache-control'), 'no-store');
    const data = await response.json();
    assert.ok([expected].flat().includes(response.status), `${method} ${path} → ${response.status} ${data.message ?? ''}`);
    return data;
  }
  const auth = { username, authHash: 'a'.repeat(64) };
  await api('POST', '/auth/register', auth);
  const { user } = await api('GET', '/me');
  const { categories } = await api('GET', '/categories');
  const category = (name) => categories.find((c) => c.name === name).id;
  return { api, user, auth, category };
}

async function shared(t) {
  const env = setup(t);
  const a = await account(env, 'alice');
  const b = await account(env, 'bob');
  const { code } = await a.api('POST', '/household/invite');
  await b.api('POST', '/household/join', { code });
  return { env, a, b };
}

function add(api, categoryId, amountCents, fields = {}) {
  return api('POST', '/entries', {
    occurredOn: '2026-04-18', direction: 'expense', clientUuid: crypto.randomUUID(),
    categoryId, amountCents, ...fields,
  });
}

test('01 / 09　全家和个人的分类、成员、每日汇总一致，预算按账本和自然月隔离', async (t) => {
  const { a, b, env } = await shared(t);
  await add(a.api, a.category('工资'), 500000, { direction: 'income' });
  await add(a.api, a.category('餐饮'), 30000);
  await add(b.api, a.category('买菜'), 8000);
  const all = await a.api('GET', '/stats?month=2026-04');
  assert.deepEqual(all.total, { expense: 38000, income: 500000, balance: 462000 });
  const mine = await b.api('GET', '/stats?month=2026-04&member=me');
  assert.deepEqual(mine.total, { expense: 8000, income: 0, balance: -8000 });
  assert.deepEqual(mine.byMember.map((m) => m.id), [b.user.id]);
  for (const group of [mine.byMember, mine.byCategory, mine.byDay]) {
    assert.deepEqual(group.map((m) => m.cents), [8000]);
  }
  assert.equal((await b.api('GET', budget)).amountCents, null);
  for (const amountCents of [0, -1, 1.2, '1200', 100000001, undefined]) {
    await a.api('PUT', budget, { amountCents }, 400);
  }
  await a.api('GET', '/budget?month=2026-13', undefined, 400);
  await a.api('PUT', budget, { amountCents: 200000 });
  await a.api('PUT', '/budget?month=2026-05', { amountCents: 250000 });
  assert.equal((await b.api('GET', budget)).amountCents, 200000);
  await add(a.api, a.category('日用'), 142000);
  await add(b.api, a.category('餐饮'), 26000, { occurredOn: '2026-04-30' });
  const { total } = await b.api('GET', '/stats?month=2026-04');
  assert.equal(total.balance, 294000);
  assert.equal((await a.api('GET', budget)).amountCents - total.expense, -6000);
  await b.api('POST', '/households/switch', { householdId: b.user.householdId });
  assert.equal((await b.api('GET', budget)).amountCents, null);
  await a.api('PUT', budget, { amountCents: null });
  assert.equal((await a.api('GET', budget)).amountCents, null);
  assert.equal((await a.api('GET', '/budget?month=2026-05')).amountCents, 250000);
  assert.equal(env.db.prepare("SELECT COUNT(*) AS n FROM household_log WHERE action = 'budget'").get().n, 3);
});

test('02 / 03　拒绝越权和旧版本覆盖，代改、删除、恢复都有操作者、原因与前后快照', async (t) => {
  const { a, b } = await shared(t);
  const { entry: own } = await add(a.api, a.category('餐饮'), 1800);
  const { entry } = await add(b.api, a.category('买菜'), 3600);
  for (const route of ['/household/invite', '/household/revoke']) await b.api('POST', route, {}, 403);
  await b.api('PUT', budget, { amountCents: 100 }, 403);
  const theirs = '/entries/' + own.id;
  for (const method of ['PATCH', 'DELETE']) await b.api(method, theirs, { reason: '越权' }, 403);
  const removed = await a.api('DELETE', theirs, { version: own.version });
  await b.api('POST', theirs + '/restore', { version: removed.version }, 403);
  const path = '/entries/' + entry.id;
  const reason = '票据核对';
  await b.api('PATCH', path, { amountCents: 3900 }, 409, { 'X-Household-Id': a.user.householdId });
  await b.api('PATCH', path, { categoryId: b.category('买菜') }, 400);
  for (const method of ['PATCH', 'DELETE']) await a.api(method, path, { reason: '   ' }, 400);
  const edit = await a.api('PATCH', path, { reason, version: entry.version, amountCents: 3900 });
  const stale = await b.api('PATCH', path, { version: entry.version, amountCents: 3800 }, 409);
  assert.equal(stale.error, 'version_conflict');
  assert.equal(stale.current.amount_cents, 3900);
  const del = await a.api('DELETE', path, { reason, version: edit.version });
  assert.equal((await b.api('GET', april)).entries.length, 0);
  const trash = (await b.api('GET', '/entries/deleted')).entries.find((e) => e.id === entry.id);
  assert.equal(trash.created_by, b.user.id);
  assert.equal(trash.version, del.version);
  await a.api('POST', path + '/restore', { version: del.version }, 400);
  const restored = await a.api('POST', path + '/restore', { reason, version: del.version });
  await a.api('POST', path + '/restore', { reason, version: restored.version }, 409);
  const { history } = await b.api('GET', path + '/history');
  assert.deepEqual(history.map((h) => h.action), ['restore', 'delete', 'update', 'create']);
  assert.equal(history[2].before.amount_cents, 3600);
  assert.equal(history[2].after.amount_cents, 3900);
  assert.ok(history.slice(0, 3).every((h) => h.actor_id === a.user.id && h.reason === reason && h.created_at));
  assert.equal((await b.api('GET', april)).entries.length, 1);
  const res = await Promise.all([3800, 4100].map((amountCents) =>
    b.api('PATCH', path, { amountCents, version: restored.version }, [200, 409])));
  assert.equal(res.filter((x) => x.ok).length, 1);
  assert.equal((await b.api('GET', path + '/history')).history.length, 5);
  const deleted = await b.api('DELETE', path, { version: restored.version + 1 });
  await b.api('POST', path + '/restore', { version: deleted.version });
});

test('04 / 05　邀请可撤销且仅用一次，切换和退出保留私账，失效的账号和账本标记无法读取或写入', async (t) => {
  const env = setup(t);
  const a = await account(env, 'alice');
  const b = await account(env, 'bob');
  const c = await account(env, 'carol');
  const { entry } = await add(b.api, b.category('买菜'), 6800);
  const sharedId = (await a.api('POST', '/households', { name: '两人生活' })).householdId;
  const cat = (await a.api('GET', '/categories')).categories.find((x) => x.name === '交通').id;
  await add(a.api, cat, 12000);
  const revoked = await a.api('POST', '/household/invite');
  await a.api('POST', '/household/revoke');
  await c.api('POST', '/household/join', { code: revoked.code }, 404);
  const { code } = await a.api('POST', '/household/invite');
  const info = await b.api('POST', '/household/preview', { code });
  assert.equal(info.inviterName, 'alice');
  assert.equal(info.householdName, '两人生活');
  await b.api('POST', '/household/join', { code });
  await c.api('POST', '/household/join', { code }, 404);
  await a.api('POST', '/households/switch', { householdId: b.user.householdId }, 403);
  await a.api('GET', '/entries/' + entry.id + '/history', undefined, 404);
  assert.equal((await b.api('GET', '/households')).households.length, 2);
  await b.api('POST', '/households/switch', { householdId: b.user.householdId });
  assert.equal((await b.api('GET', april)).entries[0].id, entry.id);
  await b.api('GET', april, undefined, 409, { 'X-Household-Id': sharedId });
  await b.api('PUT', budget, { amountCents: 1200 }, 409, { 'X-User-Id': a.user.id });
  await b.api('POST', '/households/switch', { householdId: sharedId });
  await add(b.api, cat, 2000);
  const preview = await b.api('GET', '/household/leave');
  assert.equal(preview.myEntryCount, 1);
  assert.equal(preview.totalCount, 2);
  assert.ok(preview.canLeave);
  await b.api('POST', '/household/leave', { confirm: true, householdId: sharedId });
  await b.api('POST', '/auth/logout');
  await b.api('GET', april, undefined, 401);
  await b.api('POST', '/auth/login', b.auth);
  assert.equal((await b.api('GET', '/me')).user.householdId, b.user.householdId);
  assert.equal((await b.api('GET', april)).entries[0].amount_cents, 6800);
  await b.api('POST', '/households/switch', { householdId: sharedId }, 403);
  const { entries } = await a.api('GET', april);
  assert.equal(entries.reduce((n, e) => n + e.amount_cents, 0), 14000);
  assert.equal(entries.find((e) => e.amount_cents === 2000).created_by, b.user.id);
  await a.api('POST', '/household/leave', { confirm: true }, 409);
  assert.equal((await a.api('GET', april)).entries.length, 2);
});

test('04　并发加入只接受一位，创建者退出先交接，旧邀请码失效', async (t) => {
  const env = setup(t);
  const a = await account(env, 'alice');
  const b = await account(env, 'bob');
  const c = await account(env, 'carol');
  const { code } = await a.api('POST', '/household/invite');
  const joins = await Promise.all([b, c].map((x) => x.api('POST', '/household/join', { code }, [200, 404, 409])));
  assert.equal(joins.filter((r) => r.ok).length, 1);
  const [member, other] = joins[0].ok ? [b, c] : [c, b];
  const next = await a.api('POST', '/household/invite');
  const preview = await a.api('GET', '/household/leave');
  assert.equal(preview.transferTo.id, member.user.id);
  await a.api('POST', '/household/leave', { confirm: true }, 409);
  const leaves = await Promise.all([1, 2].map(() => a.api('POST', '/household/leave',
    { confirm: true, householdId: a.user.householdId, transferTo: member.user.id }, [200, 409])));
  assert.equal(leaves.filter((r) => r.ok).length, 1);
  assert.equal((await a.api('GET', '/households')).households.length, 1);
  assert.equal((await member.api('GET', '/me')).user.role, 'owner');
  assert.notEqual((await a.api('GET', '/me')).user.householdId, a.user.householdId);
  assert.equal((await a.api('GET', '/categories')).categories.length, 13);
  await other.api('POST', '/household/join', { code: next.code }, 404);
});

test('06 / 07　同编号并发重放只入账一次，主动新增同金额仍可记，跨月修正刷新原月与新月', async (t) => {
  const { a, b } = await shared(t);
  const category = a.category('交通');
  const clientUuid = crypto.randomUUID();
  const replies = await Promise.all(Array.from({ length: 3 }, () => add(b.api, category, 1860, { clientUuid })));
  assert.equal(replies.filter((r) => !r.duplicate).length, 1);
  const { entry } = replies[0];
  assert.ok(replies.every((r) => r.entry.id === entry.id && r.entry.version === 1));
  await a.api('POST', '/entries', { categoryId: category, amountCents: 1860, clientUuid }, 409);
  await add(b.api, category, 1860);
  assert.equal((await b.api('GET', '/stats?month=2026-04')).total.expense, 3720);
  await b.api('PATCH', '/entries/' + entry.id, { version: 1, occurredOn: '2026-05-01' });
  for (const month of ['2026-04', '2026-05']) {
    assert.equal((await b.api('GET', '/stats?month=' + month)).total.expense, 1860);
  }
});

test('08　501 笔完整快照、分页、金额与分类筛选，后续提交不改变第一次导出', async (t) => {
  const { a, b } = await shared(t);
  const category = a.category('交通');
  for (let i = 0; i < 501; i++) await add(b.api, category, 200);
  await add(a.api, category, 1000);
  await add(b.api, category, 200, { occurredOn: '2026-03-31' });
  await add(b.api, a.category('餐饮'), 200);
  await add(b.api, category, 199);
  const query = april + '&member=me&direction=expense&minCents=200&maxCents=200&categoryId=' + category;
  await b.api('GET', '/entries?all=1&from=2026-02-30&to=2026-04-30', undefined, 400);
  await b.api('GET', '/entries?all=1&from=2026-04-01', undefined, 400);
  const slice=await b.api('GET',query+'&paged=1&limit=50');
  assert.equal(slice.total,501);
  assert.equal(slice.entries.length,50);
  assert.equal((await b.api('GET',query+'&paged=1&limit=50&offset=50')).snapshot,slice.snapshot);
  const firstPage = await b.api('GET', query);
  const nextPage = await b.api('GET', query + '&offset=500');
  assert.equal(firstPage.entries.length, 500);
  assert.equal(nextPage.entries.length, 1);
  const first = await b.api('GET', query + '&all=1');
  await add(b.api, category, 200);
  const second = await b.api('GET', query + '&all=1');
  assert.notEqual((await b.api('GET',query+'&paged=1&limit=50')).snapshot,slice.snapshot);
  assert.deepEqual(first.entries, [...firstPage.entries, ...nextPage.entries]);
  for (const [snapshot, count] of [[first, 501], [second, 502]]) {
    assert.ok(snapshot.complete);
    assert.equal(snapshot.total, count);
    assert.equal(snapshot.entries.reduce((n, e) => n + e.amount_cents, 0), count * 200);
  }
});

test('旧库可重复加载 schema，默认无预算，原有历史和无日志的旧记录继续可用', async (t) => {
  const env = setup(t);
  const a = await account(env, 'alice');
  const { entry } = await add(a.api, a.category('买菜'), 6800);
  const orig = await add(a.api, a.category('餐饮'), 1200);
  env.db.prepare("UPDATE entry_log SET detail = 'expense 1200' WHERE entry_id = ?").run(orig.entry.id);
  env.db.prepare('DELETE FROM entry_log WHERE entry_id = ?').run(entry.id);
  env.db.exec('DROP TABLE monthly_budgets; DROP TABLE active_households; DROP TABLE household_log;');
  env.db.exec(schema);
  env.db.exec(schema);
  assert.equal((await a.api('GET', budget)).amountCents, null);
  const old = (await a.api('GET', april)).entries.find((r) => r.id === entry.id);
  assert.equal(old.amount_cents, 6800);
  assert.equal(old.version, 0);
  const history = (await a.api('GET', '/entries/' + orig.entry.id + '/history')).history;
  assert.equal(history[0].detail, 'expense 1200');
  const edited = await a.api('PATCH', '/entries/' + entry.id, { version: 0, note: '补充备注' });
  assert.equal(edited.version, 1);
  env.db.prepare('UPDATE categories SET archived_at = 1 WHERE id = ?').run(entry.category_id);
  const deleted = await a.api('DELETE', '/entries/' + entry.id, { version: 1 });
  const restored = await a.api('POST', '/entries/' + entry.id + '/restore', { version: deleted.version });
  assert.equal(restored.entry.category_name, '买菜');
  assert.deepEqual(env.db.prepare('PRAGMA foreign_key_check').all(), []);
});

test('V15 预算旧版本不能覆盖、取消或复活新目标',async t=>{
  const {a}=await shared(t);
  const update=(revision,amountCents,code=200)=>a.api('PUT',budget,{revision,amountCents},code);
  await update(0,200000);
  const v=(await a.api('GET',budget)).revision;
  await update(v,250000);
  await update(v,180000,409);
  await update(v,null,409);
  const next=await a.api('GET',budget);
  assert.equal(next.amountCents,250000);
  await update(next.revision,null);
  await update(next.revision,100,409);
});
test('V15 分类、交接、角色与受限操作',async t=>{
  const {a,b}=await shared(t);
  const act=(x,action,id,code=200)=>x.api('POST','/manage',{action,id},code);
  const id=a.category('餐饮');
  await act(b,'archive',id,403);
  await act(a,'archive',id);
  assert.ok(!(await a.api('GET','/categories')).categories.find(c=>c.id===id));
  await act(a,'recover',id);
  await act(a,'transfer',b.user.id);
  assert.equal((await b.api('GET','/manage')).transfer.recipient,b.user.id);
  await act(b,'accept');
  assert.equal((await b.api('GET','/me')).user.role,'owner');
  await act(a,'archive',id,403);
  await act(b,'accept',undefined,409);
  await act(b,'remove',a.user.id,409);
});

test('V15 跨月退款、预留额度、旧端和对账版本',async t=>{
  const {a,b}=await shared(t);
  const {entry}=await add(a.api,a.category('餐饮'),30000);
  const path='/refunds/'+entry.id;
  const hdr={'X-Ledger-Version':'15'};
  const item={id:crypto.randomUUID(),cents:8000,status:'pending',day:'2026-05-03',reason:''};
  await b.api('POST',path,item,403);
  await a.api('POST',path,item);
  const check='/reconcile?month=2026-05';
  const old=await a.api('GET',check);
  assert.equal(old.paid,0);
  await a.api('POST',path,{...item,status:'paid',version:1,reason:'到账'});
  await a.api('POST',check,{revision:old.revision},409);
  await a.api('POST',path,{...item,id:crypto.randomUUID(),cents:22001},409);
  await a.api('DELETE','/entries/'+entry.id,{version:entry.version},409);
  await a.api('GET',april,undefined,426);
  const stats=await a.api('GET','/stats?month=2026-05',undefined,200,hdr);
  assert.equal(stats.total.expense,-8000);
  assert.equal(stats.total.balance,8000);
  assert.equal(stats.byCategory[0].cents,-8000);
  const list=await a.api('GET','/entries?month=2026-05&all=1',undefined,200,hdr);
  assert.equal(list.entries[0].source_id,entry.id);
  const current=await a.api('GET',check);
  assert.equal(current.paid,8000);
  await a.api('POST',check,{revision:current.revision});
  assert.equal((await a.api('GET',check)).checks[0].revision,current.revision);
  await a.api('POST',path,{...item,status:'cancelled',version:2,reason:'更正'});
  assert.equal((await a.api('GET',check)).paid,0);
});

test('V15 退款部分到账保留余款，旧版本不得重复拆分',async t=>{
  const {a}=await shared(t);
  const {entry}=await add(a.api,a.category('交通'),30000);
  const path='/refunds/'+entry.id;
  const row={id:crypto.randomUUID(),status:'pending',cents:10000,day:'2026-04-20',reason:''};
  await a.api('POST',path,row);
  const part={...row,status:'paid',cents:6000,day:'2026-05-01',version:1,reason:'部分到账'};
  await a.api('POST',path,part);
  await a.api('POST',path,part,409);
  const {rows}=await a.api('GET',path);
  assert.equal(rows.length,2);
  assert.equal(rows.find(r=>r.status==='pending').cents,4000);
  const m=await a.api('GET','/reconcile?month=2026-05');
  assert.equal(m.paid,6000);
  assert.equal(m.pending[0].cents,4000);
});
test('V15 指定设备账本、历史作者与邀请码撤销',async t=>{
  const {a,b}=await shared(t);
  const h=a.user.householdId;
  const headers={'X-Ledger-Book':b.user.householdId,'X-Household-Id':b.user.householdId};
  assert.equal((await b.api('GET','/me',undefined,200,headers)).user.householdId,b.user.householdId);
  await add(b.api,a.category('买菜'),7000);
  assert.equal((await b.api('GET',april,undefined,200,headers)).entries.length,0);
  await b.api('POST','/household/leave',{householdId:h,confirm:true});
  assert.equal((await a.api('GET','/me')).history[0].id,b.user.id);
  const invite=await a.api('POST','/household/invite');
  await a.api('POST','/household/revoke',{code:'invalid'},409);
  await a.api('POST','/household/revoke',{code:invite.code});
});
