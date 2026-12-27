/* 家庭记账本 · V15 橘园 */
import { createOrchard } from './orchard.js?v=15.1';

import { cellLabel, lunarLine, termOf, solarToLunar } from './lunar.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

/* ------------------------------------------------------------------ 图标集 */
/* 统一线性风格，替代 emoji。分类按名字匹配，匹配不到用默认图标。 */

const ICON = {
  add: '<path d="M12 5v14M5 12h14"/>',
  list: '<path d="M8 6.5h11M8 12h11M8 17.5h11"/><circle cx="4.6" cy="6.5" r="1"/><circle cx="4.6" cy="12" r="1"/><circle cx="4.6" cy="17.5" r="1"/>',
  stats: '<path d="M4.5 19.5h15"/><path d="M7.5 19.5v-6M12 19.5V8M16.5 19.5v-8.5"/>',
  user: '<circle cx="12" cy="8.5" r="3.6"/><path d="M5 20c.8-3.6 3.6-5.6 7-5.6s6.2 2 7 5.6"/>',
  backspace: '<path d="M20 6.5H9.2L3.5 12l5.7 5.5H20a1.5 1.5 0 0 0 1.5-1.5V8a1.5 1.5 0 0 0-1.5-1.5Z"/><path d="M12.5 9.8 16.2 14M16.2 9.8 12.5 14"/>',
  search: '<circle cx="11" cy="11" r="6.2"/><path d="M15.6 15.6 20 20"/>',
  empty: '<path d="M4.8 7.5h14.4l-1 11.2a1.8 1.8 0 0 1-1.8 1.6H7.6a1.8 1.8 0 0 1-1.8-1.6Z"/><path d="M8.4 7.5V6a3.6 3.6 0 0 1 7.2 0v1.5"/>',
  check: '<path d="M5 12.5 9.6 17 19 7.5"/>',
  close: '<path d="M6.5 6.5 17.5 17.5M17.5 6.5 6.5 17.5"/>',
  copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2.4"/><path d="M15.5 8.5V6.4A2.4 2.4 0 0 0 13.1 4H6.4A2.4 2.4 0 0 0 4 6.4v6.7a2.4 2.4 0 0 0 2.4 2.4h2.1"/>',
  people: '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.6-3 2.9-4.6 5.5-4.6s4.9 1.6 5.5 4.6"/><path d="M16 5.4a3.2 3.2 0 0 1 0 6.2"/><path d="M17.4 14.7c2 .6 3.2 2.1 3.6 4.3"/>',
  wallet: '<rect x="3.5" y="6" width="17" height="13" rx="3"/><path d="M3.5 10h17"/><circle cx="16.8" cy="14.6" r="1.1"/>',
  food: '<path d="M4 13h16a8 8 0 0 1-16 0Z"/><path d="M8.6 9.6c0-1.3 1.1-1.7 1.1-3"/><path d="M12 9.6c0-1.3 1.1-1.7 1.1-3"/>',
  grocery: '<path d="M4.5 8.5h15l-1.4 10a2 2 0 0 1-2 1.7H7.9a2 2 0 0 1-2-1.7Z"/><path d="M9 8.5V6.8a3 3 0 0 1 6 0v1.7"/>',
  transit: '<rect x="5" y="4.5" width="14" height="12.5" rx="3"/><path d="M5 12h14"/><circle cx="9" cy="14.6" r="1"/><circle cx="15" cy="14.6" r="1"/><path d="M8 20.5l1.4-3.5M16 20.5l-1.4-3.5"/>',
  home: '<path d="M4 10.8 12 4l8 6.8V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19Z"/><path d="M9.5 20.5v-5.2h5v5.2"/>',
  daily: '<path d="M9 3.5v3M15 3.5v3"/><rect x="4" y="6" width="16" height="14" rx="2.6"/><path d="M4 11h16"/>',
  health: '<path d="M12 20.5S4.5 16 4.5 10.4A4.4 4.4 0 0 1 12 7.6a4.4 4.4 0 0 1 7.5 2.8C19.5 16 12 20.5 12 20.5Z"/>',
  fun: '<rect x="3.5" y="7.5" width="17" height="9.5" rx="4.7"/><circle cx="8.4" cy="12.2" r="1.1"/><circle cx="15.6" cy="12.2" r="1.1"/><path d="M11 10.4v3.4"/>',
  study: '<path d="M4 6.5h6.2a2 2 0 0 1 1.8 1.1V20a2.4 2.4 0 0 0-2-1.2H4Z"/><path d="M20 6.5h-6.2a2 2 0 0 0-1.8 1.1V20a2.4 2.4 0 0 1 2-1.2H20Z"/>',
  gift: '<rect x="3.8" y="9" width="16.4" height="11.5" rx="2"/><path d="M3.8 13.2h16.4M12 9v11.5"/><path d="M12 9S10.6 4.5 8.2 4.5a2.3 2.3 0 0 0 0 4.5M12 9s1.4-4.5 3.8-4.5a2.3 2.3 0 0 1 0 4.5"/>',
  other: '<circle cx="12" cy="12" r="8.2"/><path d="M12 8.4v.2M12 11.6v4"/>',
  salary: '<rect x="3.5" y="6.5" width="17" height="11" rx="2.4"/><circle cx="12" cy="12" r="2.6"/><path d="M6.6 9.6v.2M17.4 14.2v.2"/>',
  bonus: '<path d="M12 3.6l2.5 5 5.5.8-4 3.9.9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-3.9 5.5-.8Z"/>',
  invest: '<path d="M4 17.5 9.2 12l3.4 3.2L20 7.5"/><path d="M15.5 7.5H20V12"/>',
  trend: '<path d="M4 15.5 9 10l3.5 3.5L20 6"/><path d="M15 6h5v5"/>',
};

const icon = (name, cls = '') => {
  const path = ICON[name] || ICON.other;
  return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
};

/* 分类名 → 图标 / 线性色调 */
const CATEGORY_ICON = {
  餐饮: 'food',
  买菜: 'grocery',
  交通: 'transit',
  日用: 'daily',
  住房: 'home',
  医疗: 'health',
  娱乐: 'fun',
  学习: 'study',
  人情: 'gift',
  其他: 'other',
  工资: 'salary',
  奖金: 'bonus',
  理财: 'invest',
  报销: 'wallet',
  兼职: 'salary',
  红包: 'gift',
};

const catIcon = (name) => icon(CATEGORY_ICON[name] || 'other', 'glyph-' + (CATEGORY_ICON[name] || 'other'));

const appearanceNames = { system: '跟随系统', light: '浅色', dark: '深色' };
const prefersDark = matchMedia('(prefers-color-scheme: dark)');
const root = document.documentElement;
function paintAppearance() {
  const mode = root.dataset.appearance;
  const dark = mode === 'dark' || (mode === 'system' && prefersDark.matches);
  root.dataset.tone = dark ? 'dark' : 'light';
  $('meta[name="theme-color"]').content = dark ? '#101f1a' : '#f7f5ee';
  const toggle = $('#authAppearance');
  toggle.innerHTML = dark
    ? '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19m0-14-1.5 1.5m-11 11L5 19"/></svg>'
    : '<svg viewBox="0 0 24 24"><path d="M20.5 14a9 9 0 01-10.7-11A9 9 0 1020.5 14Z"/></svg>';
  toggle.title = dark ? '切换到浅色' : '切换到深色';
  toggle.setAttribute('aria-label', toggle.title);
}
function setAppearance(mode) {
  root.dataset.appearance = mode;
  try { localStorage.setItem('ledger:appearance',mode); } catch {}
  paintAppearance();
}
$('#authAppearance').addEventListener('click', () => {
  setAppearance(root.dataset.tone === 'dark' ? 'light' : 'dark');
});
prefersDark.addEventListener?.('change',paintAppearance);
paintAppearance();

/* ------------------------------------------------------------------ 工具 */

const pad = (n) => String(n).padStart(2, '0');

/* 触屏和键盘两套提示 */
const isTouch = () => window.innerWidth <= 860 || window.matchMedia('(pointer: coarse)').matches;
const saveHint = () => (isTouch() ? '确认金额和分类后保存' : '可用数字键输入，按回车保存');

const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const monthStr = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;

const fmtMoney = (cents, { sign = false, symbol = true } = {}) => {
  const abs = Math.abs(cents || 0);
  const yuan = Math.floor(abs / 100);
  const fen = pad(abs % 100);
  const withComma = String(yuan).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const prefix = symbol ? '¥' : '';
  if(cents<0)sign=true;
  if (!sign) return `${prefix}${withComma}.${fen}`;
  if (cents < 0) return `−${prefix}${withComma}.${fen}`;
  return `${prefix}${withComma}.${fen}`;
};

const fmtMonthCN = (m) => {
  const [y, mm] = m.split('-');
  return `${y} 年 ${Number(mm)} 月`;
};

const dayLabel = (iso) => {
  const today = todayStr();
  const d = new Date(`${iso}T00:00:00`);
  const yest = new Date();
  yest.setDate(yest.getDate() - 1);
  const yestStr = `${yest.getFullYear()}-${pad(yest.getMonth() + 1)}-${pad(yest.getDate())}`;
  if (iso === today) return '今天';
  if (iso === yestStr) return '昨天';
  const week = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][d.getDay()];
  return `${Number(iso.slice(5, 7))} 月 ${Number(iso.slice(8, 10))} 日 · ${week}`;
};

async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** 密码不出浏览器：600k 次 PBKDF2，只把拉伸结果发出去 */
const HAS_SUBTLE = typeof crypto !== 'undefined' && !!crypto.subtle;

async function deriveAuthHash(username, password) {
  if (!HAS_SUBTLE) {
    const err = new Error('这个地址不能用。请用 https:// 开头的网址打开（手机用局域网 IP 是 http，浏览器会禁用密码加密）。');
    err.code = 'insecure';
    throw err;
  }
  const saltHex = (await sha256Hex(`ledger:v1:${username.toLowerCase()}`)).slice(0, 32);
  const salt = new Uint8Array(saltHex.match(/.{2}/g).map((h) => parseInt(h, 16)));
  const baseKey = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, [
    'deriveBits',
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: 600000, hash: 'SHA-256' },
    baseKey,
    256,
  );
  return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/* -------------------------------------------------------------- 网络层 */


const boxKey = () => state.me ? 'ledger:pending:'+state.me.id+':'+state.me.householdId : null;
// V14 arrays remain readable. Each new submission owns one storage key.
function readOutbox(key=boxKey()){
  if(!key)return [];
  try{
    const legacy=JSON.parse(localStorage.getItem(key)||'[]');
    if(key==='outbox')return Array.isArray(legacy)?legacy:[];
    const items=new Map(legacy.map(p=>[p.clientUuid,p]));
    for(const k of Object.keys(localStorage)){
      if(!k.startsWith(key+':'))continue;
      const p=JSON.parse(localStorage.getItem(k));
      if(p?.clientUuid)items.set(p.clientUuid,p);
    }
    return [...items.values()];
  }catch{return []}
}
function enqueueEntry(key,payload){
  const put=()=>localStorage.setItem(key+':'+payload.clientUuid,JSON.stringify(payload));
  try{put();return true}catch{
    invalidateCache(['/api/entries','/api/stats','/api/entries/deleted']);
    try{put();return true}catch{return false}
  }
}
function showPending(){
  const list=readOutbox();
  openModal('<div class="modal__title">同步与本机数据</div><p class="hint">仅显示当前账本。未收到确认前，请勿重复记账。</p>'+
    list.map((p,i)=>'<p class="modal__note">'+escapeAttr(p.occurredOn)+' · '+fmtMoney(p.amountCents)+' · '+escapeAttr(p.note||'无备注')+'<br>'+escapeAttr(p.rejected||'等待确认')+
    (p.rejected?'<button class="btn btn--ghost" data-fix="'+i+'">转回草稿</button>':'')+'</p>').join('')+
    '<button class="btn btn--primary" id="syncAll">重试同步</button>');
  $('#syncAll').onclick=()=>{closeModal();flushOutbox()};
  for(const btn of document.querySelectorAll('[data-fix]'))btn.onclick=()=>{
    if(flushing||state.saving||draftWarning())return toast('请先完成当前输入和同步');
    const p=list[Number(btn.dataset.fix)];
    if(!readOutbox().some(x=>x.clientUuid===p.clientUuid&&x.rejected))return toast('状态已改变，请刷新');
    const [yuan,dec]=(p.amountCents/100).toFixed(2).split('.');
    if(!removePending(boxKey(),p.clientUuid))return toast('本机存储不可用');
    state.draft={yuan,dec,direction:p.direction,note:p.note,date:p.occurredOn,categoryId:null};
    stashDraft();mergeEntries();closeModal();setView('add');toast('请重新选择分类');
  };
}
function syncNotice(){
  const bar=document.getElementById('pendingNotice');
  if(!bar)return;
  const n=readOutbox().length, old=readOutbox('outbox').length;
  bar.hidden=!n&&!old&&!state.offline&&!state.retrySave;
  bar.textContent=(state.offline?'离线查看 · 显示本机上次读取的数据。':'')+
    (old?'旧版有 '+old+' 笔待核对，无法确认所属账号，已保留在本机。':'');
  if (state.retrySave) {
    const item = state.retrySave.payload;
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'btn btn--ghost btn--sm';
    retry.textContent = '重试 ' + item.occurredOn + ' 的 ' + fmtMoney(item.amountCents);
    retry.disabled = state.saving;
    retry.onclick = () => saveDraft({ retryOriginal: true });
    bar.append('设备存储不可用，上一笔未收到回执，请勿关闭页面。', retry);
  }
  if(n){
    bar.append('本机暂计，其他成员需等同步完成后才能看到。');
    const retry=document.createElement('button');
    retry.type='button'; retry.className='btn btn--ghost btn--sm';
    retry.disabled=flushing || state.saving;
    retry.textContent=n+' 笔待同步 · '+(flushing?'同步中…':'重试'); retry.onclick=showPending;retry.textContent=n+' 笔待处理 · 查看';
    bar.append(retry);
  }
}
const looksOffline = (err) =>
  err?.code === 'timeout' || err instanceof TypeError || /Failed to fetch|NetworkError|Load failed|network/i.test(String(err?.message || ''));

const sharedDevice=()=>{try{return localStorage.getItem('ledger:shared-device')==='1'}catch{return true}};
const ACTIVE_BOOK = 'ledger:active-book';
const LOCKED = 'signed-out';
const CACHE_PREFIX = 'ledger:cache:';
const bookId = (user = state.me) => user ? user.id + ':' + user.householdId : '';
const requests = new Set();
let sessionEpoch = 0;
let cacheEpoch = 0;
let onUnauthorized = () => {};

function activeBook() {
  if (document.cookie.split('; ').includes('ledgerLocked=1')) return LOCKED;
  try {
    const current=localStorage.getItem(ACTIVE_BOOK)||'';
    const tab=sessionStorage.getItem(ACTIVE_BOOK);
    if(current===LOCKED)return LOCKED;
    return tab && tab.split(':')[0]===current.split(':')[0]?tab:current;
  }catch{return ''}
}

function rememberBook(value) {
  document.cookie = 'ledgerLocked=1; SameSite=Lax; Path=/; Max-Age=' + (value === LOCKED ? 31536000 : 0);
  try {
    if(value&&value!==LOCKED)sessionStorage.setItem(ACTIVE_BOOK,value);
    else sessionStorage.removeItem(ACTIVE_BOOK);
    localStorage.setItem(ACTIVE_BOOK, value);
  } catch { /* 仍允许在线记账 */ }
}

function cacheResponse(scope, path, data) {
  if(sharedDevice())return;
  if (!scope || scope === LOCKED) return;
  try { localStorage.setItem(CACHE_PREFIX + scope + ':' + path, JSON.stringify(data)); } catch { /* 容量不足时只用在线数据 */ }
}

async function api(method, path, body, { networkOnly = false } = {}) {
  const epoch = sessionEpoch;
  const cacheVersion = cacheEpoch;
  const auth = path.startsWith('/api/auth/');
  const me = path === '/api/me' && method === 'GET';
  const scope = me ? activeBook() : bookId();
  const cacheable = method === 'GET' && !networkOnly && !path.startsWith('/api/household/');
  const headers = { 'X-Ledger-Version':'15', 'content-type': 'application/json' };
  if(!auth && activeBook() && activeBook()!==LOCKED){
    const [account,book]=activeBook().split(':');
    if(account&&book)headers['X-Ledger-Book']=book;
  }
  if (!auth && !me && state.me) {
    headers['X-User-Id'] = String(state.me.id);
    headers['X-Household-Id'] = String(state.me.householdId);
  }
  const ctrl = new AbortController();
  const init = { method, credentials: 'same-origin', cache: 'no-store', headers, signal: ctrl.signal };
  if (body !== undefined) init.body = JSON.stringify(body);
  requests.add(ctrl);
  const timer = setTimeout(() => ctrl.abort(), 12000);

  let res, data;
  try {
    res = await fetch(path, init);
    data = res.ok ? await res.json() : (await res.json().catch(() => null)) || {};
    if (!data || typeof data !== 'object') throw new SyntaxError('未收到完整回执');
  } catch (err) {
    if (epoch !== sessionEpoch) throw new Error('已切换账号或账本');
    if ((!res || res.ok) && cacheable && !sharedDevice() && scope && activeBook() === scope && scope !== LOCKED) {
      try {
        const cached = JSON.parse(localStorage.getItem(CACHE_PREFIX + scope + ':' + path));
        if (cached && (!me || bookId(cached.user) === scope)) return { ...cached, offline: true };
      } catch { /* 无可用快照 */ }
    }
    if (ctrl.signal.aborted || err?.name === 'AbortError' || err instanceof SyntaxError) {
      throw Object.assign(new Error('未收到完整回执，请检查网络后重试。'), { code: 'timeout' });
    }
    throw err;
  } finally {
    clearTimeout(timer);
    requests.delete(ctrl);
  }
  if (epoch !== sessionEpoch) throw new Error('已切换账号或账本');
  if (!res.ok) {
    if (res.status === 401 && !auth) {
      onUnauthorized();
      throw Object.assign(new Error('未登录'), { status: 401 });
    }
    if (data.error === 'context_changed') {
      // 其他设备已更换当前账本。保留原队列，重新获取可访问的账本。
      resetBook();
      invalidateCache();
      rememberBook('');
      void boot();
    }
    let msg = data.message || '请求失败 (' + res.status + ')';
    if (res.status === 401 && auth) msg = '用户名或密码不对，密码区分大小写。';
    else if (res.status === 409 && path.includes('/auth/register')) msg = '这个用户名已经有人用了，换一个。';
    else if (res.status >= 500) msg = '服务没响应（' + res.status + '），过一会儿再试。';
    throw Object.assign(new Error(msg), { status: res.status, data });
  }
  if (cacheable && cacheVersion === cacheEpoch) cacheResponse(me ? bookId(data.user) : scope, path, data);
  return data;
}

/* ------------------------------------------------------------------ 状态 */

const state = {
  view: 'add',
  month: monthStr(),
  range: { kind: 'month', month: monthStr() },
  scrollMap: new Map(),
  bin: [],
  binLoading: false,
  highlightId: null,
  scope: 'all', // all | me | <memberId>
  me: null,
  members: [],
  households: [],
  categories: [],
  confirmedEntries: [],
  entries: [],
  stats: null,
  entriesLoading: false,
  statsLoading: false,
  listError: '',
  filters: { keyword: '', direction: 'all', category: 'all' },
  draft: {
    yuan: '',
    dec: null,
    direction: 'expense',
    categoryId: null,
    note: '',
    date: todayStr(),
  },
  saving: false,
  invite: null,
  inviteTimer: null,
};

const scopedMemberId = () => (state.scope === 'all' || state.scope === 'me' ? '' : state.scope);

/* ------------------------------------------------------------ 顶部小提示 */

let toastTimer = null;
function toast(message, action) {
  const el = $('#toast');
  el.hidden = false;
  el.innerHTML = '<span></span>';
  el.firstChild.textContent = message;
  for (const act of [action, action?.more].filter(Boolean)) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'toast__action';
    btn.textContent = act.label;
    btn.addEventListener('click', () => {
      hideToast();
      act.run();
    });
    el.appendChild(btn);
  }
  clearTimeout(toastTimer);
  const arms = () => {
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, action ? 5000 : 2600);
  };
  el.onmouseenter = () => clearTimeout(toastTimer);
  el.onmouseleave = arms;
  el.onfocusin = () => clearTimeout(toastTimer);
  el.onfocusout = arms;
  arms();
}

function hideToast() {
  const el = $('#toast');
  el.hidden = true;
  el.innerHTML = '';
}

/* ------------------------------------------------------------------ 弹层 */

function openModal(html) {
  showModal(`<div class="modal__card" role="dialog" aria-modal="true">${html}</div>`);
}

/** 整块替换弹层内容（调用方自己带 .modal__card） */
let modalReturnFocus = null;

const FOCUSABLE_SEL =
  'a[href], button:not([disabled]), input:not([disabled]):not([tabindex="-1"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function modalFocusables() {
  return [...$('#modal').querySelectorAll(FOCUSABLE_SEL)].filter((el) => el.getClientRects().length > 0);
}

/** 打开弹层。focusSelector 用来指定初始焦点，不传则取第一个可聚焦元素。 */
function showModal(html, focusSelector) {
  const modal = $('#modal');
  const prev = document.activeElement;
  modalReturnFocus = prev && prev !== document.body ? prev : null;

  modal.innerHTML = html;
  modal.hidden = false;

  const shell = $('#appScreen');
  if (shell) shell.inert = true;
  const auth = $('#authScreen');
  if (auth) auth.inert = true;

  modal.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', closeModal));
  const first = (focusSelector && modal.querySelector(focusSelector)) || modal.querySelector(FOCUSABLE_SEL);
  if (first) setTimeout(() => first.focus(), 30);
}

/** 清掉指定路径的 GET 缓存，改完资料/换账本后必须调 */
function invalidateCache(paths) {
  cacheEpoch++;
  try {
    const prefix = CACHE_PREFIX + bookId() + ':';
    for (const k of Object.keys(localStorage)) {
      if (k.startsWith('cache:/api/')) localStorage.removeItem(k);
      else if (k.startsWith(CACHE_PREFIX) && (!paths || paths.some(p => k === prefix + p || k.startsWith(prefix + p + '?')))) {
        localStorage.removeItem(k);
      }
    }
  } catch { /* 浏览器可能禁用了本地存储 */ }
}

function closeModal() {
  const modal = $('#modal');
  const hadModal = !modal.hidden;
  modal.hidden = true;
  modal.innerHTML = '';

  const shell = $('#appScreen');
  if (shell) shell.inert = false;
  const auth = $('#authScreen');
  if (auth) auth.inert = false;

  // 焦点还回去；触发元素可能已被 render() 重建，所以要判断还在不在文档里
  const back = modalReturnFocus;
  modalReturnFocus = null;
  if (hadModal) {
    if (back && document.contains(back) && !back.disabled) back.focus();
    else $('.nav__item.is-active')?.focus();
  }
}

$('#modal').addEventListener('click', (e) => {
  if (e.target.id === 'modal') closeModal();
});

// 弹层内 Tab 循环，不允许跑到背景
$('#modal').addEventListener('keydown', (e) => {
  if (e.key !== 'Tab') return;
  const list = modalFocusables();
  if (!list.length) return;
  const first = list[0];
  const last = list[list.length - 1];
  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault();
    first.focus();
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !$('#modal').hidden) closeModal();
});

/* ================================================================== 登录 */

const authMode = { mode: 'login' };

function setAuthMode(mode) {
  authMode.mode = mode;
  const seg = $('#authMode');
  seg.dataset.mode = mode;
  $$('.segmented__btn', seg).forEach((b) => {
    const on = b.dataset.mode === mode;
    b.classList.toggle('is-active', on);
    b.setAttribute('aria-selected', String(on));
  });
  const isReg = mode === 'register';
  $('#authTitle').textContent = isReg ? '创建你的账本' : '欢迎回来';
  $('#authSub').textContent = isReg ? '注册后即可邀请家人一起记账' : '登录你的家庭记账本';
  $('#displayNameField').hidden = !isReg;
  $('#usernameHint').hidden = $('#passwordHint').hidden = !isReg;
  $('#authSubmitText').textContent = isReg ? '创建账号' : '登录';
  $('#password').setAttribute('autocomplete', isReg ? 'new-password' : 'current-password');
  $('#authSubmit').dataset.mode = mode;
  clearAuthError();
  syncAuthButton();
}

function clearAuthError() {
  const box = $('#authError');
  box.hidden = true;
  box.textContent = '';
}

function showAuthError(msg) {
  const box = $('#authError');
  box.textContent = msg;
  box.hidden = false;
  // 手机上键盘弹起时错误框常在可视区外，必须拉回来
  try {
    box.scrollIntoView({ block: 'center', behavior: 'smooth' });
  } catch {
    /* 老浏览器忽略 */
  }
}

function authValidity() {
  const username = $('#username').value.trim();
  const password = $('#password').value;
  const displayName = $('#displayName').value.trim();
  if (username.length < 3) return { ok: false, reason: '用户名至少 3 位' };
  if (password.length < 8) return { ok: false, reason: '密码至少 8 位' };
  if (authMode.mode === 'register' && displayName.length < 1) return { ok: false, reason: '写一个家里叫你的名字' };
  return { ok: true, username, password, displayName };
}

function syncAuthButton() {
  const v = authValidity();
  const btn = $('#authSubmit');
  btn.disabled = !v.ok;
  const editing = $('#username').value.length > 0 || $('#password').value.length > 0;
  $('#authHint').textContent = editing && !v.ok ? v.reason : '';
}

function stashDraft(){
  if(sharedDevice())return;
  if(!state.me||state.saving||state.retrySave)return;
  try{
    const k='ledger:draft:'+bookId();
    if(draftWarning())sessionStorage.setItem(k,JSON.stringify(state.draft));
    else sessionStorage.removeItem(k);
  }catch{}
}
window.addEventListener('pagehide',stashDraft);
function resetBook() {
  state.visibleRows=50;state.incomeTrend=false;state.recentReceipts=[];state.lastSave=null;state.welcome=false;state.origin=null;state.repeatDay=false;
  stashDraft();
  sessionEpoch++;
  changingBook = false;
  flushing = false;
  for (const ctrl of requests) ctrl.abort();
  requests.clear();
  entriesSeq++; statsSeq++; binSeq++; pickRequest++;
  clearInterval(state.inviteTimer);
  clearOrchard();
  state.scrollMap.clear();
  monthAggCache.clear();
  pick.data = new Map();
  Object.assign(state, {
    me: null, members: [], households: [], categories: [], entries: [], confirmedEntries: [],
    loadedRange: null, rangeEcho: null, entriesLoading: false, statsLoading: false, binLoading: false,
    listError: '', binError: '', bin: [], stats: null, invite: null, inviteTimer: null,
    scope: 'all', highlightId: null, saving: false, retrySave: null, offline: false, joinCode: '',
    range: { kind: 'month', month: monthStr() }, month: monthStr(),
    filters: { keyword: '', direction: 'all', category: 'all' },
    draft: { yuan: '', dec: null, note: '', categoryId: null, date: todayYmd(), direction: 'expense' },
  });
  hideToast();
  closeModal();
  closePick({ restoreFocus: false });
  $('#pop').replaceChildren();
  $('#view').replaceChildren();
  paintShell();
  $('#sideRole').textContent = '—';
  $('#appScreen').hidden = true;
  document.body.classList.remove('is-app', 'has-savebar');
}

function showAuth() {
  resetBook();
  $('#authScreen').hidden = false;
  $('#username').value = '';
  $('#displayName').value = '';
  $('#password').value = '';
  setAuthMode('login');
  if (!isTouch() && document.activeElement === document.body) $('#username').focus({ preventScroll: true });
}

function showApp() {
  $('#authScreen').hidden = true;
  $('#appScreen').hidden = false;
  document.body.classList.add('is-app');
}

$('#authMode').addEventListener('click', (e) => {
  const btn = e.target.closest('.segmented__btn');
  if (!btn) return;
  setAuthMode(btn.dataset.mode);
});

$('#peekPassword').addEventListener('click', () => {
  const input = $('#password');
  const on = input.type === 'password';
  input.type = on ? 'text' : 'password';
  $('#peekPassword').classList.toggle('is-on', on);
  $('#peekPassword').setAttribute('aria-label', on ? '隐藏密码' : '显示密码');
  input.focus();
});

['#username', '#password', '#displayName'].forEach((sel) => {
  $(sel).addEventListener('input', () => {
    clearAuthError();
    syncAuthButton();
  });
});

$('#authForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const v = authValidity();
  if (!v.ok) {
    showAuthError(v.reason);
    return;
  }

  const btn = $('#authSubmit');
  const label = $('#authSubmitText');
  if ($('#authError')) $('#authError').hidden = true;
  const original = label.textContent;
  try{
    const shared=$('#sharedDevice').checked;
    if(shared&&Object.keys(localStorage).some(k=>k.startsWith('ledger:pending:')||k==='outbox')){
      showAuthError('请先在普通模式核对本机待传记录，再启用共用设备');return;
    }
    localStorage.setItem('ledger:shared-device',shared?'1':'0');
    if(shared)invalidateCache();
  }catch{}
  btn.classList.add('is-loading');
  btn.disabled = true;
  label.textContent = authMode.mode === 'register' ? '正在创建…' : '正在登录…';
  clearAuthError();

  try {
    const authHash = await deriveAuthHash(v.username, v.password);
    if (endingSession) await endingSession;
    state.welcome=authMode.mode==='register';
    if (authMode.mode === 'register') {
      await api('POST', '/api/auth/register', {
        username: v.username,
        displayName: v.displayName,
        authHash,
      });
    } else {
      await api('POST', '/api/auth/login', { username: v.username, authHash });
    }
    invalidateCache();
    rememberBook('');
    await boot();
  } catch (err) {
    const status = err.status;
    if (err.code === 'insecure') showAuthError(err.message);
    else if (err.code === 'timeout') showAuthError(err.message);
    else if (status === 401) showAuthError('用户名或密码不对，再试一次');
    else if (status === 409) showAuthError('这个用户名已经有人用了，换一个');
    else if (looksOffline(err)) showAuthError('网络不通，连上再试');
    else showAuthError(err.message || '出了点问题，再试一次');
  } finally {
    btn.classList.remove('is-loading');
    label.textContent = original;
    syncAuthButton();
  }
});

/* ================================================================== 启动 */

let endingSession = null;
function finishLogout() {
  if (activeBook() !== LOCKED || endingSession || navigator.onLine === false) return endingSession;
  endingSession = api('POST', '/api/auth/logout', {})
    .catch(() => { /* 离线锁会一直保留到主动登录 */ })
    .finally(() => { endingSession = null; });
  return endingSession;
}

async function boot() {
  if (activeBook() === LOCKED) {
    showAuth();
    void finishLogout();
    return;
  }
  let epoch = sessionEpoch;
  try {
    const me = await api('GET', '/api/me');
    if (epoch !== sessionEpoch || !me.user) return;
    if (state.me && bookId() !== bookId(me.user)) {
      resetBook();
      epoch = sessionEpoch;
    }
    state.me = me.user;
    state.members = me.members || [];
    state.historyAuthors=me.history||[];state.span=me.span;
    rememberBook(bookId());
    const [cats, books] = await Promise.all([
      api('GET', '/api/categories'),
      api('GET', '/api/households').catch(() => null),
    ]);
    if (epoch !== sessionEpoch) return;
    state.households = books?.households || [];
    state.categories = cats.categories || [];
    state.offline = !!(me.offline || cats.offline);
    setupOrchard();
    try{
      const cached=!sharedDevice()&&sessionStorage.getItem('ledger:draft:'+bookId());
      if(cached&&!draftWarning()&&window.confirm('继续上次在「'+state.me.householdName+'」未提交的输入？')){
        state.draft=JSON.parse(cached);state.view='add';
      }
    }catch{}
    showApp();
    paintShell();
    if (!state.draft.categoryId && !draftWarning()) {
      const first = lastCategory(state.draft.direction);
      if (first) state.draft.categoryId = first.id;
    }
    setView(state.view, { silent: true });
    await Promise.all([loadEntries(), loadStats()]);
    if (epoch === sessionEpoch && navigator.onLine !== false) flushOutbox();
  } catch (err) {
    if (epoch !== sessionEpoch) return;
    showAuth();
    if (err.status !== 401) showAuthError(looksOffline(err) ? '网络不通，暂时无法打开账本' : err.message || '账本加载失败，请重试');
  }
}

// 共用浏览器中的其他标签页和后退缓存，也必须立即收起旧账本。
window.addEventListener('storage', (event) => {
  if(event.key===ACTIVE_BOOK&&(event.newValue===LOCKED||state.me&&event.newValue&&event.newValue.split(':')[0]!==state.me.id)){
    try{sessionStorage.removeItem(ACTIVE_BOOK)}catch{}
    showAuth();
  }
  else if (state.me && (event.key === boxKey()||event.key?.startsWith(boxKey()+':'))) {loadEntries();loadStats();}
});
window.addEventListener('pagehide', (event) => {
  if (event.persisted && state.me) $('#appScreen').hidden = true;
});
window.addEventListener('pageshow', (event) => {
  if (!event.persisted || !state.me) return;
  if (activeBook() !== bookId()) showAuth();
  else showApp();
});

/* ------------------------------------------------------------ 头像 */

const AVATAR_EMOJI_MAP = {
  cat: '🐱',
  dog: '🐶',
  fox: '🦊',
  bear: '🐻',
  rabbit: '🐰',
  panda: '🐼',
  fish: '🐟',
};

/** 把 avatar 值画成一个头像节点（首字母 / 预设 emoji / 上传图片） */
function avatarNode(value, name, cls = 'avatar', id = '') {
  const label = escapeAttr((name || '?').slice(0, 1));
  const idAttr = id ? ` id="${id}"` : '';
  const v = value || '';
  if (v.startsWith('data:image/')) {
    // 额外加一个固定修饰类 av-img：cls 是变的（avatar / profile__avatar），
    // 只拼 `${cls}--img` 会生成 profile__avatar--img，而 CSS 里没有这条规则，
    // 图片就按原始尺寸画出来，撑破 46px 的圆框。
    return `<span class="${cls} ${cls}--img av-img"${idAttr}><img src="${escapeAttr(v)}" alt="" loading="lazy" /></span>`;
  }
  if (v.startsWith('emoji:')) {
    const key = v.slice(6);
    if (key === 'initial') return `<span class="${cls}"${idAttr}>${label}</span>`;
    const emo = AVATAR_EMOJI_MAP[key];
    if (emo) return `<span class="${cls} ${cls}--emoji av-emoji"${idAttr}>${emo}</span>`;
  }
  return `<span class="${cls}"${idAttr}>${label}</span>`;
}

let lastDay=todayStr();
function checkDay(){
  if(lastDay===todayStr())return;
  const previous=lastDay;lastDay=todayStr();
  if(!state.me||state.saving||state.view!=='add'||state.draft.date!==previous)return;
  if(!draftWarning()){state.draft.date=lastDay;render()}
  else toast('已过零点，仍记在 '+previous,{label:'改到今天',run:()=>{state.draft.date=todayStr();render()}});
}
setInterval(checkDay,30000);
function syncVisible(){
  checkDay();
  if(document.hidden||!navigator.onLine||!state.me||state.saving||flushing||changingBook||!$('#modal').hidden||!['home','stats'].includes(state.view))return;
  if(readOutbox().some(p=>!p.rejected))flushOutbox();
  else {loadEntries();loadStats()}
}
document.addEventListener('visibilitychange',syncVisible);
setInterval(()=>{
  if(state.members.length>1&&!state.entriesLoading&&!state.statsLoading)syncVisible();
},60000);
function paintShell() {
  const name = state.me?.displayName || state.me?.username || '—';
  $('#sideHousehold').textContent = state.me?.householdName || '家庭记账本';
  $('#sideUserName').textContent = name;
  const sideAv = $('#sideAvatar');
  if (sideAv) sideAv.outerHTML = avatarNode(state.me?.avatar, name, 'avatar', 'sideAvatar');
  const isOwner = state.me?.role === 'owner';
  $('#sideRole').textContent = isOwner ? '账本管理员' : '家庭成员';
  $('#monthLabel').textContent = fmtRangeCN(state.range);
  paintScope();
}

function authors(){
  const list=[...state.members,...(state.historyAuthors||[]).map(m=>({...m,display_name:m.display_name+'（已退出）'}))];
  return list.map(m=>({...m,display_name:m.display_name+(list.filter(k=>k.display_name===m.display_name).length>1?' · '+m.id.slice(-5):'')}));
}
function paintScope() {
  const btn = $('#scopeToggle');
  btn.dataset.scope = state.scope;
  $('#scopeText').textContent =
    state.scope === 'all'
      ? '全家'
      : state.scope === 'me'
        ? '只看我'
        : authors().find((m) => String(m.id) === String(state.scope))?.display_name || '历史记账人';
}

/* ================================================================== 导航 */

function setView(name, { silent = false } = {}) {
  if(name!=='list'&&name!=='add')state.origin=null;
  if(state.view==='add'&&name!=='add')stashDraft();
  if (!silent && name !== state.view) state.scrollMap.set(state.view, window.scrollY);
  orchard.navigation(name);
  state.view = name;
  $('#appScreen').dataset.page = name;
  $('#pageTitle').textContent = { home:'总览', add:'记一笔', list:'账单明细', stats:'收支统计', me:'我的家庭' }[name];
  if (name === 'me' && !state.binLoading && !state.bin.length) loadBin();
  $$('.nav__item').forEach((b) => {
    const on = b.dataset.view === name;
    b.classList.toggle('is-active', on);
    b.setAttribute('aria-selected', String(on));
  });
  render();
  const y = silent ? 0 : (state.scrollMap.get(name) ?? 0);
  window.scrollTo({ top: y, behavior: 'auto' });
  const v = $('#view');
  if (v && !silent) {
    v.classList.remove('view-enter');
    void v.offsetWidth;
    v.classList.add('view-enter');
  }
}

$$('.nav__item').forEach((btn) => btn.addEventListener('click', () => setView(btn.dataset.view)));
const switcher=$('#sideHousehold');
switcher.setAttribute('role','button');switcher.tabIndex=0;switcher.title='切换账本';
switcher.onclick=()=>{
  openModal('<h2 class="modal__title">切换账本</h2>'+state.households.filter(h=>!archivedBooks().includes(h.id)||h.id===state.me.householdId).map(h=>'<button class="btn btn--ghost btn--block" data-book-id="'+escapeAttr(h.id)+'">'+escapeAttr(h.name)+' · '+(h.id===state.me.householdId?'当前账本':h.memberCount+' 人')+'</button>').join('')+'<button class="btn btn--primary" data-close>取消</button>');
  document.querySelectorAll('[data-book-id]').forEach(b=>b.onclick=()=>{closeModal();if(b.dataset.bookId!==state.me.householdId)switchBook(b.dataset.bookId)});
};
switcher.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();switcher.click()}};
$('#sideUser').addEventListener('click', () => setView('me'));

/* ============================================================ 日期范围 */

/** 把 range 渲染成顶部那行字：2026 年 11 月 / 11 月 1 日 – 11 月 7 日 / 11 月 7 日 */
function fmtRangeCN(r) {
  if (!r || r.kind === 'month') return fmtMonthCN(r?.month || todayYmd().slice(0, 7));
  if (r.kind === 'day') return mdCN(r.day);
  if (r.label) return r.label;
  if (r.from === r.to) return mdCN(r.from);
  return `${mdCN(r.from)} – ${mdCN(r.to)}`;
}

/** 统计/明细都用它，避免两处各自算边界 */
function rangeBounds(r) {
  if (!r) return { from: todayYmd().slice(0, 7) + '-01', to: todayYmd() };
  if (r.kind === 'day') return { from: r.day, to: r.day };
  if (r.kind === 'range') return { from: r.from, to: r.to };
  const [y, m] = r.month.split('-').map(Number);
  return { from: `${r.month}-01`, to: `${r.month}-${pad2(new Date(y, m, 0).getDate())}` };
}

/** 「本月 / 这段时间 / 这一天」，统计文案用 */
function rangeNameCN() {
  const k = state.range.kind;
  if (k === 'month') return state.range.month === todayYmd().slice(0,7) ? '本月' : Number(state.range.month.slice(5)) + ' 月';
  if (k === 'day') return '这一天';
  return '这段时间';
}

function queryFor() {
  const q = new URLSearchParams({ member: state.scope });
  if (state.range.kind === 'range') {
    q.set('from', state.range.from);
    q.set('to', state.range.to);
  } else if (state.range.kind === 'day') {
    q.set('from', state.range.day);
    q.set('to', state.range.day);
  } else {
    q.set('month', state.range.month);
  }
  return q;
}

function setRange(r) {
  state.visibleRows=50;
  state.range = r;
  paintShell();
  loadEntries();
  loadStats();
  render();
}

$('#monthPrev').addEventListener('click', () => shiftRange(-1));
$('#monthNext').addEventListener('click', () => shiftRange(1));

/** 整月翻整月、单日翻单日；自定义区间按起点的月份整月移动 */
function shiftRange(delta) {
  const r = state.range;
  if (r.kind === 'day') return setRange({ kind: 'day', day: shiftYmd(r.day, delta) });
  const base = r.kind === 'month' ? r.month : (r.from || todayYmd()).slice(0, 7);
  const [y, m] = base.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  setRange({ kind: 'month', month: `${d.getFullYear()}-${pad2(d.getMonth() + 1)}` });
}

/* ------------------------------------------------------------ 日期面板 */

const WEEK_CN = ['一', '二', '三', '四', '五', '六', '日'];
const WD_CN = ['日', '一', '二', '三', '四', '五', '六'];
const pad2 = (n) => String(n).padStart(2, '0');
const ymdOf = (y, m, d) => `${y}-${pad2(m)}-${pad2(d)}`;
const todayYmd = () => {
  const d = new Date();
  return ymdOf(d.getFullYear(), d.getMonth() + 1, d.getDate());
};
const shiftYmd = (ymd, days) => {
  const [y, m, d] = ymd.split('-').map(Number);
  const t = new Date(y, m - 1, d + days);
  return ymdOf(t.getFullYear(), t.getMonth() + 1, t.getDate());
};
const mdCN = (ymd) => `${Number(ymd.slice(5, 7))} 月 ${Number(ymd.slice(8, 10))} 日`;
const weekdayOf = (ymd) => {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(y, m - 1, d).getDay();
};

const pick = {
  mode: 'days',
  month: todayYmd().slice(0, 7),
  sel: todayYmd(),
  data: new Map(),
  loading: false,
};
const monthAggCache = new Map();
let pickRequest = 0;
const monthCacheKey = month => [boxKey(),state.scope,month].join(':');

const PRESETS = [
  { key: 'thisMonth', label: '本月' },
  { key: 'lastMonth', label: '上月' },
  { key: 'last7', label: '近 7 天' },
  { key: 'last30', label: '近 30 天' },
  { key: 'thisYear', label: '今年' },
  { key: 'all', label: '全部' },
];

function presetRange(key) {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  const today = todayYmd();
  if (key === 'thisMonth') return { kind: 'month', month: `${y}-${pad2(m)}` };
  if (key === 'lastMonth') {
    const d = new Date(y, m - 2, 1);
    return { kind: 'month', month: `${d.getFullYear()}-${pad2(d.getMonth() + 1)}` };
  }
  if (key === 'last7') return { kind: 'range', from: shiftYmd(today, -6), to: today, label: '近 7 天' };
  if (key === 'last30') return { kind: 'range', from: shiftYmd(today, -29), to: today, label: '近 30 天' };
  if (key === 'thisYear') return { kind: 'range', from: `${y}-01-01`, to: today, label: '今年' };
  if (key === 'all') return { kind: 'range', from: state.span?.start && state.span.start<'2000-01-01'?state.span.start:'2000-01-01', to: state.span?.end>today?state.span.end:today, label: '全部' };
  return { kind: 'month', month: `${y}-${pad2(m)}` };
}

function popEl() {
  return $('#pop');
}

async function loadPickMonth(month) {
  const request = ++pickRequest;
  const cacheKey = monthCacheKey(month);
  if (monthAggCache.has(cacheKey)) {
    pick.loading = false;
    pick.data = monthAggCache.get(cacheKey);
    renderPick();
    return;
  }
  pick.loading = true;
  pick.data = new Map();
  renderPick();
  try {
    const q = new URLSearchParams({ month, member: state.scope });
    const data = await api('GET', `/api/entries?${q}&all=1`);
    const map = new Map();
    const entries = data.entries || [];
    [...entries, ...pendingEntries({ kind: 'month', month }, entries)].forEach((e) => {
      const cur = map.get(e.occurred_on) || { expense: 0, income: 0, count: 0 };
      if (e.direction === 'expense') cur.expense += e.amount_cents;
      else cur.income += e.amount_cents;
      cur.count += 1;
      map.set(e.occurred_on, cur);
    });
    if (request !== pickRequest) return;
    if (monthAggCache.size > 24) monthAggCache.clear();
    monthAggCache.set(cacheKey, map);
    if (month === pick.month) pick.data = map;
  } catch {
    if (request === pickRequest && month === pick.month) pick.data = new Map();
  } finally {
    if (request !== pickRequest) return;
    pick.loading = false;
    if (!popEl().hidden) {
      const day = document.activeElement?.dataset?.day;
      renderPick();
      if (day) popEl().querySelector(`[data-day="${day}"]`)?.focus({ preventScroll:true });
    }
  }
}

function openPick() {
  const r = state.range;
  pick.mode = 'days';
  pick.month = r.kind === 'month' ? r.month : (r.day || r.from || todayYmd()).slice(0, 7);
  pick.sel = r.kind === 'day' ? r.day : r.kind === 'range' ? r.from : todayYmd();
  pick.data = monthAggCache.get(monthCacheKey(pick.month)) || new Map();
  renderPick();
  const pop = popEl();
  $('#popBack').hidden = false;
  pop.hidden = false;
  pop.classList.toggle('is-sheet', window.innerWidth <= 860);
  if (window.innerWidth > 860) {
    const rect = $('#monthLabel').getBoundingClientRect();
    pop.style.left = `${Math.max(12, Math.min(rect.left, window.innerWidth - 372))}px`;
    pop.style.top = `${Math.min(rect.bottom + 8, window.innerHeight - 200)}px`;
  } else {
    pop.style.left = '';
    pop.style.top = 'auto';
  }
  $('#monthLabel').setAttribute('aria-expanded', 'true');
  requestAnimationFrame(() => pop.classList.add('is-open'));
  loadPickMonth(pick.month);
  const target = pop.querySelector('.cal__day[data-day]') || pop.querySelector('.pop__title');
  target?.focus?.();
}

function closePick({ restoreFocus = true } = {}) {
  const pop = popEl();
  pop.classList.remove('is-open');
  pop.hidden = true;
  $('#popBack').hidden = true;
  $('#monthLabel').setAttribute('aria-expanded', 'false');
  if (restoreFocus) $('#monthLabel').focus();
}

function goDay(day) {
  closePick();
  setRange({ kind: 'day', day });
  if (state.view !== 'list' && state.view !== 'stats') setView('list');
}

function renderPick() {
  const pop = popEl();
  const [y, m] = pick.month.split('-').map(Number);
  const title = pick.mode === 'days' ? `${y} 年 ${m} 月` : `${y} 年`;

  let body = '';
  if (pick.mode === 'days') {
    const offset = (new Date(y, m - 1, 1).getDay() + 6) % 7; // 周一起始
    const dim = new Date(y, m, 0).getDate();
    const prevDim = new Date(y, m - 1, 0).getDate();
    const cells = [];
    for (let i = offset - 1; i >= 0; i -= 1) {
      const d = prevDim - i;
      const ym = m === 1 ? { y: y - 1, m: 12 } : { y, m: m - 1 };
      const day = ymdOf(ym.y, ym.m, d);
      cells.push(`<button type="button" class="cal__day is-out" data-day="${day}" data-out="1" tabindex="-1">
        <span class="cal__num">${d}</span><span class="cal__sub">${cellLabel(day)}</span></button>`);
    }
    for (let d = 1; d <= dim; d += 1) {
      const day = ymdOf(y, m, d);
      const agg = pick.data.get(day);
      const cls = [
        'cal__day',
        day === pick.sel ? 'is-sel' : '',
        day === pick.sel && day === todayYmd() ? 'is-today' : '',
        day === todayYmd() && day !== pick.sel ? 'is-today-outline' : '',
        agg ? 'has-entry' : '',
      ]
        .filter(Boolean)
        .join(' ');
      cells.push(`<button type="button" class="${cls}" data-day="${day}" aria-label="${mdCN(day)} ${lunarLine(day)}${agg ? `，${agg.count} 笔` : ''}">
        <span class="cal__num">${d}</span><span class="cal__sub">${cellLabel(day)}</span></button>`);
    }
    const tailNeed = (7 - ((offset + dim) % 7)) % 7;
    const tail = tailNeed === 0 ? 0 : tailNeed;
    for (let i = 1; i <= tail; i += 1) {
      const ym = m === 12 ? { y: y + 1, m: 1 } : { y, m: m + 1 };
      const day = ymdOf(ym.y, ym.m, i);
      cells.push(`<button type="button" class="cal__day is-out" data-day="${day}" data-out="1" tabindex="-1">
        <span class="cal__num">${i}</span><span class="cal__sub">${cellLabel(day)}</span></button>`);
    }

    body = `
      <div class="cal__dow">${WEEK_CN.map((d) => `<span>${d}</span>`).join('')}</div>
      <div class="cal__grid">${cells.join('')}</div>`;
  } else {
    body = `<div class="cal__months">${Array.from({ length: 12 }, (_, i) => i + 1)
      .map((mm) => {
        const ym = `${y}-${pad2(mm)}`;
        const on = pick.month === ym;
        return `<button type="button" class="cal__mon${on ? ' is-on' : ''}" data-ym="${ym}">${mm} 月</button>`;
      })
      .join('')}</div>`;
  }

  const selAgg = pick.data.get(pick.sel);
  const selLine = pick.mode === 'days' ? lunarLine(pick.sel) : '';
  const selSum = selAgg
    ? `支出 ${fmtMoney(selAgg.expense)}${selAgg.income ? ` · 收入 ${fmtMoney(selAgg.income)}` : ''} · ${selAgg.count} 笔`
    : pick.loading
      ? '正在看这天的账…'
      : '这天还没有记账';

  pop.innerHTML = `
    <div class="pop__head">
      <button type="button" class="iconbtn" data-nav="-1" aria-label="上一${pick.mode === 'days' ? '个月' : '年'}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 6.5 8.5 12l6 5.5" /></svg>
      </button>
      <button type="button" class="pop__title" id="pickTitle" aria-label="切换年视图">${title}</button>
      <button type="button" class="iconbtn" data-nav="1" aria-label="下一${pick.mode === 'days' ? '个月' : '年'}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 6.5 15.5 12l-6 5.5" /></svg>
      </button>
    </div>
    <div class="calcard">
      <div class="calcard__top">
        <b class="calcard__date">${mdCN(pick.sel)}</b>
        <span class="calcard__week">周${WD_CN[weekdayOf(pick.sel)]}</span>
      </div>
      ${selLine ? `<div class="calcard__lunar">${selLine}</div>` : ''}
      <div class="calcard__sum${selAgg ? '' : ' is-empty'}">${selSum}</div>
    </div>
    <div class="pop__presets">
      <button type="button" class="chip chip--today" data-today${pick.sel === todayYmd() ? ' data-on' : ''}>今天</button>
      ${PRESETS.map((p) => `<button type="button" class="chip" data-preset="${p.key}">${p.label}</button>`).join('')}
    </div>
    ${body}
    <div class="pop__foot">
      <button type="button" class="btn btn--primary btn--sm" data-seeday>看这天的账</button>
      <button type="button" class="btn btn--ghost btn--sm" data-close>取消</button>
    </div>`;
}

popEl().addEventListener('click', (ev) => {
  const t = ev.target.closest('button');
  if (!t) return;
  if (t.dataset.close !== undefined) return closePick();
  if (t.dataset.nav) {
    const step = Number(t.dataset.nav);
    if (pick.mode === 'days') {
      const [py, pm] = pick.month.split('-').map(Number);
      const d = new Date(py, pm - 1 + step, 1);
      pick.month = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
      pick.data = monthAggCache.get(monthCacheKey(pick.month)) || new Map();
      renderPick();
      loadPickMonth(pick.month);
    } else {
      const [py] = pick.month.split('-').map(Number);
      pick.month = `${py + step}-01`;
      renderPick();
      loadPickMonth(pick.month);
    }
    return;
  }
  if (t.id === 'pickTitle') {
    pick.mode = pick.mode === 'days' ? 'months' : 'days';
    return renderPick();
  }
  if (t.dataset.today !== undefined) return goDay(todayYmd());
  if (t.dataset.preset) {
    closePick();
    return setRange(presetRange(t.dataset.preset));
  }
  if (t.dataset.ym) {
    pick.mode = 'days';
    pick.month = t.dataset.ym;
    pick.data = monthAggCache.get(monthCacheKey(pick.month)) || new Map();
    renderPick();
    loadPickMonth(pick.month);
    return;
  }
  if (t.dataset.seeday !== undefined) return goDay(pick.sel);
  if (t.dataset.day) {
    const day = t.dataset.day;
    pick.sel = day;
    if (t.dataset.out) {
      pick.month = day.slice(0, 7);
      pick.data = monthAggCache.get(monthCacheKey(pick.month)) || new Map();
      loadPickMonth(pick.month);
    }
    return goDay(day);
  }
});

document.addEventListener('keydown', (ev) => {
  if (popEl().hidden) return;
  if (ev.key === 'Escape') {
    ev.preventDefault();
    closePick();
    return;
  }
  if (pick.mode !== 'days') return;
  const cur = document.activeElement;
  if (!cur || !cur.dataset || !cur.dataset.day) return;
  const map = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
  if (!(ev.key in map)) return;
  ev.preventDefault();
  const nextDay = shiftYmd(cur.dataset.day, map[ev.key]);
  pick.sel = nextDay;
  if (nextDay.slice(0, 7) !== pick.month) {
    pick.month = nextDay.slice(0, 7);
    pick.data = monthAggCache.get(monthCacheKey(pick.month)) || new Map();
    loadPickMonth(pick.month);
  }
  renderPick();
  popEl().querySelector(`.cal__day[data-day="${nextDay}"]`)?.focus();
});

$('#monthLabel').addEventListener('click', () => {
  if (popEl().hidden) openPick();
  else closePick();
});
$('#popBack').addEventListener('click', () => closePick());

$('#scopeToggle').addEventListener('click', () => {
  state.scope = state.scope === 'all' ? 'me' : 'all';
  paintScope();
  loadEntries();
  loadStats();
  render();
});

/* ================================================================== 数据 */

function pendingEntries(range = state.range, confirmed = state.confirmedEntries) {
  if (!state.me || (scopedMemberId() && String(state.scope) !== String(state.me.id))) return [];
  const { from, to } = rangeBounds(range);
  const seen = new Set(confirmed.map(row => row.client_uuid));
  return readOutbox().filter(p => {
    if (p.rejected || p.occurredOn < from || p.occurredOn > to || !p.clientUuid || seen.has(p.clientUuid)) return false;
    seen.add(p.clientUuid);
    return true;
  }).map(p => ({
    pending: true, id: 'pending-' + p.clientUuid, client_uuid: p.clientUuid, created_by: state.me.id,
    amount_cents: p.amountCents, direction: p.direction, occurred_on: p.occurredOn,
    note: p.note, category_id: p.categoryId, author_name: state.me.displayName,
    category_name: state.categories.find(c => String(c.id) === String(p.categoryId))?.name || '历史分类',
  }));
}

function mergeEntries() {
  state.entries = [...pendingEntries(), ...state.confirmedEntries]
    .sort((a, b) => b.occurred_on.localeCompare(a.occurred_on));
}

function isIncomplete(data) {
  return !Array.isArray(data.entries) || data.complete === false || (data.complete !== true && data.entries.length >= 500) ||
    (data.total != null && data.total !== data.entries.length);
}

async function readLedgerPages(rangeKey,seq){
  const full='/api/entries?'+rangeKey+'&all=1';
  const scope=bookId();
  const limit=500;
  if(!navigator.onLine)return api('GET',full);
  let snapshot;
  const entries=[];
  for(let page=0;;page++){
    if(seq!==entriesSeq||scope!==bookId())throw Error('范围已改变');
    let data;
    try{
      data=await api('GET','/api/entries?'+rangeKey+'&paged=1&limit='+limit+'&offset='+entries.length,undefined,{networkOnly:true});
    }catch(err){
      if(looksOffline(err)&&seq===entriesSeq)return api('GET',full);
      throw err;
    }
    if(seq!==entriesSeq||scope!==bookId())throw Error('范围已改变');
    if(!data.snapshot)return api('GET',full);
    if(page===0)snapshot=data.snapshot;
    else if(snapshot!==data.snapshot)throw Error('读取期间账目已更新，请重新核对');
    entries.push(...data.entries);
    if(entries.length===data.total){
      const result={...data,entries,complete:true};
      cacheResponse(scope,full,result);
      return result;
    }
    if(!data.entries.length||entries.length>data.total)throw Error('明细未取全，请重试');
  }
}

let entriesSeq = 0;
async function loadEntries() {
  if (!state.me) return;
  monthAggCache.clear();
  const seq = (entriesSeq += 1);
  const rangeKey=String(queryFor());
  if(state.loadedRange!==rangeKey){state.confirmedEntries=[];state.rangeEcho=null}
  mergeEntries();
  state.entriesLoading = true;
  state.listError = '';
  render();
  try {
    const data = await readLedgerPages(rangeKey,seq);
    if (seq !== entriesSeq) return;
    state.loadedRange=rangeKey;
    state.confirmedEntries = data.entries || [];
    state.offline = !!data.offline;
    mergeEntries();
    if (isIncomplete(data)) state.listError = '当前服务仅返回部分明细，合计只含已读取记录。请缩短日期范围再导出。';
    state.rangeEcho = data.range || null;
  } catch (err) {
    if (seq !== entriesSeq) return;
    state.offline = looksOffline(err);
    state.listError = looksOffline(err) ? state.entries.length?'网络不通，显示上次读取的明细':'网络不通，暂时无法读取明细' : err.message;
  } finally {
    if (seq === entriesSeq) {
      state.entriesLoading = false;
      // 首页的「最近记的」也要吃到新数据
      render();
    }
  }
}

let statsSeq = 0;
async function loadStats() {
  if (!state.me) return;
  orchard.refresh();
  const seq = (statsSeq += 1);
  state.stats=null;
  state.statsLoading = true;
  if(state.view==='stats')render();
  try {
    const data = await api('GET', `/api/stats?${queryFor()}`);
    if (seq !== statsSeq) return;
    state.stats = data;
  } catch {
    if (seq !== statsSeq) return;
    state.stats = null;
  } finally {
    if (seq === statsSeq) {
      state.statsLoading = false;
      if (state.view === 'stats') render();
    }
  }
}

/* ------------------------------------------------------------- 筛选逻辑 */

const filterActive = () =>
  state.filters.gross || state.filters.min!=null || state.filters.max!=null || state.filters.confirmed || Boolean(state.filters.keyword.trim()) ||
  state.filters.direction !== 'all' ||
  state.filters.category !== 'all';

function filteredEntries(entries = state.entries, filters = state.filters) {
  const kw = filters.keyword.trim().toLowerCase();
  return entries.filter((e) => {
    if((filters.min!=null&&Math.abs(e.amount_cents)<filters.min)||(filters.max!=null&&Math.abs(e.amount_cents)>filters.max))return false;
    if(filters.confirmed && e.pending)return false;
    if(filters.gross && e.source_id)return false;
    if (filters.direction !== 'all' && e.direction !== filters.direction) return false;
    if (filters.category !== 'all' && String(e.category_id) !== String(filters.category)) return false;
    if (kw) {
      const hay = `${e.note || ''} ${e.category_name} ${e.author_name}`.toLowerCase();
      if (!hay.includes(kw) && !e.occurred_on.includes(kw) && (e.amount_cents/100).toFixed(2)!==Number(kw).toFixed(2)) return false;
    }
    return true;
  });
}

function sumOf(list, direction) {
  return list.filter((e) => e.direction === direction).reduce((s, e) => s + e.amount_cents, 0);
}

/* ================================================================== 渲染 */

function render() {
  const view = $('#view');
  document.body.classList.toggle('has-savebar', state.view === 'add');
  if (!view) return;
  try {
    const html = state.view === 'home' ? orchard.home() : state.view === 'add' ? renderAdd() : state.view === 'list' ? renderList() : state.view === 'stats' ? renderStats() : renderMe();
    view.classList.toggle('view--add', state.view === 'add');
    view.innerHTML = '<div id="pendingNotice" role="status" hidden></div>'+html;
    syncNotice();
    bindView();
  } catch (err) {
    console.error('[render]', err);
    state.lastRenderError = err;
    view.innerHTML = `<div class="empty">
      <span class="empty__icon">${icon('other')}</span>
      <b>这一页没画出来</b>
      <span>数据还在，只是渲染出了点问题。点下面重新加载一次。</span>
      <button type="button" class="btn btn--primary btn--sm" data-reload>重新加载</button>
    </div>`;
    $('#view')?.querySelector('[data-reload]')?.addEventListener('click', () => boot());
  }
}

/* ---------------------------------------------------------------- 记一笔 */

function lastCategory(dir){
  const cats=state.categories.filter(c=>c.direction===dir);
  try{return cats.find(c=>c.id===localStorage.getItem('ledger:last:'+bookId()+':'+dir))||cats[0]}catch{return cats[0]}
}
function templates(){
  if(sharedDevice())return [];
  try{return JSON.parse(localStorage.getItem('ledger:quick:'+bookId())||'[]')}catch{return []}
}
function saveTemplates(list){
  if(sharedDevice()){toast('共用设备不保存模板');return false}
  try{localStorage.setItem('ledger:quick:'+bookId(),JSON.stringify(list.slice(0,3)));return true}
  catch{toast('本设备无法保存模板');return false}
}
function renderAdd() {
  const d = state.draft;
  const cats = state.categories.filter((c) => c.direction === d.direction);
  const cents = draftCents(d);
  const canSave = cents > 0 && d.categoryId;
  const category = cats.find(c => String(c.id) === String(d.categoryId));
  const shortcuts = ['今天','昨天','前天'].map((label,i) => {
    const active = d.date === shiftYmd(todayYmd(),-i);
    return `<button type="button" class="chip ${active ? 'is-active' : ''}" data-date-offset="${-i}" aria-pressed="${active}">${label}</button>`;
  }).join('');
  const note = !cents
    ? '输入金额后即可保存'
    : !d.categoryId
      ? '选一个分类才能保存'
      : '';

  return `
    <div class="compose">
      ${sharedDevice()?'<p class="hint">共用设备 · 需联网记账，不保存离线草稿</p>':''}
      <section class="card compose__amount">
        <div class="amount-heading"><span>${d.direction === 'expense' ? '支出金额' : '收入金额'}</span><span class="amount-tag">${escapeAttr(category?.name || '未分类')}</span></div>
        <div class="amount">
          <span class="amount__cur">¥</span>
          <span class="amount__value ${cents ? '' : 'is-zero'}" data-fit="${amountFit()}" aria-live="polite">${draftText(d)}</span>
          <button type="button" class="amount__clear" id="clearAmount" aria-label="清空金额" ${cents ? '' : 'hidden'}>清空</button>
        </div>
      </section>

      <section class="card compose__cats">
        <p class="hint">${escapeAttr(state.me.householdName)} · 我记录 · ${state.members.length>1?"全家可见":"仅我一人"}</p>
        <div class="direction" role="group" aria-label="收支类型">
          <button type="button" data-dir="expense" aria-pressed="${d.direction === 'expense'}">支出</button>
          <button type="button" data-dir="income" aria-pressed="${d.direction === 'income'}">收入</button>
        </div>

        <div class="chips">${templates().map((t,i)=>'<button class="chip" data-template="'+i+'">'+escapeAttr((t.note||t.category_name).slice(0,8))+'</button>').join('')}</div>
        <div class="detail-label">选择分类</div>
        <div class="catgrid" role="group" aria-label="分类">
          ${cats
            .map(
              (c) => `<button type="button" class="cat" data-cat="${c.id}" aria-pressed="${String(d.categoryId) === String(c.id)}">
                  <span class="cat__icon">${catIcon(c.name)}</span>
                  <span>${escapeAttr(c.name)}</span>
                </button>`,
            )
            .join('')}
        </div>

        <div class="detail-label">备注与日期</div>
        ${state.range.kind!=='day'&&(rangeBounds(state.range).to<todayStr()||state.range.kind==='range')?'<button type="button" class="chip" id="supplementRange">在所选范围补记</button>':''}
        <div class="compose__meta">
          <input class="input" id="draftNote" placeholder="添加备注" value="${escapeAttr(d.note)}" aria-label="备注" />
          <input class="input input--date" id="draftDate" type="date" max="${todayStr()}" value="${escapeAttr(d.date)}" aria-label="日期" />
        </div>

        <div class="chips">${shortcuts}</div>
        <label class="hint"><input type="checkbox" id="stayDay" ${state.repeatDay?'checked':''}> 继续记这天</label>
      </section>

      <section class="card compose__pad">
        <div class="keypad">
          ${['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0']
            .map((k) => `<button type="button" class="key" data-key="${k}">${k}</button>`)
            .join('')}
          <button type="button" class="key" data-key="del" aria-label="退格">${icon('backspace')}</button>
        </div>

        <div class="savebar">
          <button type="button" class="btn btn--primary btn--block${canSave ? '' : ' is-blocked'}" id="saveEntry" ${state.saving ? 'disabled aria-busy="true"' : ''}>
            <span class="btn__label">记下<span class="save-detail">这笔</span>${d.direction === 'expense' ? '支出' : '收入'}</span>
            <span class="btn__spinner" aria-hidden="true"></span>
          </button>
          <p class="savenote" id="saveNote">${note || saveHint()}</p>
        </div>
      </section>
    </div>
    ${state.entries.length && !state.entriesLoading ? '<section class="recent">' + renderRecent() + '</section>' : ''}
  `;
}

/* 首页底部：本月最近几笔，没有就提示一句 */

function renderRecent() {
  const list = state.entries.slice(0, 3);
  return `<div class="reportline">
      <h3>最近记录</h3>
      <button type="button" class="btn btn--ghost btn--sm" data-jump="list">全部明细</button>
    </div>
    <div class="rows">
      ${list
        .map(
          (e) => `<button type="button" class="row" data-entry="${e.id}">
            <span class="row__icon ${e.direction === 'income' ? 'row__icon--income' : ''}">${catIcon(e.category_name)}</span>
            <span class="row__main">
              <span class="row__title">${escapeAttr(e.note || e.category_name)}</span>
              <span class="row__sub">${e.occurred_on.slice(5)} · ${escapeAttr(e.author_name || '')}</span>
            </span>
            <span class="row__amount ${e.direction === 'income' ? 'row__amount--income' : ''}">${e.source_id || e.direction === 'income' ? '+' : '−'}${fmtMoney(Math.abs(e.amount_cents), { symbol: false })}</span>
          </button>`,
        )
        .join('')}
    </div>`;
}

function escapeAttr(v) {
  return String(v ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

/* ------------------------------------------------------------------ 明细 */

function renderList() {
  const rows = filteredEntries();
  state.dayTotals=new Map();
  for(const e of rows){const sums=state.dayTotals.get(e.occurred_on)||{expense:0,income:0};sums[e.direction]+=e.amount_cents;state.dayTotals.set(e.occurred_on,sums)}
  const expense = sumOf(rows, 'expense');
  const income = sumOf(rows, 'income');
  const balance = income - expense;

  const isDay = state.range.kind === 'day';
  const periodLabel = filterActive()?'筛选后':state.range.kind === 'month' ? Number(state.range.month.slice(5))+'月' : isDay ? '当日' : '区间';
  const dayHead = (state.origin?'<button class="btn btn--ghost btn--sm" id="returnToStats">返回原统计</button>':'')+(isDay
    ? `<div class="dayhead">
        <div class="dayhead__main">
          <b>${mdCN(state.range.day)}</b>
          <span>周${WD_CN[weekdayOf(state.range.day)]}</span>
          <span class="dayhead__lunar">${lunarLine(state.range.day)}</span>
        </div>
        <button type="button" class="btn btn--ghost btn--sm" data-supplement>补记这天</button><button class="btn btn--ghost btn--sm" data-back="month">回到整月</button>
      </div>`
    : '');

  const memberOptions = [
    { value: 'all', label: '全家' },
    { value: 'me', label: '只看我' },
    ...authors().map((m) => ({ value: String(m.id), label: m.display_name })),
    ...(scopedMemberId()&&!authors().some(m=>String(m.id)===String(state.scope))?[{value:state.scope,label:'历史记账人'}]:[]),
  ];
  const catOptions = [
    { value: 'all', label: '全部分类' },
    ...state.categories.map((c) => ({ value: String(c.id), label: c.name })),
  ];

  const periodEmpty = !state.entriesLoading && !state.entries.length && !filterActive();
  if (periodEmpty && state.scope==="all" && !state.listError) {
    return `
      ${dayHead}
      ${state.listError ? `<p class="hint">${state.listError}</p>` : ''}
      ${emptyBlock()}`;
  }

  return `
    ${dayHead}
    ${state.filters.gross?'<p class="hint">原始支出 · 不含退款</p>':''}
    ${state.filters.confirmed?'<p class="hint">仅已确认 · 清除筛选可查看待同步</p>':''}
    ${rows.some(e => e.pending) ? '<p class="hint">本机暂计，含 ' + rows.filter(e => e.pending).length + ' 笔待同步。导出仅包含已确认记录。</p>' : ''}
    <div class="summary">
      <button type="button" class="summary__cell" data-jump="expense">
        <span class="summary__label">${periodLabel}支出</span>
        <span class="summary__value">${fmtMoney(expense)}</span>
        <span class="summary__hint">${rows.filter((e) => e.direction === 'expense').length} 笔</span>
      </button>
      <button type="button" class="summary__cell" data-jump="income">
        <span class="summary__label">${periodLabel}收入</span>
        <span class="summary__value summary__value--income">${fmtMoney(income)}</span>
        <span class="summary__hint">${rows.filter((e) => e.direction === 'income').length} 笔</span>
      </button>
      <button type="button" class="summary__cell" data-jump="stats">
        <span class="summary__label">${periodLabel}结余</span>
        <span class="summary__value summary__value--muted">${fmtMoney(balance, { sign: true })}</span>
        <span class="summary__hint">收入 − 支出</span>
      </button>
    </div>

    <div class="reportline"><b>当前明细 · ${rows.length} 笔</b><button type="button" class="btn btn--ghost btn--sm" id="downloadRows" ${!rows.length||state.entriesLoading||state.listError?'disabled':''}>导出 CSV</button></div>
    <div class="toolbar">
      <div class="toolbar__row">
        <span class="searchbox">
          ${icon('search')}
          <input id="searchInput" aria-label="搜索金额、日期、分类、备注或成员" placeholder="搜索金额、日期、备注…" value="${escapeAttr(state.filters.keyword)}" />
        </span>
        <select class="select" id="filterMember" aria-label="成员">
          ${memberOptions
            .map((o) => `<option value="${escapeAttr(o.value)}" ${state.scope === o.value ? 'selected' : ''}>${escapeAttr(o.label)}</option>`)
            .join('')}
        </select>
      </div>
      <div class="toolbar__row">
        <button class="btn btn--ghost btn--sm" id="amountFilter">${state.filters.min!=null||state.filters.max!=null?'¥'+(state.filters.min??0)/100+'–'+(state.filters.max==null?'不限':state.filters.max/100):'金额'}</button>
        <select class="select" id="filterDirection" aria-label="收支类型">
          ${[
            ['all', '收支不限'],
            ['expense', '只看支出'],
            ['income', '只看收入'],
          ]
            .map(([v, l]) => `<option value="${v}" ${state.filters.direction === v ? 'selected' : ''}>${l}</option>`)
            .join('')}
        </select>
        <select class="select" id="filterCategory" aria-label="分类">
          ${catOptions
            .map((o) => `<option value="${escapeAttr(o.value)}" ${state.filters.category === o.value ? 'selected' : ''}>${escapeAttr(o.label)}</option>`)
            .join('')}
        </select>
        ${filterActive() ? '<button type="button" class="btn btn--ghost btn--sm" id="clearFilters">清空筛选</button>' : ''}
      </div>
    </div>

    ${state.listError ? `<p class="hint">${escapeAttr(state.listError)}</p>` : ''}
    ${state.entriesLoading && !rows.length ? '<p class="loading">正在读取这个月的账目…</p>' : ''}
    ${!state.entriesLoading && !rows.length ? emptyBlock() : ''}
    ${rows.length ? groupRows(rows.slice(0,state.visibleRows||50)) : ''}
    ${rows.length>(state.visibleRows||50)?'<button class="btn btn--ghost btn--block" id="moreRows">继续加载 · 共 '+rows.length+' 笔</button>':''}
  `;
}

function emptyBlock() {
  if (filterActive()) {
    return `<div class="empty">
      <span class="empty__icon">${icon('search')}</span>
      <b>这些条件下没有账目</b>
      <span>换个关键词，或者清空筛选试试。</span>
    </div>`;
  }
  const label = state.range.kind==='range'?fmtRangeCN(state.range):state.range.kind === 'day' ? mdCN(state.range.day) : fmtMonthCN((state.range.month || todayYmd().slice(0, 7)));
  return `<div class="empty">
    <span class="empty__icon">${icon('empty')}</span>
    <b>${label}还没有记账</b>
    <span>记一笔，月底就知道钱去哪了。</span>
    <button type="button" class="btn btn--primary btn--sm" data-goto="add">记一笔</button>
  </div>`;
}

function groupRows(rows) {
  const groups = new Map();
  rows.forEach((e) => {
    if (!groups.has(e.occurred_on)) groups.set(e.occurred_on, []);
    groups.get(e.occurred_on).push(e);
  });
  const days = [...groups.keys()].sort((a, b) => (a < b ? 1 : -1));

  return days
    .map((day) => {
      const list = groups.get(day);
      const group=state.dayTotals?.get(day);
      const exp = group?.expense??sumOf(list,'expense');
      const inc = group?.income??sumOf(list,'income');
      const parts = [];
      if (exp) parts.push(`支出 ${fmtMoney(exp)}`);
      if (inc) parts.push(`收入 ${fmtMoney(inc)}`);
      const headHidden = state.range.kind === 'day';
      return `<section class="daygroup">
        <header class="daygroup__head"${headHidden ? ' hidden' : ''}>
          <span>${dayLabel(day)}</span>
          <span class="daygroup__sum">${parts.join(' · ')}</span>
        </header>
        <div class="rows">
          ${list
            .map(
              (e) => `<button type="button" class="row${String(e.id) === String(state.highlightId) ? ' is-new' : ''}" data-entry="${e.id}">
                <span class="row__icon ${e.direction === 'income' ? 'row__icon--income' : ''}">${catIcon(e.category_name)}</span>
                <span class="row__main">
                  <span class="row__title">${escapeAttr(e.note || e.category_name)}</span>
                  <span class="row__sub">${e.pending ? '待同步 · ' : ''}${e.note ? `${escapeAttr(e.category_name)} · ` : ''}${escapeAttr(e.author_name || '')}</span>
                </span>
                <span class="row__amount ${e.direction === 'income' ? 'row__amount--income' : ''}">
                  ${e.source_id || e.direction === 'income' ? '+' : '−'}${fmtMoney(Math.abs(e.amount_cents), { symbol: false })}
                </span>
              </button>`,
            )
            .join('')}
        </div>
      </section>`;
    })
    .join('');
}

/* ------------------------------------------------------------------ 统计 */

function renderStats() {
  const s = state.stats;
  if (state.statsLoading && !s) return '<p class="loading">正在汇总收支…</p>';
  if (!s) return '<p class="loading">暂时拿不到统计数据</p>';

  const total = s.total || { expense: 0, income: 0, balance: 0 };
  const empty = !(s.byDay||[]).length;

  const bounds = rangeBounds(state.range);
  // “全部”从第一笔记录起算，长区间按自然月或年汇总。
  const daily = s.byDay || [];
  const start = state.range.label === '全部' && daily.length ? daily[0].day : bounds.from;
  const days = Math.round((Date.parse(bounds.to) - Date.parse(start)) / 86400000) + 1;
  const unit = days > 1096 ? 'year' : days > 45 ? 'month' : 'day';
  const keyFor = day => day.slice(0, { year:4, month:7, day:10 }[unit]);
  const buckets = new Map();
  for (let day = start; day <= bounds.to;) {
    buckets.set(keyFor(day), 0);
    if (unit === 'day') day = shiftYmd(day, 1);
    else if (unit === 'month') day = shiftYmd(rangeBounds({ kind:'month', month:keyFor(day) }).to, 1);
    else day = String(Number(keyFor(day)) + 1) + '-01-01';
  }
  daily.forEach(({day, direction, cents}) => {
    const key = keyFor(day);
    if (direction === (state.incomeTrend?'income':'expense')) buckets.set(key, (buckets.get(key) || 0) + cents);
  });
  const peak = Math.max(1, ...Array.from(buckets.values(),Math.abs));
  const dayBars = Array.from(buckets, ([key, cents]) => {
    const label = unit === 'day' ? mdCN(key) : unit === 'month' ? fmtMonthCN(key) : key + ' 年';
    const tip = escapeAttr(`${label} ${state.incomeTrend?'收入':'净支出'} ${fmtMoney(cents)}`);
    return `<button type="button" class="spark__col" data-trend-day="${key}" aria-label="${tip}，查看明细" title="${tip}">
      <span class="spark__bar ${!cents ? 'is-empty' : cents === peak ? 'is-peak' : ''}" style="height:${Math.abs(cents) / peak * 100}%;${cents<0?'background:#368963':''}"></span>
    </button>`;
  }).join('');
  const axisLabel = d => unit === 'day' ? mdCN(d) : unit === 'month' ? d.slice(0,7) : d.slice(0,4) + ' 年';
  const counts = dir => (s.byCategory || []).reduce((n,c) => n + (c.direction === dir ? c.n : 0),0);

  const cats = (s.byCategory || []).filter((c) => c.direction === (state.incomeTrend?'income':'expense')).sort((a, b) => b.cents - a.cents);

  const catTotal = cats.reduce((acc, c) => acc + Math.abs(c.cents), 0) || 1;

  const members = new Map();
  (s.byMember || []).forEach((m) => {
    const selected = state.scope === 'me' ? state.me.id : state.scope;
    if (selected !== 'all' && String(m.id) !== String(selected)) return;
    const cur = members.get(String(m.id)) || { id: m.id, name: m.display_name, expense: 0, income: 0 };
    if (m.direction === 'expense') cur.expense += m.cents;
    else cur.income += m.cents;
    members.set(String(m.id), cur);
  });
  const memberList = [...members.values()].sort((a, b) => b.expense - a.expense);

  return `
    <div class="v15-row"><button class="btn btn--ghost btn--sm" id="reviewMonth">月度对账</button><button class="btn btn--ghost btn--sm" id="trendSwitch">${state.incomeTrend?'查看支出':'查看收入'}</button></div>
    ${pendingEntries().length ? '<p class="limit">统计仅含已同步记录，待同步金额请到总览查看。</p>' : ''}
    <div class="summary">
      <button type="button" class="summary__cell" data-jump="expense">
        <span class="summary__label">${rangeNameCN()}支出</span>
        <span class="summary__value">${fmtMoney(total.expense)}</span>
        <span class="summary__hint">${counts('expense')} 笔</span>
      </button>
      <button type="button" class="summary__cell" data-jump="income">
        <span class="summary__label">${rangeNameCN()}收入</span>
        <span class="summary__value summary__value--income">${fmtMoney(total.income)}</span>
        <span class="summary__hint">${counts('income')} 笔</span>
      </button>
      <button type="button" class="summary__cell" data-jump="list">
        <span class="summary__label">${rangeNameCN()}结余</span>
        <span class="summary__value summary__value--muted">${fmtMoney(total.balance, { sign: true })}</span>
        <span class="summary__hint">收入 − 支出</span>
      </button>
    </div>

    ${
      empty
        ? `<div class="empty" style="margin-top:16px">
            <span class="empty__icon">${icon('trend')}</span>
            <b>所选日期暂无记录</b>
            <span>记上几笔，这里就会长出趋势图。</span>
            <button type="button" class="btn btn--primary btn--sm" data-goto="add">记一笔</button>
          </div>`
        : `
        ${orchard.insight()}
        <h3 class="section-title">${state.incomeTrend?'收入':'净支出'}趋势 <small>${unit === 'day' ? '按日' : unit === 'month' ? '按月' : '按年'}</small></h3>
        <div class="sparkbox">
          <div class="spark">${dayBars}</div>
          <div class="spark__axis">
            <span>${axisLabel(start)}</span>
            <span>${rangeNameCN()}累计 ${fmtMoney(state.incomeTrend?total.income:total.expense)}</span>
            <span>${axisLabel(bounds.to)}</span>
          </div>
        </div>

        <div class="breakdown"><section>
        <h3 class="section-title">${state.incomeTrend?'收入':'净支出'}构成</h3>
        ${
          cats.length
            ? `<div class="bars">
                ${cats
                  .map(
                    (c) => `<button type="button" data-spending="${escapeAttr(c.id)}" class="bar">
                      <span class="bar__name">${catIcon(c.name)}<span>${escapeAttr(c.name)}</span></span>
                      <span class="bar__track"><span class="bar__fill" style="width:${(Math.abs(c.cents) / catTotal) * 100}%"></span></span>
                      <span class="bar__value">${fmtMoney(c.cents)}</span>
                    </button>`,
                  )
                  .join('')}
              </div>`
            : '<p class="muted">所选日期暂无支出。</p>'
        }

        </section><section>
        <h3 class="section-title">成员收支</h3>
        ${
          memberList.length
            ? `<div class="memlist">
                ${memberList
                  .map(
                    (m) => `<div role="button" tabindex="0" data-author="${escapeAttr(m.id)}" class="memrow">
                      <span class="avatar">${escapeAttr((m.name || '?').slice(0, 1))}</span>
                      <span style="flex:1;min-width:0">
                        <span class="memrow__name">${escapeAttr(m.name)}</span>
                        <span class="memrow__meta">收入 ${fmtMoney(m.income)}</span>
                      </span>
                      <span class="row__amount">${fmtMoney(m.expense)}</span>
                    </div>`,
                  )
                  .join('')}
              </div>`
            : ''
        }
        </section></div>
        <p class="trend-note">${rangeNameCN()}共 ${memberList.length} 人记账，截至今日已发生日均支出 <b>${fmtMoney(Math.round(daily.filter(d=>d.direction==='expense'&&d.day<=todayYmd()).reduce((v,d)=>v+d.cents,0) / Math.max(1, Math.round((Date.parse(bounds.to<todayYmd()?bounds.to:todayYmd())-Date.parse(start))/86400000)+1)))}</b>。</p>
      `
    }
  `;
}

/* ------------------------------------------------------------------ 我的 */

async function openManage(section){
  const epoch=sessionEpoch;
  try{
    const info=await api('GET','/api/manage',undefined,{networkOnly:true});
    if(epoch!==sessionEpoch)return;
    const owner=state.me.role==='owner',x=escapeAttr;
    const button=(action,label,id='')=>'<button class="btn btn--ghost btn--sm" data-manage="'+action+'" data-id="'+x(id)+'">'+label+'</button>';
    const row=(title,tools='')=>'<div class="v15-row"><span>'+x(title)+'</span><div>'+tools+'</div></div>';
    const date=t=>new Date(t*1000).toLocaleString('zh-CN');
    const labels={transfer:'发起交接',accept:'接任管理员',cancelTransfer:'取消交接',leave:'退出家庭',join:'加入家庭',budget:'调整预算',remove:'移除成员',revoke:'撤销邀请',invite:'发出邀请',rename:'修改账本名',archive:'归档分类',recover:'恢复分类',first:'调整分类顺序',category:'修改分类'};
    let html='';
    if(section==='家庭管理'){
      html=row(state.me.householdName,owner?button('rename','改名'):'');
      if(info.expires)html+=row('邀请有效至 '+date(info.expires),button('revoke','撤销'));
      if(info.transfer)html+=row('等待交接 · '+date(info.transfer.expires)+' 前有效',owner?button('cancelTransfer','撤回'):info.transfer.recipient===state.me.id?button('accept','接受管理权')+button('cancelTransfer','拒绝'):'');
      for(const m of state.members)html+=row(m.display_name+' · '+(m.role==='owner'?'管理员':'成员'),owner&&m.role!=='owner'?button('transfer','指定接任',m.id)+button('remove','移除',m.id):'');
      html+='<h3>家庭动态</h3>'+info.events.map(e=>row(e.display_name+' · '+(labels[e.action]||'更新家庭')+' · '+date(e.created_at))).join('');
    }else if(section==='分类管理'){
      for(const dir of ['expense','income']){
        html+=row(dir==='expense'?'支出':'收入',owner?button('new','添加分类',dir):'');
        for(const c of info.categories.filter(c=>c.direction===dir))html+=row(c.name+(c.archived_at?' · 已归档':''),!owner?'':c.archived_at?button('recover','恢复',c.id):button('first','置顶',c.id)+button('category','改名',c.id)+button('archive','归档',c.id));
      }
    }else{
      html='<p class="hint">按登录时间排列，修改密码会退出其他会话。</p>'+info.devices.map(d=>row(date(d.created_at)+(d.current?' · 当前设备':''))).join('')+
      button('sessions','退出其他会话')+
      '<h3>更改密码</h3><input class="input" id="oldPwd" type="password" autocomplete="current-password" placeholder="原密码"><input class="input" id="newPwd" type="password" autocomplete="new-password" placeholder="新密码，至少 8 位"><input class="input" type="password" id="againPwd" autocomplete="new-password" placeholder="再次输入新密码">'+button('password','确认修改');
    }
    openModal('<h2 class="modal__title">'+x(section)+'</h2><div class="v15-manage">'+html+'</div><p role="alert" id="manageError"></p><button class="btn btn--primary" data-close>完成</button>');
    document.querySelectorAll('[data-manage]').forEach(btn=>btn.onclick=async()=>{
      const {manage:action,id}=btn.dataset;
      const data={action,id,expires:info.expires};
      const target=state.members.find(m=>m.id===id)?.display_name;
      if(['rename','new','category'].includes(action)){
        const name=prompt(action==='rename'?'新账本名（最多 24 字）':action==='category'?'历史记录也会显示新分类名（最多 12 字）':'新分类名（最多 12 字）')?.trim();
        if(!name)return;
        if(name.length>(action==='rename'?24:12))return toast('名称过长');
        data.name=name;data.direction=id;
      }
      if(action==='remove'&&!confirm('移除 '+target+'？其历史记录保留，将无法继续访问本账本。'))return;
      if(action==='transfer'&&!confirm('邀请 '+target+' 接任管理员？对方接受后你会成为普通成员。'))return;
      if(action==='sessions'&&!confirm('退出其他设备上的所有登录？'))return;
      btn.disabled=true;
      try{
        if(action==='password'){
          if(!$('#oldPwd').value||$('#newPwd').value.length<8||$('#newPwd').value!==$('#againPwd').value)throw Error('核对原密码和两次新密码');
          data.old=await deriveAuthHash(state.me.username,$('#oldPwd').value);
          data.next=await deriveAuthHash(state.me.username,$('#newPwd').value);
        }
        if(epoch!==sessionEpoch)return;
        await api('POST',action==='new'?'/api/categories':'/api/manage',data);
        if(epoch!==sessionEpoch)return;
        closeModal();invalidateCache();await boot();toast('操作已完成');
      }catch(err){if($('#manageError'))$('#manageError').textContent=err.message;btn.disabled=false}
    });
  }catch(err){toast(err.message)}
}

function archivedBooks(){
  try{return JSON.parse(localStorage.getItem('ledger:hidden:'+state.me.id)||'[]')}catch{return []}
}
function renderMe() {
  const me = state.me || {};
  const name = me.displayName || me.username || '—';
  const isOwner = me.role === 'owner';

  return `
    <div class="panel profile-panel">
      <div class="profile">
        ${avatarNode(me.avatar, name, 'profile__avatar')}
        <div style="flex:1;min-width:0">
          <div class="profile__name">${escapeAttr(name)}</div>
          <div class="profile__meta">@${escapeAttr(me.username || '')} · ${escapeAttr(me.householdName || '')}</div>
        </div>
        <button type="button" class="btn btn--ghost btn--sm" data-edit-profile>编辑资料</button>
      </div>
    </div>

    <div class="panel">
      <div class="panel__title">我的账本</div>
      ${state.recentReceipts?.length?'<button class="btn btn--ghost" id="receipts">最近提交</button>':''}
      <p class="panel__desc">每本账独立保存。想和家人从头开始，可新建空白账本再邀请。</p>
      <div class="memlist">${state.households.filter(h=>h.id===me.householdId||!archivedBooks().includes(h.id)).map(h => `
        <div class="memrow">
          <span style="flex:1;min-width:0">
            <span class="memrow__name">${escapeAttr(h.name)}</span>
            <span class="memrow__meta">${h.memberCount === 1 ? '个人账本' : h.memberCount + ' 人共享'} · ${h.role === 'owner' ? '管理员' : '成员'}</span>
          </span>
          ${String(h.id) === String(me.householdId) ? '<span class="muted">当前账本</span>' :
            `<button type="button" class="btn btn--ghost btn--sm" data-switch-book="${escapeAttr(h.id)}">切换</button>`}
        </div>`).join('') || '<p class="hint">暂时无法读取账本列表，请联网刷新。</p>'}</div>
      <div class="stack">
        <button type="button" class="btn btn--ghost btn--sm" id="archiveBooks">本机归档</button>
        <button type="button" class="btn btn--ghost btn--sm" id="newHousehold">新建账本</button>
        <button type="button" class="btn btn--ghost btn--sm" id="refreshHouseholds">刷新家庭</button>
      </div>
    </div>
    <section class="panel"><h3 class="panel__title">账本与账号</h3><div class="stack">
    <button class="btn btn--ghost btn--sm" data-tools="家庭管理">家庭管理</button><button class="btn btn--ghost btn--sm" data-tools="分类管理">分类管理</button><button class="btn btn--ghost btn--sm" data-tools="登录与设备">登录与设备</button>
    </div><p class="panel__desc">只看我仅筛选记账人。家人仍能看到本账本的所有记录，私人开销请另建账本。</p></section>
    ${orchard.settings()}
    <div class="panel">
      <div class="panel__title">外观</div>
      <div class="appearance" role="group" aria-label="界面外观">
        ${Object.entries(appearanceNames).map(([key,label]) => `<button type="button" data-appearance-choice="${key}" aria-pressed="${root.dataset.appearance === key}">${label}</button>`).join('')}
      </div>
    </div>
    <div class="panel">
      <div class="panel__title">账本成员 <span class="muted">${state.members.length} 人</span></div>
      <p class="panel__desc">成员能看全部共享记录，只能修改自己的账。管理员可设置预算、邀请家人，并在填写原因后代为修改。</p>
      <div class="memlist">
        ${state.members
          .map(
            (m) => `<div class="memrow">
              ${avatarNode(m.avatar, m.display_name, 'avatar')}
              <span style="flex:1;min-width:0">
                <span class="memrow__name">${escapeAttr(m.display_name)}</span>
                <span class="memrow__meta">${m.role === 'owner' ? '账本管理员' : '家庭成员'}</span>
              </span>
              ${String(m.id) === String(me.id) ? '<span class="muted">是你</span>' : ''}
            </div>`,
          )
          .join('')}
      </div>
    </div>

    <div class="panel">
      <div class="panel__title">看账范围</div>
      <p class="panel__desc">选择明细和统计中显示的成员范围。</p>
      <div class="scopechoice">
        <button type="button" class="scopeoption ${state.scope === 'all' ? 'is-active' : ''}" data-scope="all">
          全家<small>${state.members.length} 个人的账</small>
        </button>
        <button type="button" class="scopeoption ${state.scope === 'me' ? 'is-active' : ''}" data-scope="me">
          只看我<small>只统计我记的</small>
        </button>
      </div>
    </div>

    ${isOwner ? `<div class="panel">
      <div class="panel__title">邀请家人</div>
      <p class="panel__desc">新成员可以查看「${escapeAttr(me.householdName)}」的全部历史。邀请码 10 分钟内有效，只能用一次。</p>
      <div class="invite-code" id="inviteCode" title="点击复制">${state.invite ? escapeAttr(state.invite.code) : ''}</div>
      ${
        state.invite
          ? `<p class="muted" id="inviteHint">还剩 ${state.invite.left} 秒失效${state.invite.copied ? ' · 已复制' : ' · 点数字可复制'}</p>`
          : ''
      }
      <div class="stack">
        <button type="button" class="btn btn--primary btn--sm" id="genInvite">${state.invite ? '换一个邀请码' : '生成邀请码'}</button>
        ${state.invite ? '<button type="button" class="btn btn--ghost btn--sm" id="revokeInvite">撤销邀请码</button>' : ''}
      </div>
    </div>` : ''}

    <div class="panel">
      <div class="panel__title">加入家庭</div>
      <p class="panel__desc">输入 6 位邀请码，核对邀请人和家庭后再加入。原有账本会保留。</p>
      <div class="invite-row">
        <input class="input" id="joinCode" aria-label="邀请码" placeholder="6 位邀请码" maxlength="6" autocapitalize="characters" value="${escapeAttr(state.joinCode)}" />
        <button type="button" class="btn btn--ghost btn--sm" id="joinHousehold">核对邀请</button>
      </div>
    </div>

    <div class="panel">
      <div class="panel__title">退出家庭</div>
      <p class="panel__desc">${
        state.members.length > 1
          ? '退出后不能再查看这本账。你记下的共享记录和作者信息仍会保留，其他账本不受影响。'
          : '目前只有你一人，原账本会保留。你可以新建账本或切换到其他账本。'
      }</p>
      ${state.members.length > 1 ? '<button type="button" class="btn btn--danger btn--sm" data-leave-household>退出家庭</button>' : ''}
    </div>

    <div class="panel">
      <div class="panel__title">账号</div>
      <p class="panel__desc">退出后需要重新输入用户名和密码，账目不会丢。</p>
      <button type="button" class="btn btn--ghost btn--sm" id="logoutBtn">退出登录</button>
    </div>

    <div class="panel">
      <div class="panel__title">回收站 <span class="muted">${state.bin.length ? `${state.bin.length} 条` : ''}</span></div>
      <p class="panel__desc">点记录可查看变更历史。${isOwner ? '代家人恢复时需说明原因。' : '你可以恢复自己记的账。'}</p>
      ${state.binError ? `<p class="hint">${escapeAttr(state.binError)}</p>` : ''}
      ${
        state.binLoading
          ? '<p class="hint">正在读回收站…</p>'
          : state.bin.length
            ? `<div class="binlist">${state.bin
                .map(
                  (e) => `<div class="binrow">
                    <span class="row__icon">${catIcon(e.category_name)}</span>
                    <button type="button" class="binrow__main" data-history="${e.id}" title="查看历史">
                      <span class="row__title">${escapeAttr(e.note || e.category_name)}</span>
                      <span class="row__sub">${escapeAttr(e.occurred_on)} · ${escapeAttr(e.author_name || '')}</span>
                    </button>
                    <span class="row__amount">${e.source_id || e.direction === 'income' ? '+' : '−'}${fmtMoney(Math.abs(e.amount_cents), { symbol: false })}</span>
                    ${canChange(e) ? `<button type="button" class="btn btn--ghost btn--sm" data-restore="${e.id}">恢复</button>` : ''}
                  </div>`,
                )
                .join('')}</div>`
            : state.binError ? '' : '<p class="hint">回收站是空的。</p>'
      }
    </div>
  `;
}

/* ================================================================== 交互 */

async function downloadRows() {
  const epoch = sessionEpoch;
  const filters = { ...state.filters };
  const range = rangeBounds(state.range);
  const labels = [
    state.me.householdName,
    $('#filterMember')?.selectedOptions[0]?.textContent,
    $('#filterDirection')?.selectedOptions[0]?.textContent,
    $('#filterCategory')?.selectedOptions[0]?.textContent, $('#amountFilter')?.textContent,
    filters.keyword.trim() && '搜索「' + filters.keyword.trim() + '」',
  ].filter(Boolean).join(' · ');
  const path = '/api/entries?' + queryFor() + '&all=1';
  showModal(`<div class="modal__card" role="dialog" aria-modal="true" aria-label="核对导出">
    <div class="modal__title">核对导出</div>
    <div class="modal__note">
      <p>${range.from} 至 ${range.to}</p>
      <p>${escapeAttr(labels)}</p>
      <p>仅导出发起时已确认的记录，不含本机待同步记录。</p>
      <p id="exportSummary" role="status">正在核对完整明细…</p>
    </div>
    <div class="modal__actions">
      <button type="button" class="btn btn--ghost" data-close>取消</button>
      <button type="button" class="btn btn--primary" id="exportConfirm" disabled>保存 CSV</button>
    </div>
  </div>`);
  const confirm = $('#exportConfirm'), summary = $('#exportSummary');
  try {
    const data = await api('GET', path, undefined, { networkOnly: true });
    if (epoch !== sessionEpoch || !confirm.isConnected) return;
    if (isIncomplete(data)) throw new Error('未取得完整明细，已暂停导出。请缩短日期范围再试。');
    const snapshot = filteredEntries(data.entries, filters);
    summary.textContent = '已确认 ' + snapshot.length + ' 笔 · 支出 ' + fmtMoney(sumOf(snapshot, 'expense')) +
      ' · 收入 ' + fmtMoney(sumOf(snapshot, 'income'));
    if(snapshot.some(e=>e.source_id))summary.textContent+=' · 含退款 '+fmtMoney(-snapshot.filter(e=>e.source_id).reduce((s,e)=>s+e.amount_cents,0))+'，支出按净额，附原单编号';
    confirm.disabled = !snapshot.length;
    confirm.onclick = () => {
      if (epoch !== sessionEpoch) return;
      saveCsv(snapshot, range);
      closeModal();
    };
  } catch (err) {
    summary.textContent = looksOffline(err) ? '需要联网核对已确认记录，请联网后再导出。' : err.message;
  }
}

function saveCsv(entries, range) {
  const linked=entries.some(e=>e.source_id);
  const rows=entries.map(e=>[e.occurred_on,e.source_id?'退款':e.direction==='income'?'收入':'支出',(Math.abs(e.amount_cents)/100).toFixed(2),e.category_name,e.author_name,e.note,...(linked?[e.id,e.source_id||'']:[])]);
  const quote=value=>{
    let t=String(value??'');
    if(/^\s*[=+@-]/.test(t))t="'"+t;
    return '"'+t.replaceAll('"','""')+'"';
  };
  const csv=[['日期','收支','金额（元）','分类','成员','备注',...(linked?['记录编号','原单编号']:[])],...rows].map(r=>r.map(quote).join(',')).join('\r\n');
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
  a.download='家庭明细_'+range.from+'_'+range.to+'.csv';a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
document.getElementById('view').addEventListener('click',event=>{
  if(state.view==='stats'&&event.target.closest('[data-author],[data-jump],[data-trend-day],[data-spending]')){
    state.origin={range:{...state.range},scope:state.scope,filters:{...state.filters},y:window.scrollY};
  }
},true);
function bindView() {
  if($('#supplementRange'))$('#supplementRange').onclick=()=>{
    const range=rangeBounds(state.range);
    const max=range.to>todayStr()?todayStr():range.to;
    openModal('<div class="modal__title">选择补记日期</div><input type="date" class="input" min="'+range.from+'" max="'+max+'" id="supplementDate"><button class="btn btn--primary" id="applyDate">使用这天</button><button class="btn btn--ghost" data-close>取消</button>');
    $('#applyDate').onclick=()=>{
      const input=$('#supplementDate');
      if(!input.value||!input.reportValidity())return;
      state.draft.date=input.value;stashDraft();closeModal();render();
    }
  };
  if($('#stayDay'))$('#stayDay').onchange=e=>state.repeatDay=e.target.checked;
  if($('#startPrivate'))$('#startPrivate').onclick=()=>setView('add');
  if($('#startJoin'))$('#startJoin').onclick=()=>{setView('me');$('#joinCode')?.focus()};
  if($('#startNew'))$('#startNew').onclick=createBook;
  if($('#returnToStats'))$('#returnToStats').onclick=()=>{
    const origin=state.origin;
    state.origin=null;state.filters=origin.filters;state.scope=origin.scope;setRange(origin.range);setView('stats');
    window.scrollTo(0,origin.y);
  };
  if($('#archiveBooks'))$('#archiveBooks').onclick=()=>{
    const ids=archivedBooks();
    const books=state.households.filter(h=>ids.includes(h.id)||(h.id!==state.me.householdId&&h.memberCount===1&&h.role==='owner'&&!readOutbox('ledger:pending:'+state.me.id+':'+h.id).length));
    openModal('<h2 class="modal__title">本机归档</h2><p class="hint">仅在此浏览器收起其他个人账本，不改变账本权限或删除记录。</p>'+books.map((h,i)=>'<button class="btn btn--ghost btn--block" data-hidebook="'+i+'">'+(ids.includes(h.id)?'恢复':'收起')+' · '+escapeAttr(h.name)+'</button>').join('')+'<button class="btn btn--primary" data-close>关闭</button>');
    document.querySelectorAll('[data-hidebook]').forEach(btn=>btn.onclick=()=>{
      const id=books[btn.dataset.hidebook].id;
      try{localStorage.setItem('ledger:hidden:'+state.me.id,JSON.stringify(ids.includes(id)?ids.filter(k=>k!==id):[...ids,id]));closeModal();render()}catch{toast('无法保存偏好')}
    });
  };
  document.querySelectorAll('[data-author]').forEach(btn=>{
    btn.onclick=()=>{state.scope=btn.dataset.author;state.filters={direction:state.incomeTrend?'income':'expense',category:'all',keyword:'',confirmed:true};setRange(state.range);setView('list')};
    btn.onkeydown=e=>{if(e.key==='Enter'||e.key===' ')btn.click()};
  });
  if($('#receipts'))$('#receipts').onclick=()=>{
    openModal('<h2 class="modal__title">本次会话的提交回执</h2>'+state.recentReceipts.map((r,i)=>'<button class="btn btn--ghost btn--block" data-receipt="'+i+'">'+escapeAttr(r.occurred_on+' · '+r.category_name)+' '+fmtMoney(r.amount_cents)+'</button>').join(''));
    document.querySelectorAll('[data-receipt]').forEach(b=>b.onclick=()=>{
      const r=state.recentReceipts[b.dataset.receipt];
      openEntry(r.id,r);
    });
  };
  document.querySelectorAll('[data-template]').forEach(b=>b.onclick=()=>repeatEntry(templates()[b.dataset.template]));
  if($('#moreRows'))$('#moreRows').onclick=()=>{state.visibleRows=(state.visibleRows||50)+50;render()};
  if($('#reviewMonth'))$('#reviewMonth').onclick=reviewMonth;
  if($('#trendSwitch'))$('#trendSwitch').onclick=()=>{state.incomeTrend=!state.incomeTrend;render()};
  document.querySelectorAll('[data-tools]').forEach(btn=>btn.onclick=()=>openManage(btn.dataset.tools));
  document.querySelector('[data-supplement]')?.addEventListener('click',()=>{
    if(draftWarning())return toast('请先完成当前输入');
    setView('add');state.draft.date=state.range.day;render();
  });
  $$('[data-trend-day]').forEach(btn => btn.addEventListener('click', () => {
    state.filters = { keyword:'', direction:state.incomeTrend?'income':'expense', category:'all',confirmed:true };
    state.scrollMap.set('list',0);
    const key = btn.dataset.trendDay;
    const bounds = rangeBounds(state.range);
    if (key.length === 10) setRange({ kind:'day', day:key });
    else {
      const period = key.length === 7 ? rangeBounds({kind:'month',month:key}) :
        { from:key + '-01-01', to:key + '-12-31' };
      const from = period.from < bounds.from ? bounds.from : period.from;
      const to = period.to > bounds.to ? bounds.to : period.to;
      if (key.length === 7 && from === period.from && to === period.to) setRange({kind:'month',month:key});
      else setRange({kind:'range',from,to,label:key.length === 4 ? key + ' 年' : fmtMonthCN(key)});
    }
    setView('list');
  }));
  const themes = $$('[data-appearance-choice]');
  themes.forEach(btn => btn.addEventListener('click', () => {
    setAppearance(btn.dataset.appearanceChoice);
    themes.forEach(b => b.setAttribute('aria-pressed',String(b === btn)));
  }));
  document.getElementById('downloadRows')?.addEventListener('click',downloadRows);
  const view = $('#view');

  /* 记一笔 */
  $$('.key', view).forEach((btn) => {
    btn.addEventListener('click', () => pressKey(btn.dataset.key));
    if (btn.dataset.key === 'del') {
      // 长按 600ms 直接清空金额
      let timer = null;
      const start = () => {
        timer = setTimeout(() => {
          timer = null;
          clearDraftAmount();
        }, 600);
      };
      const stop = () => {
        if (timer) {
          clearTimeout(timer);
          timer = null;
        }
      };
      btn.addEventListener('pointerdown', start);
      ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => btn.addEventListener(ev, stop));
    }
  });

  const clearBtn = $('#clearAmount', view);
  if (clearBtn) clearBtn.addEventListener('click', () => clearDraftAmount());
  $$('[data-dir]', view).forEach((btn) => {
    btn.addEventListener('click', () => {
      if(state.draft.direction===btn.dataset.dir)return;
      state.draft.direction = btn.dataset.dir;
      const first = lastCategory(state.draft.direction);
      state.draft.categoryId = first ? first.id : null;
      render();
    });
  });
  $$('[data-cat]', view).forEach((btn) => {
    btn.addEventListener('click', () => {
      state.draft.categoryId = btn.dataset.cat;
      render();
    });
  });
  const noteInput = $('#draftNote', view);
  if (noteInput) {
    noteInput.addEventListener('input', () => {
      state.draft.note = noteInput.value;stashDraft();
    });
  }
  const dateInput = $('#draftDate', view);
  if (dateInput) {
    dateInput.addEventListener('change', () => {
      state.draft.date = dateInput.value;stashDraft();
      render();
    });
  }
  $$('[data-date-offset]', view).forEach((btn) => {
    btn.addEventListener('click', () => {
      const d = new Date();
      d.setDate(d.getDate() + Number(btn.dataset.dateOffset));
      state.draft.date = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
      render();
    });
  });
  const saveBtn = $('#saveEntry', view);
  if (saveBtn) saveBtn.addEventListener('click', saveDraft);

  const editProfile = $('[data-edit-profile]', view);
  if (editProfile) editProfile.addEventListener('click', openProfileEditor);

  const leaveBtn = $('[data-leave-household]', view);
  if (leaveBtn) leaveBtn.addEventListener('click', openLeaveDialog);

  $$('[data-restore]', view).forEach((btn) => {
    btn.addEventListener('click', () => openChange(state.bin.find(e => String(e.id) === btn.dataset.restore), 'restore'));
  });
  $$('[data-history]', view).forEach((btn) => {
    btn.addEventListener('click', () => openHistory(btn.dataset.history));
  });

  /* 明细 */
  const search = $('#searchInput', view);
  if (search) {
    search.addEventListener('input', () => {
      state.filters.keyword = search.value;
      repaintList();
    });
  }
  const fMember = $('#filterMember', view);
  if (fMember) {
    fMember.addEventListener('change', () => {
      state.scope = fMember.value;
      paintScope();
      loadEntries();
      loadStats();
    });
  }
  const af=$('#amountFilter',view);
  if(af)af.onclick=()=>{
    openModal('<div class="modal__title">金额范围（元）</div><input class="input" id="minAmt" inputmode="decimal" placeholder="最低金额"><input class="input" id="maxAmt" inputmode="decimal" placeholder="最高金额"><button id="applyAmt" class="btn btn--primary">应用</button>');
    $('#applyAmt').onclick=()=>{
      const values=[$('#minAmt').value.trim(),$('#maxAmt').value.trim()];
      if(values.some(v=>v&&!/^\d+(\.\d{1,2})?$/.test(v)))return toast('请填写有效金额');
      const [min,max]=values.map(v=>v?Math.round(Number(v)*100):null);
      if(max!=null&&min>max)return toast('最低金额不能大于最高金额');
      Object.assign(state.filters,{min,max});closeModal();render();
    };
  };
  const fDir = $('#filterDirection', view);
  if (fDir) {
    fDir.addEventListener('change', () => {
      state.filters.direction = fDir.value;
      repaintList();
    });
  }
  const fCat = $('#filterCategory', view);
  if (fCat) {
    fCat.addEventListener('change', () => {
      state.filters.category = fCat.value;
      repaintList();
    });
  }
  const clear = $('#clearFilters', view);
  if (clear) {
    clear.addEventListener('click', () => {
      state.filters = { keyword: '', direction: 'all', category: 'all' };
      render();
    });
  }
  $$('[data-entry]', view).forEach((btn) => {
    btn.addEventListener('click', () => openEntry(btn.dataset.entry));
  });
  $$('[data-jump]', view).forEach((btn) => {
    btn.addEventListener('click', () => {
      const jump = btn.dataset.jump;
      if(state.view==='list'&&jump==='stats'&&filterActive()){
        const rows=filteredEntries(),out=sumOf(rows,'expense'),inc=sumOf(rows,'income');
        openModal('<h2 class="modal__title">筛选后结余</h2><p class="modal__note">收入 '+fmtMoney(inc)+' − 净支出 '+fmtMoney(out)+' = '+fmtMoney(inc-out)+'</p><button class="btn btn--primary" data-close>返回当前明细</button>');
        return;
      }
      if (state.view !== 'list') state.filters = { keyword:'', direction:'all', category:'all' };
      if(state.view==='stats')state.filters.confirmed=true;
      if (jump === 'stats') setView('stats');
      else if (jump === 'expense' || jump === 'income') {
        state.filters.direction = jump;
        setView('list');
      } else setView('list');
    });
  });
  $$('[data-goto]', view).forEach((btn) => {
    btn.addEventListener('click', () => setView(btn.dataset.goto));
  });
  $$('[data-back="month"]', view).forEach((btn) => {
    btn.addEventListener('click', () => setRange({ kind: 'month', month: (state.range.day || state.range.from || todayYmd()).slice(0, 7) }));
  });

  /* 我的 */
  $$('[data-scope]', view).forEach((btn) => {
    btn.addEventListener('click', () => {
      state.scope = btn.dataset.scope;
      paintScope();
      loadEntries();
      loadStats();
      render();
    });
  });
  const gen = $('#genInvite', view);
  if (gen) gen.addEventListener('click', generateInvite);
  $('#revokeInvite', view)?.addEventListener('click', revokeInvite);
  $('#newHousehold', view)?.addEventListener('click', createBook);
  $('#refreshHouseholds', view)?.addEventListener('click', refreshBooks);
  $$('[data-switch-book]', view).forEach(btn => {
    btn.addEventListener('click', () => switchBook(btn.dataset.switchBook));
  });
  const codeEl = $('#inviteCode', view);
  if (codeEl && state.invite) {
    codeEl.addEventListener('click', () => copyInvite());
  }
  const join = $('#joinHousehold', view);
  $('#joinCode', view)?.addEventListener('input', ev => { state.joinCode = ev.target.value; });
  if (join) join.addEventListener('click', joinHousehold);
  const logout = $('#logoutBtn', view);
  if (logout) logout.addEventListener('click', doLogout);
}

/* 只重画列表区域，保住搜索框焦点 */
function repaintList() {
  const view = $('#view');
  const active = document.activeElement;
  const isSearch = active && active.id === 'searchInput';
  const caret = isSearch ? active.selectionStart : null;
  render();
  if (isSearch) {
    const s = $('#searchInput');
    s.focus();
    if (caret != null) s.setSelectionRange(caret, caret);
  }
}

/* ------------------------------------------------------------ 金额输入 */

/** 由 yuan/dec 派生「分」。dec === null 表示还没按小数点。 */
function draftCents(d = state.draft) {
  const yuan = d.yuan === '' ? '0' : d.yuan;
  const dec = d.dec === null ? '' : d.dec;
  const fen = (dec + '00').slice(0, 2);
  return Number(yuan) * 100 + Number(fen);
}

/** 输入框里显示的字符串：整数带千分位，小数点按用户按下的样子保留 */
function draftText(d = state.draft) {
  const yuan = d.yuan === '' ? '0' : d.yuan;
  const grouped = yuan.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  if (d.dec === null) return grouped;
  return `${grouped}.${d.dec}`;
}

/** 金额字号按长度降级，避免 6 位数撑破卡片 */
function amountFit() {
  const len = draftText().length;
  return len > 10 ? 'sm' : len > 7 ? 'md' : 'lg';
}

function paintAmount() {
  const d = state.draft;
  const val = $('.amount__value');
  if (!val) return;
  val.textContent = draftText(d);
  val.classList.toggle('is-zero', draftCents(d) === 0);
  val.dataset.fit = amountFit();

  const clear = $('#clearAmount');
  if (clear) clear.hidden = !(d.yuan || d.dec !== null);

  const dot = $('.key[data-key="."]');
  if (dot) dot.disabled = d.dec !== null;
}

function clearDraftAmount() {
  delete state.draft.invalid;
  state.draft.yuan = '';
  state.draft.dec = null;
  paintAmount();
  syncSaveState();
}

/** 保存按钮与提示行（不置灰，只标 blocked，点了会说原因） */
function syncSaveState() {
  stashDraft();
  const d = state.draft;
  const cents = draftCents();
  const note = $('#saveNote');
  if (note) {
    note.textContent = !cents
      ? '输入金额后即可保存'
      : !d.categoryId
        ? '选一个分类才能保存'
        : saveHint();
    note.classList.remove('is-error');
  }
  const btn = $('#saveEntry');
  if (btn) btn.classList.toggle('is-blocked', !(cents > 0 && d.categoryId));
}

/* ------------------------------------------------------------ 数字键盘 */

function pressKey(key) {
  const d = state.draft;

  if(key==='del')delete d.invalid;
  if (key === 'del') {
    if (d.dec !== null) {
      if (d.dec.length) d.dec = d.dec.slice(0, -1);
      else d.dec = null; // 再退一次就取消小数点
    } else {
      d.yuan = d.yuan.slice(0, -1);
    }
  } else if (key === '.') {
    if (d.dec !== null) return;
    if (d.yuan === '') d.yuan = '0';
    d.dec = '';
  } else {
    // 数字键
    if (d.dec !== null) {
      if (d.dec.length >= 2) {d.invalid=true;return markSaveError('最多两位小数，请退格修正');}
      d.dec += key;
    } else {
      if (d.yuan.length >= 7) {d.invalid=true;return markSaveError('最多 100 万元，请退格修正');}
      if (d.yuan === '0') d.yuan = key;
      else d.yuan += key;
    }
  }

  paintAmount();
  syncSaveState();
}

/* -------------------------------------------------------------- 保存一笔 */

function removePending(key, uuid) {
  try{
    const old=localStorage.getItem(key);
    if(old){
      const rest=JSON.parse(old).filter(p=>p.clientUuid!==uuid);
      if(rest.length)localStorage.setItem(key,JSON.stringify(rest));else localStorage.removeItem(key);
    }
    localStorage.removeItem(key+':'+uuid);return true;
  }catch{return false}
}

function invalidateEntries() {
  invalidateCache(['/api/entries', '/api/stats', '/api/entries/deleted', '/api/households']);
  monthAggCache.clear();
}

async function postEntry(payload) {
  const data = await api('POST', '/api/entries', payload);
  if (!data.entry?.id) throw Object.assign(new Error('未收到完整回执'), { code: 'timeout' });
  return data.entry;
}

async function saveDraft({ retryOriginal = false } = {}) {
  if (!state.me || state.saving || changingBook) return;
  const d = state.draft;
  if(sharedDevice()&&!navigator.onLine)return markSaveError('共用设备需要联网记账');
  const cents = draftCents();
  if(!state.retrySave && (d.invalid || cents>100000000))return markSaveError('请退格修正，最多 100 万元、两位小数');
  if(!state.retrySave && d.note.length>120)return markSaveError('备注超过 120 字，请缩短');
  if(!state.retrySave && (!d.date||d.date>todayStr()))return markSaveError('请选择今天或之前的日期');
  if (!state.retrySave && !cents) return markSaveError('金额要大于 0，先按数字键输入');
  if (!state.retrySave && !d.categoryId) return markSaveError('选一个分类再保存');
  const key = boxKey(), epoch = sessionEpoch;
  const draft = state.retrySave?.draft || JSON.stringify(d);
  // 首次发送前持久化编号。用户主动再记一笔时，即使内容相同也会生成新编号。
  const payload = state.retrySave?.payload || {
    amountCents: cents, direction: d.direction, categoryId: String(d.categoryId),
    note: d.note.trim(), occurredOn: d.date, clientUuid: crypto.randomUUID(),
  };
  if (!retryOriginal && state.retrySave && draft !== JSON.stringify(d)) {
    return markSaveError('上次保存未收到回执，请先点上方的重试按钮。');
  }
  if(!state.retrySave&&state.lastSave&&Date.now()-state.lastSave.at<120000&&
     state.lastSave.signature===JSON.stringify({...payload,clientUuid:null})&&
     !confirm('两分钟内已记录相同内容，确实是另一笔吗？'))return;
  state.saving = true;
  const btn = $('#saveEntry');
  if (btn) {
    btn.classList.add('is-loading');
    btn.disabled = true;
  }

  const queued = !sharedDevice()&&enqueueEntry(key, payload);
  if(queued)try{sessionStorage.removeItem('ledger:draft:'+bookId())}catch{}
  let entry;
  try {
    entry = await postEntry(payload);
    if (epoch !== sessionEpoch) return;
    if (queued) removePending(key, payload.clientUuid);
    invalidateEntries();
  } catch (err) {
    if (epoch !== sessionEpoch) return;
    state.saving = false;
    if (!looksOffline(err) && !(err.status >= 500 || err.status === 408 || err.status === 429)) {
      if (queued) removePending(key, payload.clientUuid);
      state.retrySave = null;
      render();
      toast(err.message || '保存失败，请重试');
      return;
    }
    if (!queued) {
      state.retrySave = { payload, draft };
      render();
      markSaveError('设备存储不可用，未收到回执。请保留输入并联网重试。');
      return;
    }
  }
  state.lastSave={signature:JSON.stringify({...payload,clientUuid:null}),at:Date.now()};
  state.retrySave = null;
  state.saving = false;
  if (draft === JSON.stringify(state.draft)) {
    Object.assign(state.draft, { yuan: '', dec: null, note: '',date:state.repeatDay?payload.occurredOn:todayStr() });
    stashDraft();afterOrchardSave(payload);
  }
  if (!entry) {
    if (state.loadedRange !== String(queryFor())) {
      loadEntries();
      loadStats();
    } else {
      mergeEntries();
      monthAggCache.clear();
      render();
    }
    toast('已存在本机，待同步。可点重试，联网后也会自动上传。');
    return;
  }

  state.recentReceipts=[entry,...(state.recentReceipts||[])].slice(0,5);
  try{localStorage.setItem('ledger:last:'+bookId()+':'+entry.direction,entry.category_id)}catch{}
  state.highlightId = entry.id;
  setTimeout(() => {
    if (state.highlightId === entry.id) state.highlightId = null;
  }, 1600);
  loadEntries();
  loadStats();
  const label = (payload.direction === 'income' ? '+' : '−') + fmtMoney(payload.amountCents);
  toast('已记 ' + label + ' · '+ payload.occurredOn.slice(5), {
    more:{label:'查看这笔',run:()=>{if(epoch===sessionEpoch)openEntry(entry.id,entry)}},
    label: '撤销',
    run: async () => {
      if (epoch !== sessionEpoch) return;
      try {
        await api('DELETE', '/api/entries/' + entry.id, { version: entry.version });
        invalidateEntries();
        loadEntries();
        loadStats();
        loadBin();
        toast('已撤销');
      } catch (err) {
        if (epoch === sessionEpoch) toast(err.status === 409 ? '这笔记录已更新，请在明细中核对。' : '撤销失败，请在明细中重试。');
      }
    },
  });
}

/* -------------------------------------------------------- 保存的错误提示 */

function markSaveError(msg) {
  const note = $('#saveNote');
  if (note) {
    note.textContent = msg;
    note.classList.add('is-error');
  }
  const amount = document.querySelector('.amount');
  amount?.classList.remove('is-shake');
  if (amount) {
    void amount.offsetWidth;
    amount.classList.add('is-shake');
  }
}

/** 取回收站列表 */
let binSeq = 0;
async function loadBin() {
  const seq = ++binSeq;
  state.binLoading = true;
  state.binError = '';
  if (state.view === 'me') render();
  try {
    const data = await api('GET', '/api/entries/deleted');
    if (seq !== binSeq) return;
    state.bin = data.entries || [];
    if (data.offline) state.binError = '离线查看上次读取的回收站';
  } catch {
    if (seq === binSeq) state.binError = '暂时无法读取回收站，请联网后重试。';
  } finally {
    if (seq === binSeq) {
      state.binLoading = false;
      if (state.view === 'me') render();
    }
  }
}

/* ------------------------------------------------------------ 离线补传 */

let flushing = false;
async function flushOutbox(locked=false) {
  if(!locked&&navigator.locks&&boxKey()){
    const key=boxKey();
    return navigator.locks.request(key,{ifAvailable:true},lock=>lock&&key===boxKey()?flushOutbox(true):undefined);
  }
  const key = boxKey(), epoch = sessionEpoch;
  if (!key || flushing || state.saving || changingBook || !readOutbox(key).length) return;
  flushing = true;
  syncNotice();
  let done = 0;
  let problem = '';
  try {
    for (const item of readOutbox(key)) {
      if(item.rejected)continue;
      if (epoch !== sessionEpoch || key !== boxKey()) return;
      try {
        await postEntry(item);
        if (epoch !== sessionEpoch || !removePending(key, item.clientUuid)) break;
        done++;
      } catch (err) {
        if(err.status===400 && epoch===sessionEpoch){
          enqueueEntry(key,{...item,rejected:err.message});mergeEntries();render();
        }
        problem = looksOffline(err) ? '网络不通' : err.message;
        if (looksOffline(err) || err.status === 401 || err.status >= 500) break;
      }
    }
  } finally {
    if (epoch === sessionEpoch) {
      flushing = false;
      syncNotice();
    }
  }
  if (epoch !== sessionEpoch) return;
  if (done) {
    invalidateEntries();
    loadEntries();
    loadStats();
  }
  if (readOutbox(key).length) toast((problem ? problem + '。' : '') + '同步未完成，账目仍保存在本机。');
  else toast('已同步 ' + done + ' 笔');
}

window.addEventListener('online', () => {
  if (activeBook() === LOCKED) return void finishLogout();
  if (!state.me) return;
  if (readOutbox().length) flushOutbox();
  else { loadEntries(); loadStats(); }
});
window.addEventListener('offline', () => {
  if (state.me) { state.offline = true; syncNotice(); }
});
window.addEventListener('beforeunload', event => {
  if (!state.retrySave) return;
  event.preventDefault();
  event.returnValue = true;
});

/* -------------------------------------------------------------- 条目弹层 */

const ownEntry = e => !!state.me && String(e.created_by) === String(state.me.id);
const canChange = e => !!e && !e.pending && (ownEntry(e) || state.me?.role === 'owner');

async function showRefund(id){
  const path='/api/refunds/'+id,epoch=sessionEpoch;
  try{
    const {parent,rows}=await api('GET',path,undefined,{networkOnly:true});
    if(epoch!==sessionEpoch)return;
    const can=canChange(parent);
    const left=parent.amount_cents-rows.reduce((sum,r)=>sum+(r.status==='cancelled'?0:r.cents),0);
    openModal('<h2 class="modal__title">原单与退款</h2><p class="modal__note">'+escapeAttr(parent.occurred_on+' · '+parent.category_name+' · '+parent.note)+' · '+fmtMoney(parent.amount_cents)+'</p>'+
      '<div class="v15-manage">'+rows.map((r,i)=>'<div class="v15-row">'+escapeAttr(r.day)+' · '+fmtMoney(r.cents)+' · '+({pending:'待到账',paid:'已到账',cancelled:'已撤销'}[r.status])+
      (can&&r.status!=='cancelled'?'<div>'+(r.status==='pending'?'<button class="btn btn--ghost btn--sm" data-pay="'+i+'">确认到账</button>':'')+'<button class="btn btn--ghost btn--sm" data-void="'+i+'">撤销</button></div>':'')+'</div>').join('')+
      '<p>可再申请 '+fmtMoney(left)+'</p>'+
      (can?'<label for="refundDate">申请或实际到账日</label><input class="input" id="refundDate" type="date" value="'+todayStr()+'"><input class="input" id="refundReason" maxlength="120" placeholder="代办或撤销时请填写原因">'+
      (left?'<input class="input" id="refundAmount" inputmode="decimal" placeholder="退款金额（元）"><div class="v15-row"><button class="btn btn--ghost" data-newrefund="pending">登记待到账</button><button class="btn btn--primary" data-newrefund="paid">已到账</button></div>':''):'')+
      '</div><p id="refundHint" role="alert">到账后冲减到账月支出。更正请先撤销，再重新登记。</p><button class="btn btn--ghost" data-close>关闭</button>');
    let busy=false;
    const key=crypto.randomUUID();
    async function send(status,row){
      if(busy||epoch!==sessionEpoch)return;
      const hint=$('#refundHint'),v=$('#refundAmount')?.value.trim();
      if(!row&&!/^\d+(\.\d{1,2})?$/.test(v))return hint.textContent='请核对金额';
      let cents=row?.cents??Math.round(Number(v)*100);
      if(row&&status==='paid'){
        const part=prompt('本次到账金额，剩余部分继续等待',(row.cents/100).toFixed(2));
        if(part===null)return;
        if(!/^\d+(\.\d{1,2})?$/.test(part)||Math.round(Number(part)*100)>row.cents)return hint.textContent='本次到账不能超过待退金额';
        cents=Math.round(Number(part)*100);
      }
      const day=status==='cancelled'?row.day:$('#refundDate').value;
      if(day<(row?.day||parent.occurred_on)||day>todayStr())return hint.textContent='日期请选在原记录与今天之间';
      if(!cents||(!row&&cents>left))return hint.textContent='金额超过可退额度或为零';
      const reason=$('#refundReason').value.trim()||(ownEntry(parent)&&status==='paid'?'确认到账':'');
      if(!reason&&(status==='cancelled'||!ownEntry(parent)))return hint.textContent='请填写原因';
      if(!confirm(({paid:'确认到账',pending:'登记待到账',cancelled:'撤销退款'})[status]+' '+fmtMoney(cents)+'？'))return;
      busy=true;
      try{
        await api('POST',path,{id:row?.id||key,version:row?.version,status,cents,day,reason});
        if(epoch!==sessionEpoch)return;
        invalidateEntries();loadEntries();loadStats();await showRefund(id);
      }catch(e){hint.textContent=e.message+' · 请重新打开原单核对';busy=false}
    }
    document.querySelectorAll('[data-newrefund]').forEach(b=>b.onclick=()=>send(b.dataset.newrefund));
    document.querySelectorAll('[data-pay]').forEach(b=>b.onclick=()=>send('paid',rows[b.dataset.pay]));
    document.querySelectorAll('[data-void]').forEach(b=>b.onclick=()=>send('cancelled',rows[b.dataset.void]));
  }catch(e){toast(e.message)}
}
async function reviewMonth(){
  const m=state.range.month;
  if(state.scope!=='all'||state.range.kind!=='month')return toast('请选择全家和完整月份');
  const path='/api/reconcile?month='+m;
  try{
    const data=await api('GET',path,undefined,{networkOnly:true});
    const mine=data.checks.find(c=>c.user_id===state.me.id);
    const net=data.gross-data.paid;
    const blocked=readOutbox().some(p=>p.occurredOn.startsWith(m))||state.retrySave||state.saving;
    const line=(name,value)=>'<div class="v15-row">'+name+'<b>'+fmtMoney(value,{sign:true})+'</b></div>';
    openModal('<h2 class="modal__title">'+m+' · 家庭对账</h2><div class="v15-manage">'+
      line('原始支出',data.gross)+line('到账退款',data.paid)+line(net<0?'净退回':'净支出',Math.abs(net))+line('收入',data.income)+line('结余',data.income-net)+
      (data.budget==null?'未设置预算':line('预算剩余',data.budget-net))+
      data.pending.map((r,i)=>'<button class="btn btn--ghost" data-wait="'+i+'">待到账 '+fmtMoney(r.cents)+' · 查看原单</button>').join('')+
      '<p class="hint">'+(mine?.revision===data.revision?'当前版本已核对':mine?'核对后有变化 · 净支出差额 '+fmtMoney(net-mine.expense,{sign:true}):'尚未核对')+
      ' · '+data.checks.filter(c=>c.revision===data.revision).length+' 人已核对</p></div><p class="hint">'+(blocked?'请先处理本机待同步记录':'仅含服务器确认的记录，其他设备可能仍有未上传内容。')+'</p>'+
      '<button class="btn btn--primary" id="checkMonth" '+(blocked||mine?.revision===data.revision?'disabled':'')+'>我已核对</button><button class="btn btn--ghost" data-close>关闭</button>');
    document.querySelectorAll('[data-wait]').forEach(b=>b.onclick=()=>showRefund(data.pending[b.dataset.wait].entry_id));
    $('#checkMonth').onclick=async()=>{
      if(readOutbox().some(p=>p.occurredOn.startsWith(m)))return toast('请先同步');
      try{await api('POST',path,{revision:data.revision});closeModal();toast('本月已核对')}catch(e){toast(e.message)}
    };
  }catch(e){toast(e.message)}
}

function openEntry(id, receipt) {
  const e = state.entries.find(x => String(x.id) === String(id)) || receipt;
  if (!e) return;
  if(e.source_id)return showRefund(e.source_id);
  const sign = e.direction === 'income' ? '+' : '−';
  openModal(`
    <div class="modal__title">${escapeAttr(e.note || e.category_name)}</div>
    <div class="modal__amount">${sign}${fmtMoney(e.amount_cents)}</div>
    <div class="modal__meta">${catIcon(e.category_name)}<span>${escapeAttr(e.category_name)} · ${e.occurred_on} · ${escapeAttr(e.author_name || '')}</span></div>
    ${e.pending ? `<p class="modal__note">待同步，已保存在本机。收到确认后可修改或删除。</p>
      <div class="modal__actions"><button type="button" class="btn btn--ghost" data-act="retry">重试同步</button></div>` : `
      ${e.direction==='expense'?'<button class="btn btn--ghost" id="openRefund">原单与退款</button>':''}
      ${canChange(e) ? `<div class="modal__actions">
        <button type="button" class="btn btn--danger" data-act="delete">删除</button>
        <button type="button" class="btn btn--ghost" data-act="edit">改一下</button>
      </div>` : '<p class="modal__note">家庭成员只能修改、删除或恢复自己记的账。</p>'}
      <div class="modal__actions">
        <button type="button" class="btn btn--ghost" data-act="history">查看历史</button>
        <button type="button" class="btn btn--ghost" id="template">本机常用</button><button type="button" class="btn btn--ghost" data-act="repeat">再记一笔</button>
      </div>`}
    <div class="modal__actions">
      <button type="button" class="btn btn--primary" data-act="close" data-close>好</button>
    </div>
  `);
  if($('#template'))$('#template').onclick=()=>{
    const items=templates();
    const exists=items.some(t=>t.id===e.id);
    const next=items.filter(t=>t.id!==e.id);
    if(!exists){
      if(!confirm('在此浏览器保存这笔的分类、备注和金额？最多 3 个，超出将替换最早的模板。'))return;
      const {id,amount_cents,category_id,category_name,note,direction}=e;
      next.unshift({id,amount_cents,category_id,category_name,note,direction});
    }
    if(saveTemplates(next)){toast(exists?'已取消常用':'已添加到本机常用');closeModal();render()}
  };
  if($('#openRefund'))$('#openRefund').onclick=()=>showRefund(e.id);
  $('[data-act="edit"]')?.addEventListener('click', () => openChange(e, 'update'));
  $('[data-act="delete"]')?.addEventListener('click', () => openChange(e, 'delete'));
  $('[data-act="history"]')?.addEventListener('click', () => openHistory(e.id));
  $('[data-act="retry"]')?.addEventListener('click', () => { closeModal(); flushOutbox(); });
  $('[data-act="repeat"]')?.addEventListener('click', () => repeatEntry(e));
}

function repeatEntry(e) {
  if(!e)return toast('模板已变化，请刷新');
  if (state.saving || state.retrySave) return toast('请先完成当前保存操作。');
  const fill = () => {
    delete state.draft.invalid;
    const [yuan, cents] = (e.amount_cents / 100).toFixed(2).split('.');
    const cat = state.categories.find(c => String(c.id) === String(e.category_id) && c.direction === e.direction);
    Object.assign(state.draft, {
      yuan, dec: cents === '00' ? null : cents, direction: e.direction,
      categoryId: cat?.id || null, note: e.note || '', date: todayStr(),
    });
    closeModal();
    setView('add');
    if (!cat) toast('原分类已归档，请重新选择分类。');
  };
  if (!draftWarning()) return fill();
  openModal(`<div class="modal__title">替换尚未保存的输入？</div>
    <div class="modal__note">${draftWarning()}</div>
    <div class="modal__actions">
      <button type="button" class="btn btn--ghost" data-close>取消</button>
      <button type="button" class="btn btn--primary" id="replaceDraft">替换输入</button>
    </div>`);
  $('#replaceDraft').onclick = fill;
}

function describeEntry(e) {
  const amount = (e.direction === 'income' ? '收入 ' : '支出 ') + fmtMoney(e.amount_cents);
  return [e.occurred_on, e.category_name, amount, e.note, e.deleted_at ? '已删除' : ''].filter(Boolean).join(' · ');
}

async function openHistory(id) {
  openModal(`<div class="modal__title">变更历史</div><div id="historyList" role="status">正在读取…</div>
    <div class="modal__actions"><button type="button" class="btn btn--primary" data-close>关闭</button></div>`);
  const list = $('#historyList');
  try {
    const { history } = await api('GET', '/api/entries/' + id + '/history', undefined, { networkOnly: true });
    const verbs = { create: '新增', update: '修改', delete: '删除', restore: '恢复' };
    list.innerHTML = history.map(h => `<div class="modal__note">
      <p><b>${escapeAttr(h.actor_name || '家庭成员')} · ${verbs[h.action] || '操作'}</b></p>
      <p>${new Date(h.created_at * 1000).toLocaleString('zh-CN', { hour12: false })}</p>
      ${h.reason ? `<p>原因　${escapeAttr(h.reason)}</p>` : ''}
      ${h.before ? `<p>原记录　${escapeAttr(describeEntry(h.before))}</p>` : ''}
      ${h.after ? `<p>${h.before ? '变更后　' : ''}${escapeAttr(describeEntry(h.after))}</p>` : ''}
      ${h.detail ? `<p>${escapeAttr(h.detail)}</p>` : ''}
    </div>`).join('') || '<p class="hint">暂无变更历史。</p>';
  } catch (err) {
    list.textContent = looksOffline(err) ? '请联网查看变更历史。' : err.message;
  }
}

function editFields(e) {
  const cats = state.categories.filter(c => c.direction === e.direction);
  if (!cats.some(c => String(c.id) === String(e.category_id))) {
    cats.push({ id: e.category_id, name: (e.category_name || '历史分类') + '（已归档）' });
  }
  return `
    <div class="modal__field"><label class="modal__label" for="editAmount">金额</label>
      <input class="input" id="editAmount" inputmode="decimal" value="${(e.amount_cents / 100).toFixed(2)}" />
    </div>
    <div class="modal__field"><label class="modal__label" for="editNote">备注</label>
      <input class="input" id="editNote" maxlength="120" value="${escapeAttr(e.note || '')}" placeholder="写点什么" />
    </div>
    <div class="modal__field"><label class="modal__label" for="editCategory">分类</label>
      <select class="select" id="editCategory">${cats.map(c =>
        `<option value="${escapeAttr(c.id)}" ${String(c.id) === String(e.category_id) ? 'selected' : ''}>${escapeAttr(c.name)}</option>`).join('')}</select>
    </div>
    <div class="modal__field"><label class="modal__label" for="editDate">日期</label>
      <input class="input" id="editDate" type="date" value="${e.occurred_on}" />
    </div>`;
}

function openChange(e, action) {
  if (!canChange(e)) return;
  const editing = action === 'update', deleting = action === 'delete';
  const verb = editing ? '修改' : deleting ? '删除' : '恢复';
  const epoch = sessionEpoch;
  let version = e.version;
  openModal(`
    <div class="modal__title">${verb}这笔账${editing ? '' : '？'}</div>
    <div class="modal__note" id="entryConflict" role="alert" hidden></div>
    ${editing ? editFields(e) : `<p class="modal__note">${escapeAttr(describeEntry(e))}</p>`}
    ${deleting ? '<p class="hint">删除后可在家庭页的回收站恢复。</p>' : ''}
    ${ownEntry(e) ? '' : `<div class="modal__field">
      <label class="modal__label" for="changeReason">替${escapeAttr(e.author_name || '家人')}${verb}的原因（必填，将写入历史）</label>
      <input class="input" id="changeReason" maxlength="120" required placeholder="例如，票据核对" />
    </div>`}
    <div class="modal__actions">
      <button type="button" class="btn btn--ghost" data-act="cancel" data-close>取消</button>
      <button type="button" class="btn ${deleting ? 'btn--danger' : 'btn--primary'}" data-act="${editing ? 'save' : 'ok'}">${editing ? '保存' : verb}</button>
    </div>
  `);
  if(editing){
    const select=$('#editCategory');
    const input=document.createElement('select');
    input.className='select';input.id='editDirection';input.setAttribute('aria-label','收支方向');
    input.add(new Option('支出','expense'));input.add(new Option('收入','income'));input.value=e.direction;
    select.before(input);
    input.onchange=()=>{
      select.replaceChildren(new Option('请选择分类',''));
      for(const c of state.categories.filter(c=>c.direction===input.value))select.add(new Option(c.name,c.id));
      if(input.value===e.direction)select.value=e.category_id;
    };
  }
  const reason = $('#changeReason'), conflict = $('#entryConflict');
  const btn = $('#modal [data-act="save"], #modal [data-act="ok"]');
  btn.onclick = async () => {
    if (reason && !reason.value.trim()) {
      reason.focus();
      toast('请填写代为' + verb + '的原因。');
      return;
    }
    const body = { version, reason: reason?.value.trim() || '' };
    if (editing) {
      const text = $('#editAmount').value.trim();
      const amount = Math.round(Number(text) * 100);
      if (!/^\d+(?:\.\d{1,2})?$/.test(text) || amount < 1 || amount > 100000000) {
        return toast('请输入大于 0 且不超过 100 万元的金额，最多两位小数。');
      }
      const occurredOn = $('#editDate').value;
      if (!occurredOn) return toast('请选择日期。');
      if(!$('#editCategory').value)return toast('请选择分类');
      if(occurredOn>todayStr()&&occurredOn!==e.occurred_on)return toast('日期不能在未来');
      const direction=$('#editDirection').value;
      if(direction!==e.direction&&!window.confirm('改为'+(direction==='income'?'收入':'支出')+'，结余将'+(direction==='income'?'增加':'减少')+fmtMoney(amount+e.amount_cents)+'，确认修改？'))return;
      Object.assign(body, { direction, amountCents: amount, note: $('#editNote').value.trim(), categoryId: $('#editCategory').value, occurredOn });
    }
    btn.disabled = true;
    try {
      const result = await api(editing ? 'PATCH' : deleting ? 'DELETE' : 'POST',
        '/api/entries/' + e.id + (action === 'restore' ? '/restore' : ''), body);
      if (epoch !== sessionEpoch) return;
      if (btn.isConnected) closeModal();
      invalidateEntries();
      loadEntries();
      loadStats();
      if (!editing) loadBin();
      toast('已' + verb, deleting ? {
        label: '撤销',
        run: () => openChange(result.entry || { ...e, version: result.version }, 'restore'),
      } : null);
    } catch (err) {
      if (epoch !== sessionEpoch) return;
      btn.disabled = false;
      if (err.data?.error === 'version_conflict' && err.data.current) {
        const current = err.data.current;
        const valid = (action === 'restore') === !!current.deleted_at;
        version = current.version;
        conflict.hidden = false;
        conflict.textContent = '这笔账已变更。最新记录为 ' + describeEntry(current) + '。' +
          (valid ? (editing ? '下方保留了你的草稿，请核对后再确认保存。' : '请核对后再确认操作。') : '当前状态不支持此操作，请关闭后核对。');
        conflict.scrollIntoView({ block: 'nearest' });
        btn.textContent = editing ? '确认保存草稿' : '确认' + verb;
        btn.disabled = !valid;
        loadEntries();
        loadStats();
        loadBin();
      } else toast(looksOffline(err) ? '需要联网才能' + verb + '，请重试。' : err.message);
    }
  };
}

/* -------------------------------------------------------------- 家庭管理 */

async function generateInvite() {
  if (state.me?.role !== 'owner') return;
  const btn = $('#genInvite');
  if (btn) {
    btn.classList.add('is-loading');
    btn.disabled = true;
  }
  try {
    const data = await api('POST', '/api/household/invite', {});
    state.invite = { code: data.code, expiresAt: data.expiresAt || Math.floor(Date.now() / 1000) + 600, left: data.ttlSeconds || 600, copied: false };
    render();
    startInviteTimer();
  } catch (err) {
    if (btn) {
      btn.classList.remove('is-loading');
      btn.disabled = false;
    }
    toast(err.message || '生成失败，再试一次');
  }
}

function startInviteTimer() {
  clearInterval(state.inviteTimer);
  state.inviteTimer = setInterval(() => {
    if (!state.invite) return clearInterval(state.inviteTimer);
    state.invite.left = Math.min(state.invite.left - 1, state.invite.expiresAt - Math.floor(Date.now() / 1000));
    if (state.invite.left <= 0) {
      clearInterval(state.inviteTimer);
      state.invite = null;
      if (state.view === 'me') render();
      return;
    }
    const hint = $('#inviteHint');
    if (hint) hint.textContent = `还剩 ${state.invite.left} 秒失效${state.invite.copied ? ' · 已复制' : ' · 点数字可复制'}`;
  }, 1000);
}

async function copyInvite() {
  const invite = state.invite;
  if (!invite) return;
  try {
    await navigator.clipboard.writeText(invite.code);
    if (state.invite !== invite) return;
    state.invite.copied = true;
    const hint = $('#inviteHint');
    if (hint) hint.textContent = `还剩 ${state.invite.left} 秒失效 · 已复制`;
    toast('邀请码已复制');
  } catch {
    if (state.invite === invite) toast(`邀请码：${invite.code}`);
  }
}

let changingBook = false;
function canLeaveBook(switchOnly=false) {
  if (state.saving || flushing || changingBook || state.retrySave) {
    toast('请先完成当前账目的保存或同步。');
    return false;
  }
  if (!switchOnly&&readOutbox().length) {
    toast('本账本还有待同步记录，请联网重试，确认上传后再操作。');
    return false;
  }
  return true;
}

function draftWarning() {
  return draftCents() || state.draft.note.trim() ? '<p>本次操作会清除尚未保存的输入。若要保留，请先返回记账页保存。</p>' : '';
}

async function changeBook(btn, path, payload, message) {
  if (!canLeaveBook(path==='/api/households/switch')) return;
  const epoch = sessionEpoch;
  changingBook = true;
  btn.disabled = true;
  btn.classList.add('is-loading');
  try {
    await api('POST', path, payload);
    if (epoch !== sessionEpoch) return;
    invalidateCache();
    rememberBook('');
    resetBook();
    await boot();
    if (state.me) toast(message + '，当前为「' + state.me.householdName + '」。');
  } catch (err) {
    if (epoch !== sessionEpoch) return;
    changingBook = false;
    btn.disabled = false;
    btn.classList.remove('is-loading');
    toast(looksOffline(err) ? '未收到回执，请联网刷新并核对当前账本。' : err.message);
  }
}

function switchBook(id) {
  const book = state.households.find(h => String(h.id) === id);
  if (!book || !canLeaveBook(true)) return;
  openModal(`<div class="modal__title">切换到「${escapeAttr(book.name)}」？</div>
    <div class="modal__note"><p>原账本和记录会保留，可以随时切回。本设备将切换账本，未同步的账目留在原账本。</p>${draftWarning()}</div>
    <div class="modal__actions">
      <button class="btn btn--ghost" type="button" data-close>取消</button>
      <button class="btn btn--primary" type="button" id="switchConfirm">确认切换</button>
    </div>`);
  $('#switchConfirm').onclick = ev => changeBook(ev.currentTarget, '/api/households/switch', { householdId: id }, '已切换');
}

function createBook() {
  if (!canLeaveBook()) return;
  openModal(`<div class="modal__title">新建空白账本</div>
    <div class="modal__note"><p>创建后会切换到新账本。原账目仍留在原账本里，邀请家人时可以只分享新账本。</p>${draftWarning()}</div>
    <div class="modal__field"><label class="modal__label" for="bookName">账本名称</label>
      <input class="input" id="bookName" maxlength="24" placeholder="例如，两人生活" />
    </div>
    <div class="modal__actions">
      <button type="button" class="btn btn--ghost" data-close>取消</button>
      <button type="button" class="btn btn--primary" id="createConfirm">创建并切换</button>
    </div>`);
  $('#createConfirm').onclick = ev => {
    const name = $('#bookName').value.trim();
    if (!name) { $('#bookName').focus(); return toast('请输入账本名称。'); }
    changeBook(ev.currentTarget, '/api/households', { name }, '创建成功');
  };
}

async function refreshBooks(ev) {
  const btn = ev.currentTarget;
  btn.disabled = true;
  try {
    const [me, books] = await Promise.all([
      api('GET', '/api/me', undefined, { networkOnly: true }),
      api('GET', '/api/households', undefined, { networkOnly: true }),
    ]);
    if (bookId(me.user) !== bookId()) return boot();
    if (me.members.length !== state.members.length || me.user.role !== 'owner') {
      state.invite = null;
      clearInterval(state.inviteTimer);
    }
    state.me = me.user;
    state.members = me.members;
    state.historyAuthors=me.history||[];state.span=me.span;
    state.households = books.households;
    cacheResponse(bookId(), '/api/me', me);
    cacheResponse(bookId(), '/api/households', books);
    paintShell();
    loadBin();
    loadEntries();
    loadStats();
    toast('家庭信息已刷新');
  } catch (err) {
    if (btn.isConnected) toast(looksOffline(err) ? '请联网刷新家庭信息。' : err.message);
  } finally { btn.disabled = false; }
}

async function revokeInvite(ev) {
  const btn = ev.currentTarget;
  btn.disabled = true;
  try {
    await api('POST', '/api/household/revoke', {code:state.invite?.code});
    clearInterval(state.inviteTimer);
    state.invite = null;
    render();
    toast('邀请码已撤销');
  } catch (err) {
    btn.disabled = false;
    if (btn.isConnected) toast(err.message);
  }
}

async function joinHousehold() {
  if (!canLeaveBook()) return;
  const code = ($('#joinCode')?.value || '').trim().toUpperCase();
  if (code.length !== 6) return toast('邀请码是 6 位');
  const btn = $('#joinHousehold');
  const epoch = sessionEpoch;
  btn.disabled = true;
  try {
    const preview = await api('POST', '/api/household/preview', { code });
    if (epoch !== sessionEpoch || state.view !== 'me') return;
    openModal(`
      <div class="modal__title">${preview.already ? '切换到' : '加入'}「${escapeAttr(preview.householdName)}」？</div>
      <div class="modal__note">
        <p>邀请人　${escapeAttr(preview.inviterName)} · 当前 ${preview.memberCount} 人</p>
        <p>加入后可以看到这本账的全部共享历史。你在此记下的账也会向所有成员公开。</p>
        <p>你的私人账本仍会保留，原有账目不会合并。你可在家庭页切换账本。</p>
        ${draftWarning()}
      </div>
      <div class="modal__actions">
        <button type="button" class="btn btn--ghost" data-close>取消</button>
        <button type="button" class="btn btn--primary" id="joinConfirm">${preview.already ? '确认切换' : '确认加入'}</button>
      </div>`);
    $('#joinConfirm').onclick = ev => changeBook(ev.currentTarget, '/api/household/join', { code }, preview.already ? '已切换' : '加入成功');
  } catch (err) {
    if (epoch === sessionEpoch) toast(looksOffline(err) ? '请联网核对邀请。' : err.message);
  } finally { btn.disabled = false; }
}

function doLogout() {
  if (state.saving || changingBook || state.retrySave) return toast('请先完成当前保存操作。');
  const n = readOutbox().length;
  const leave = () => {
    rememberBook(LOCKED);
    invalidateCache();
    showAuth();
    void finishLogout();
  };
  if (!n && !draftWarning()) return leave();
  openModal(`<div class="modal__title">退出登录？</div>
    <div class="modal__note">
      ${n ? `<p>还有 ${n} 笔待同步，仅保存在这台设备上。退出后需要在本机登录同一账号、切回同一账本再同步。清除浏览器数据会丢失这些记录。</p>` : ''}
      ${draftWarning()}
    </div>
    <div class="modal__actions">
      <button type="button" class="btn btn--ghost" data-close>返回</button>
      <button type="button" class="btn btn--danger" id="logoutConfirm">${n ? '保留待传并退出' : '确认退出'}</button>
    </div>`);
  $('#logoutConfirm').onclick = leave;
}

/* ------------------------------------------------------------ 改资料 */

const AVATAR_PRESETS = [
  ['initial', '首字'],
  ['cat', '🐱'],
  ['dog', '🐶'],
  ['fox', '🦊'],
  ['bear', '🐻'],
  ['rabbit', '🐰'],
  ['panda', '🐼'],
  ['fish', '🐟'],
];

const AVATAR_NAMES = {
  initial: '名字首字',
  cat: '小猫',
  dog: '小狗',
  fox: '狐狸',
  bear: '小熊',
  rabbit: '兔子',
  panda: '熊猫',
  fish: '小鱼',
};

function openProfileEditor() {
  const me = state.me || {};
  const name = me.displayName || me.username || '';
  const current = me.avatar || 'emoji:initial';

  const tiles = AVATAR_PRESETS.map(([key]) => {
    const value = `emoji:${key}`;
    const face = key === 'initial' ? avatarNode('emoji:initial', name) : AVATAR_EMOJI_MAP[key];
    return `<button type="button" class="avatarpick__item" data-avatar="${value}"
      role="radio" aria-checked="false" tabindex="-1" aria-label="${AVATAR_NAMES[key]}">${face}</button>`;
  }).join('');

  showModal(
    `
    <div class="modal__card" role="dialog" aria-modal="true" aria-labelledby="profileTitle" aria-describedby="profileDesc">
      <h2 class="modal__title" id="profileTitle">改资料</h2>
      <p class="modal__note" id="profileDesc">改完之后，以前的账目署名也会一起变。</p>

      <div class="modal__field">
        <label class="modal__label" for="profileName">怎么称呼你</label>
        <input class="input" id="profileName" maxlength="10" value="${escapeAttr(name)}"
          aria-describedby="profileNameErr" autocomplete="nickname" />
        <span class="field__hint field__hint--err" id="profileNameErr" role="alert" hidden></span>
      </div>

      <div class="modal__field">
        <span class="modal__label" id="avatarLabel">头像</span>
        <div class="avatarpick" role="radiogroup" aria-labelledby="avatarLabel">${tiles}</div>
        <button type="button" class="btn btn--ghost btn--block avatarpick__upload" data-avatar-upload>
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V4"/><path d="m7 9 5-5 5 5"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></svg>
          <span data-upload-label>从相册选一张</span>
        </button>
        <input type="file" id="avatarFile" class="fileghost" accept="image/*" tabindex="-1" aria-label="选择头像图片" />
        <p class="field__hint" id="avatarNote" aria-live="polite">支持 8MB 以内的图片，会自动裁成方形。</p>
      </div>

      <div class="modal__actions">
        <button type="button" class="btn btn--ghost" data-close>取消</button>
        <button type="button" class="btn btn--primary" id="profileSave">保存</button>
      </div>
    </div>
  `,
    '#profileName',
  );

  const modal = $('#modal');
  const tilesAll = [...modal.querySelectorAll('[data-avatar]')];
  const uploadBtn = modal.querySelector('[data-avatar-upload]');
  const uploadLabel = modal.querySelector('[data-upload-label]');
  const note = $('#avatarNote');
  const fileInput = $('#avatarFile');
  let picked = current;

  /** 唯一的选中入口：保证任何时刻恰好一个选中 */
  function selectAvatar(value) {
    picked = value;
    let hitIndex = -1;
    tilesAll.forEach((tile, i) => {
      const on = tile.dataset.avatar === value;
      if (on) hitIndex = i;
      tile.classList.toggle('is-active', on);
      tile.setAttribute('aria-checked', String(on));
      tile.tabIndex = on || (hitIndex < 0 && i === 0 && !value.startsWith('data:image/')) ? 0 : -1;
    });

    const isImage = value.startsWith('data:image/');
    uploadBtn.classList.toggle('is-active', isImage);
    uploadBtn.setAttribute('aria-pressed', String(isImage));
    if (isImage) {
      uploadBtn.innerHTML = `${avatarNode(value, name, 'avatarpick__thumb')}<span data-upload-label>已选好，点保存生效</span>`;
    } else {
      uploadBtn.innerHTML = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V4"/><path d="m7 9 5-5 5 5"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></svg><span data-upload-label>从相册选一张</span>`;
    }

    // roving tabindex：始终保证组里有一个可 Tab 到的位置
    if (!tilesAll.some((t) => t.tabIndex === 0)) tilesAll[0].tabIndex = 0;
  }

  selectAvatar(current);

  // 点击选中 + 方向键在组内移动
  modal.querySelector('.avatarpick').addEventListener('click', (e) => {
    const tile = e.target.closest('[data-avatar]');
    if (!tile) return;
    selectAvatar(tile.dataset.avatar);
    tile.focus();
  });

  modal.querySelector('.avatarpick').addEventListener('keydown', (e) => {
    const keys = ['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'Home', 'End'];
    if (!keys.includes(e.key)) return;
    const i = tilesAll.indexOf(document.activeElement);
    if (i < 0) return;
    e.preventDefault();
    const n = tilesAll.length;
    let next = i;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (i + 1) % n;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (i - 1 + n) % n;
    if (e.key === 'Home') next = 0;
    if (e.key === 'End') next = n - 1;
    selectAvatar(tilesAll[next].dataset.avatar);
    tilesAll[next].focus();
  });

  uploadBtn.addEventListener('click', () => {
    fileInput.value = '';
    fileInput.click();
  });

  let handled = null;
  async function takeFile(file) {
    if (!file || file === handled) return;
    handled = file;
    try {
      note.textContent = '正在处理图片…';
      const data = await compressAvatar(file);
      selectAvatar(data);
      note.textContent = '已选好这张，点保存生效。';
    } catch (err) {
      note.textContent = err.message || '这张图读不了，换一张试试';
      selectAvatar(current);
    } finally {
      fileInput.value = '';
      handled = null;
    }
  }

  fileInput.addEventListener('change', (e) => takeFile(e.target.files && e.target.files[0]));
  // iOS 偶发只派发 input 不派发 change（相册转码/权限恢复后）
  fileInput.addEventListener('input', (e) => takeFile(e.target.files && e.target.files[0]));

  const nameInput = $('#profileName');
  const nameErr = $('#profileNameErr');

  nameInput.addEventListener('input', () => {
    nameErr.hidden = true;
    nameInput.removeAttribute('aria-invalid');
  });

  $('#profileSave').addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    const newName = nameInput.value.trim();
    if (newName.length < 1) {
      nameErr.textContent = '称呼至少填 1 个字';
      nameErr.hidden = false;
      nameInput.setAttribute('aria-invalid', 'true');
      nameInput.focus();
      return;
    }
    btn.disabled = true;
    btn.setAttribute('aria-busy', 'true');
    btn.classList.add('is-loading');
    try {
      await api('PATCH', '/api/me', { displayName: newName, avatar: picked })
        .catch((err) => {
          // 会话过期：别静默关掉弹层把输入丢掉
          throw err;
        });
      invalidateCache(['/api/me']);
      state.me = { ...state.me, displayName: newName, avatar: picked };
      // 成员列表里「我」那一行也要跟着变，否则三处头像/名字不一致
      state.members = state.members.map((m) =>
        String(m.id) === String(state.me.id) ? { ...m, display_name: newName, avatar: picked } : m,
      );
      cacheResponse(bookId(), '/api/me', { user: state.me, members: state.members });
      closeModal();
      paintShell();
      render();
      toast('改好了');
    } catch (err) {
      btn.disabled = false;
      btn.removeAttribute('aria-busy');
      btn.classList.remove('is-loading');
      note.textContent = err.message || '没保存上，再试一次';
      note.classList.add('is-error');
    }
  });
}

/** 裁成方形 webp/jpeg，压到 24KB 以内 */
function compressAvatar(file) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) return reject(new Error('只支持图片文件'));
    if (file.size > 8 * 1024 * 1024) return reject(new Error('图片太大了，换一张 8MB 以内的'));
    if (typeof file.size === 'number' && file.size === 0) return reject(new Error('这个文件是空的'));

    const img = new Image();
    const url = URL.createObjectURL(file);
    let done = false;

    const fail = (msg) => {
      if (done) return;
      done = true;
      URL.revokeObjectURL(url);
      reject(new Error(msg));
    };

    // 看门狗：解码卡住时不要一直转圈
    const timer = setTimeout(() => fail('这张图读得太久，换一张试试'), 20000);

    img.onload = () => {
      clearTimeout(timer);
      if (done) return;
      if (!img.naturalWidth || !img.naturalHeight) return fail('这张图读不出来，换一张试试');
      try {
        const side = Math.min(img.naturalWidth, img.naturalHeight);
        const sx = (img.naturalWidth - side) / 2;
        const sy = (img.naturalHeight - side) / 2;
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        // 尺寸与质量逐档降，直到硬约束 24KB 以内
        for (const size of [160, 128, 96]) {
          canvas.width = size;
          canvas.height = size;
          ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
          for (const type of encoderTypes()) {
            for (const q of [0.85, 0.7, 0.6, 0.5]) {
              const data = canvas.toDataURL(type, q);
              if (!data.startsWith('data:image/')) continue;
              if (data.length <= 24000) {
                done = true;
                URL.revokeObjectURL(url);
                return resolve(data);
              }
            }
          }
        }
        fail('图片压不小，换一张简单点的试试');
      } catch (err) {
        fail('这张图处理不了，换一张试试');
      }
    };

    img.onerror = () => {
      clearTimeout(timer);
      fail('这个格式不支持，换一张 jpg 或 png');
    };

    img.src = url;
  });
}

let WEBP_OK = null;
/** Safari 会把 image/webp 悄悄退回 PNG，先探一下 */
function encoderTypes() {
  if (WEBP_OK === null) {
    try {
      const c = document.createElement('canvas');
      c.width = c.height = 1;
      WEBP_OK = c.toDataURL('image/webp').startsWith('data:image/webp');
    } catch {
      WEBP_OK = false;
    }
  }
  return WEBP_OK ? ['image/webp', 'image/jpeg'] : ['image/jpeg'];
}

/* ------------------------------------------------------------ 退出家庭 */

async function openLeaveDialog() {
  if(state.me.role==='owner'&&state.members.length>1)return toast('请先在家庭管理中指定接任人，等待对方接受后退出');
  if (!canLeaveBook()) return;
  const btn = $('[data-leave-household]');
  const epoch = sessionEpoch;
  btn.disabled = true;
  try {
    const info = await api('GET', '/api/household/leave', undefined, { networkOnly: true });
    if (epoch !== sessionEpoch || state.view !== 'me') return;
    if (!info.canLeave) return toast('只剩你一人，原账本已保留，可新建或切换账本。');
    const next = info.transferTo;
    showModal(`
      <div class="modal__card" role="dialog" aria-modal="true" aria-labelledby="leaveTitle" aria-describedby="leaveDesc">
        <h2 class="modal__title" id="leaveTitle">退出「${escapeAttr(info.householdName)}」？</h2>
        <div class="modal__note" id="leaveDesc">
          <p>共 ${info.totalCount} 笔共享记录，其中你记的 ${info.myEntryCount} 笔会留在原账本，作者不变。退出后你将无法查看这本账。</p>
          ${next ? `<p>管理员身份会交给「${escapeAttr(next.displayName)}」，现有邀请码失效。</p>` : ''}
          <p>你的私人账本会保留。退出后切换到「${escapeAttr(info.nextHouseholdName)}」。如需留存记录，请先去明细导出。</p>
          ${draftWarning()}
        </div>
        <label class="checkrow">
          <input type="checkbox" id="leaveConfirm" />
          <span>我确认共享历史留在原账本${next ? '，并同意交接管理员身份' : ''}</span>
        </label>
        <div class="modal__actions">
          <button type="button" class="btn btn--ghost" data-close id="leaveCancel">再想想</button>
          <button type="button" class="btn btn--danger" id="leaveDo" disabled>确认退出</button>
        </div>
      </div>`, '#leaveCancel');
    const check = $('#leaveConfirm'), leave = $('#leaveDo');
    check.onchange = () => { leave.disabled = !check.checked; };
    leave.onclick = () => {
      if (check.checked) changeBook(leave, '/api/household/leave',
        { confirm: true, householdId: info.householdId, transferTo: next?.id }, '已退出家庭');
    };
  } catch (err) {
    if (epoch === sessionEpoch) toast(looksOffline(err) ? '需要联网核对共享记录。' : err.message);
  } finally { btn.disabled = false; }
}

/* ------------------------------------------------------------ 实体键盘 */

document.addEventListener('keydown', (e) => {
  if (!state.me || state.view !== 'add' || !$('#modal').hidden || !$('#pop').hidden) return;
  if (e.key === 'Enter' && e.target.closest('button') && !e.target.closest('.key')) return;
  const tag = (e.target.tagName || '').toLowerCase();
  const typing = tag === 'input' || tag === 'textarea' || tag === 'select';
  if (e.metaKey || e.ctrlKey || e.altKey) return;

  if (/^[0-9]$/.test(e.key) && !typing) {
    pressKey(e.key);
    e.preventDefault();
  } else if ((e.key === '.' || e.key === ',') && !typing) {
    pressKey('.');
    e.preventDefault();
  } else if (e.key === 'Backspace' && !typing) {
    pressKey('del');
    e.preventDefault();
  } else if (e.key === 'Delete' && !typing) {
    clearDraftAmount();
    e.preventDefault();
  } else if (e.key === 'Escape' && !typing && !$('#modal')?.hidden === false) {
    // 有弹层时先关弹层（由弹层自己的 Esc 处理）
  } else if (e.key === 'Enter' && !typing) {
    const btn = $('#saveEntry');
    if (btn && !btn.disabled) saveDraft();
    e.preventDefault();
  }
});

/* --------------------------------------------------------------- Service Worker */

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

/* ------------------------------------------------------------------ 入口 */

const orchard = createOrchard({ state, api, render, setView, setRange, rangeNameCN,
  fmtMoney, fmtMonthCN, queryFor, catIcon, escapeAttr, todayStr, showModal,
  closeModal, toast, invalidateCache, icon, loadEntries, loadStats });
const { setupOrchard, clearOrchard, afterOrchardSave } = orchard;

onUnauthorized = () => {
  rememberBook(LOCKED);
  invalidateCache();
  showAuth();
};

invalidateCache([]); // 丢弃未区分账号的旧版读取缓存
$('#sharedDevice').checked=sharedDevice();
setAuthMode('login');
boot();
