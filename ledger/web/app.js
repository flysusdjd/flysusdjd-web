/* =============================================================================
   家庭记账本 · Family Ledger  —  app.js (v3)
   数据结构与接口沿用 worker/index.js，不新增后端字段。
   ============================================================================= */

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
  $('meta[name="theme-color"]').content = dark ? '#101114' : '#f4f6fa';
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
function readOutbox(key=boxKey()){
  try { const items=JSON.parse(localStorage.getItem(key)||'[]'); return Array.isArray(items)?items:[] } catch { return [] }
}
function writeOutbox(items,key){
  try { localStorage.setItem(key,JSON.stringify(items)); return true } catch { return false }
}
function syncNotice(){
  const bar=document.getElementById('pendingNotice');
  if(!bar)return;
  const n=readOutbox().length, old=readOutbox('outbox').length;
  bar.hidden=!n&&!old;
  bar.textContent=old?'旧版有 '+old+' 笔待核对，无法确认所属账号，已保留在本机。':'';
  if(n){
    const retry=document.createElement('button');
    retry.type='button'; retry.className='btn btn--ghost btn--sm';
    retry.textContent=n+' 笔待同步 · 重试'; retry.onclick=flushOutbox;
    bar.append(retry);
  }
}
const looksOffline = (err) =>
  err instanceof TypeError || /Failed to fetch|NetworkError|Load failed|network/i.test(String(err?.message || ''));

let onUnauthorized = () => {};

async function api(method, path, body) {
  const init = {
    method,
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
  };
  if (body !== undefined) init.body = JSON.stringify(body);

  const ctrl = new AbortController();
  init.signal = ctrl.signal;
  const timer = setTimeout(() => ctrl.abort(), 12000);

  let res;
  try {
    res = await fetch(path, init);
  } catch (err) {
    clearTimeout(timer);
    if (err && err.name === 'AbortError') {
      const t = new Error('网有点慢，没连上。检查一下网络，再试一次。');
      t.code = 'timeout';
      throw t;
    }
    // 断网：GET 用缓存顶上，别把人踢回登录页
    if (method === 'GET') {
      const cached = localStorage.getItem(`cache:${path}`);
      if (cached) return JSON.parse(cached);
    }
    throw err;
  }
  clearTimeout(timer);

  let data = {};
  try {
    data = await res.json();
  } catch {
    data = {};
  }

  if (!res.ok) {
    if (res.status === 401 && !path.startsWith('/api/auth')) {
      onUnauthorized();
      throw new Error('未登录');
    }
    let msg = data.message || `请求失败 (${res.status})`;
    if (res.status === 401 && path.startsWith('/api/auth')) msg = '用户名或密码不对，密码区分大小写。';
    else if (res.status === 409 && path.includes('/auth/register')) msg = '这个用户名已经有人用了，换一个。';
    else if (res.status >= 500) msg = `服务没响应（${res.status}），过一会儿再试。`;
    const err = new Error(msg);
    err.status = res.status;
    err.data = data;
    throw err;
  }

  if (method === 'GET') {
    try {
      localStorage.setItem(`cache:${path}`, JSON.stringify(data));
    } catch {
      /* ignore */
    }
  }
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
  categories: [],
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
  el.innerHTML = `<span>${message}</span>`;
  if (action) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'toast__action';
    btn.textContent = action.label;
    btn.addEventListener('click', () => {
      hideToast();
      action.run();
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
  const modal = $('#modal');
  modal.innerHTML = `<div class="modal__card" role="dialog" aria-modal="true">${html}</div>`;
  modal.hidden = false;
  const focusable = $('input, select, button', modal);
  if (focusable) setTimeout(() => focusable.focus(), 30);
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
  for (const k of Object.keys(localStorage)) {
    if (!k.startsWith('cache:')) continue;
    if (!paths || paths.some((p) => k === `cache:${p}` || k.startsWith(`cache:${p}?`))) {
      localStorage.removeItem(k);
    }
  }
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

function showAuth() {
  state.me=null; entriesSeq++; statsSeq++;
  state.entries=[]; state.bin=[]; state.stats=null; state.scope='all';
  Object.assign(state.draft,{yuan:'',dec:null,note:'',categoryId:null,date:todayYmd()});
  state.filters={keyword:'',direction:'all',category:'all'};
  closeModal();
  $('#appScreen').hidden = true;
  $('#authScreen').hidden = false;
  document.body.classList.remove('is-app');
  setAuthMode('login');
  $('#password').value = '';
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
  btn.classList.add('is-loading');
  btn.disabled = true;
  label.textContent = authMode.mode === 'register' ? '正在创建…' : '正在登录…';
  clearAuthError();

  try {
    const authHash = await deriveAuthHash(v.username, v.password);
    if (authMode.mode === 'register') {
      await api('POST', '/api/auth/register', {
        username: v.username,
        displayName: v.displayName,
        authHash,
      });
    } else {
      await api('POST', '/api/auth/login', { username: v.username, authHash });
    }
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

async function boot() {
  try {
    const [me, cats] = await Promise.all([api('GET', '/api/me'), api('GET', '/api/categories')]);
    state.me = me.user;
    state.members = me.members || [];
    state.categories = cats.categories || [];
    showApp();
    paintShell();
    if (!state.draft.categoryId) {
      const first = state.categories.find((c) => c.direction === state.draft.direction);
      if (first) state.draft.categoryId = first.id;
    }
    setView(state.view, { silent: true });
    await Promise.all([loadEntries(), loadStats()]);
    flushOutbox();
  } catch (err) {
    // 401 才回登录页；其它错误留在界面上说清楚，别把人踢出去
    if (err.message === '未登录') return showAuth();
    if (looksOffline(err)) return showAuth();
    console.error('[boot]', err);
    showAuth();
    showAuthError(err.message || '加载失败，刷新一下再试');
  }
}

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
    return `<span class="${cls} ${cls}--img av-img"${idAttr}><img src="${v}" alt="" loading="lazy" /></span>`;
  }
  if (v.startsWith('emoji:')) {
    const key = v.slice(6);
    if (key === 'initial') return `<span class="${cls}"${idAttr}>${label}</span>`;
    const emo = AVATAR_EMOJI_MAP[key];
    if (emo) return `<span class="${cls} ${cls}--emoji av-emoji"${idAttr}>${emo}</span>`;
  }
  return `<span class="${cls}"${idAttr}>${label}</span>`;
}

function paintShell() {
  const name = state.me?.displayName || state.me?.username || '—';
  $('#sideHousehold').textContent = state.me?.householdName || '家庭记账本';
  $('#sideUserName').textContent = name;
  const sideAv = $('#sideAvatar');
  if (sideAv) sideAv.outerHTML = avatarNode(state.me?.avatar, name, 'avatar', 'sideAvatar');
  const isOwner = state.me?.role === 'owner';
  $('#sideRole').textContent = isOwner ? '账本创建者' : '家庭成员';
  $('#monthLabel').textContent = fmtRangeCN(state.range);
  paintScope();
}

function paintScope() {
  const btn = $('#scopeToggle');
  btn.dataset.scope = state.scope;
  $('#scopeText').textContent =
    state.scope === 'all'
      ? '全家'
      : state.scope === 'me'
        ? '只看我'
        : state.members.find((m) => String(m.id) === String(state.scope))?.display_name || '全家';
}

/* ================================================================== 导航 */

function setView(name, { silent = false } = {}) {
  if (!silent && name !== state.view) state.scrollMap.set(state.view, window.scrollY);
  state.view = name;
  $('#appScreen').dataset.page = name;
  $('#pageTitle').textContent = { add:'记一笔', list:'账单明细', stats:'收支统计', me:'我的家庭' }[name];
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
  if (key === 'all') return { kind: 'range', from: '2000-01-01', to: today, label: '全部' };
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
    const data = await api('GET', `/api/entries?${q}`);
    const map = new Map();
    (data.entries || []).forEach((e) => {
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

let entriesSeq = 0;
async function loadEntries() {
  monthAggCache.clear();
  const seq = (entriesSeq += 1);
  const rangeKey=String(queryFor());
  if(state.loadedRange!==rangeKey){state.entries=[];state.rangeEcho=null}
  state.entriesLoading = true;
  state.listError = '';
  render();
  try {
    const data = await api('GET', `/api/entries?${queryFor()}`);
    if (seq !== entriesSeq) return;
    state.loadedRange=rangeKey; state.entries = data.entries || [];
    state.rangeEcho = data.range || null;
  } catch (err) {
    if (seq !== entriesSeq) return;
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
  Boolean(state.filters.keyword.trim()) ||
  state.filters.direction !== 'all' ||
  state.filters.category !== 'all';

function filteredEntries() {
  const kw = state.filters.keyword.trim().toLowerCase();
  return state.entries.filter((e) => {
    if (state.filters.direction !== 'all' && e.direction !== state.filters.direction) return false;
    if (state.filters.category !== 'all' && String(e.category_id) !== String(state.filters.category)) return false;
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
    const html = state.view === 'add' ? renderAdd() : state.view === 'list' ? renderList() : state.view === 'stats' ? renderStats() : renderMe();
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
      <section class="card compose__amount">
        <div class="amount-heading"><span>${d.direction === 'expense' ? '支出金额' : '收入金额'}</span><span class="amount-tag">${escapeAttr(category?.name || '未分类')}</span></div>
        <div class="amount">
          <span class="amount__cur">¥</span>
          <span class="amount__value ${cents ? '' : 'is-zero'}" data-fit="${amountFit()}" aria-live="polite">${draftText(d)}</span>
          <button type="button" class="amount__clear" id="clearAmount" aria-label="清空金额" ${cents ? '' : 'hidden'}>清空</button>
        </div>
      </section>

      <section class="card compose__cats">
        <div class="direction" role="group" aria-label="收支类型">
          <button type="button" data-dir="expense" aria-pressed="${d.direction === 'expense'}">支出</button>
          <button type="button" data-dir="income" aria-pressed="${d.direction === 'income'}">收入</button>
        </div>

        <div class="detail-label">选择分类</div>
        <div class="catgrid" role="group" aria-label="分类">
          ${cats
            .map(
              (c) => `<button type="button" class="cat" data-cat="${c.id}" aria-pressed="${String(d.categoryId) === String(c.id)}">
                  <span class="cat__icon">${catIcon(c.name)}</span>
                  <span>${c.name}</span>
                </button>`,
            )
            .join('')}
        </div>

        <div class="detail-label">备注与日期</div>
        <div class="compose__meta">
          <input class="input" id="draftNote" placeholder="添加备注" maxlength="40" value="${escapeAttr(d.note)}" aria-label="备注" />
          <input class="input input--date" id="draftDate" type="date" value="${d.date}" aria-label="日期" />
        </div>

        <div class="chips">${shortcuts}</div>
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
            <span class="row__amount ${e.direction === 'income' ? 'row__amount--income' : ''}">${e.direction === 'income' ? '+' : '−'}${fmtMoney(e.amount_cents, { symbol: false })}</span>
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
  const expense = sumOf(rows, 'expense');
  const income = sumOf(rows, 'income');
  const balance = income - expense;

  const isDay = state.range.kind === 'day';
  const periodLabel = filterActive()?'筛选后':state.range.kind === 'month' ? Number(state.range.month.slice(5))+'月' : isDay ? '当日' : '区间';
  const dayHead = isDay
    ? `<div class="dayhead">
        <div class="dayhead__main">
          <b>${mdCN(state.range.day)}</b>
          <span>周${WD_CN[weekdayOf(state.range.day)]}</span>
          <span class="dayhead__lunar">${lunarLine(state.range.day)}</span>
        </div>
        <button type="button" class="btn btn--ghost btn--sm" data-back="month">回到整月</button>
      </div>`
    : '';

  const memberOptions = [
    { value: 'all', label: '全家' },
    { value: 'me', label: '只看我' },
    ...state.members.map((m) => ({ value: String(m.id), label: m.display_name })),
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
    ${state.entries.length>=500?'<p class="limit">已达到 500 笔显示上限，以下合计和导出仅含已加载明细。请缩短日期范围。</p>':''}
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
            .map((o) => `<option value="${o.value}" ${state.scope === o.value ? 'selected' : ''}>${o.label}</option>`)
            .join('')}
        </select>
      </div>
      <div class="toolbar__row">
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
            .map((o) => `<option value="${o.value}" ${state.filters.category === o.value ? 'selected' : ''}>${o.label}</option>`)
            .join('')}
        </select>
        ${filterActive() ? '<button type="button" class="btn btn--ghost btn--sm" id="clearFilters">清空筛选</button>' : ''}
      </div>
    </div>

    ${state.listError ? `<p class="hint">${state.listError}</p>` : ''}
    ${state.entriesLoading && !rows.length ? '<p class="loading">正在读取这个月的账目…</p>' : ''}
    ${!state.entriesLoading && !rows.length ? emptyBlock() : ''}
    ${rows.length ? groupRows(rows) : ''}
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
  const label = state.range.kind === 'day' ? mdCN(state.range.day) : fmtMonthCN((state.range.month || todayYmd().slice(0, 7)));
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
      const exp = sumOf(list, 'expense');
      const inc = sumOf(list, 'income');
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
                  <span class="row__sub">${e.note ? `${e.category_name} · ${escapeAttr(e.author_name || '')}` : escapeAttr(e.author_name || '')}</span>
                </span>
                <span class="row__amount ${e.direction === 'income' ? 'row__amount--income' : ''}">
                  ${e.direction === 'income' ? '+' : '−'}${fmtMoney(e.amount_cents, { symbol: false })}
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
  const empty = !total.expense && !total.income;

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
    if (direction === 'expense') buckets.set(key, (buckets.get(key) || 0) + cents);
  });
  const peak = Math.max(1, ...buckets.values());
  const dayBars = Array.from(buckets, ([key, cents]) => {
    const label = unit === 'day' ? mdCN(key) : unit === 'month' ? fmtMonthCN(key) : key + ' 年';
    const tip = escapeAttr(`${label} 支出 ${fmtMoney(cents)}`);
    return `<button type="button" class="spark__col" data-trend-day="${key}" aria-label="${tip}，查看明细" title="${tip}">
      <span class="spark__bar ${!cents ? 'is-empty' : cents === peak ? 'is-peak' : ''}" style="height:${cents / peak * 100}%"></span>
    </button>`;
  }).join('');
  const axisLabel = d => unit === 'day' ? mdCN(d) : unit === 'month' ? d.slice(0,7) : d.slice(0,4) + ' 年';
  const counts = dir => (s.byCategory || []).reduce((n,c) => n + (c.direction === dir ? c.n : 0),0);

  const cats = (s.byCategory || []).filter((c) => c.direction === 'expense').sort((a, b) => b.cents - a.cents);

  const catTotal = cats.reduce((acc, c) => acc + c.cents, 0) || 1;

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
    <div class="summary">
      <button type="button" class="summary__cell" data-jump="list">
        <span class="summary__label">${rangeNameCN()}支出</span>
        <span class="summary__value">${fmtMoney(total.expense)}</span>
        <span class="summary__hint">${counts('expense')} 笔</span>
      </button>
      <button type="button" class="summary__cell" data-jump="list">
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
        <h3 class="section-title">支出趋势 <small>${unit === 'day' ? '按日' : unit === 'month' ? '按月' : '按年'}</small></h3>
        <div class="sparkbox">
          <div class="spark">${dayBars}</div>
          <div class="spark__axis">
            <span>${axisLabel(start)}</span>
            <span>${rangeNameCN()}累计 ${fmtMoney(total.expense)}</span>
            <span>${axisLabel(bounds.to)}</span>
          </div>
        </div>

        <div class="breakdown"><section>
        <h3 class="section-title">支出构成</h3>
        ${
          cats.length
            ? `<div class="bars">
                ${cats
                  .map(
                    (c) => `<div class="bar">
                      <span class="bar__name">${catIcon(c.name)}<span>${c.name}</span></span>
                      <span class="bar__track"><span class="bar__fill" style="width:${(c.cents / catTotal) * 100}%"></span></span>
                      <span class="bar__value">${fmtMoney(c.cents)} · ${Math.round((c.cents / catTotal) * 100)}%</span>
                    </div>`,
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
                    (m) => `<div class="memrow">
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
        <p class="trend-note">${rangeNameCN()}共 ${memberList.length} 人记账，日均支出 <b>${fmtMoney(Math.round(total.expense / Math.max(1, days)))}</b>。</p>
      `
    }
  `;
}

/* ------------------------------------------------------------------ 我的 */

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
      <div class="panel__title">外观</div>
      <div class="appearance" role="group" aria-label="界面外观">
        ${Object.entries(appearanceNames).map(([key,label]) => `<button type="button" data-appearance-choice="${key}" aria-pressed="${root.dataset.appearance === key}">${label}</button>`).join('')}
      </div>
    </div>
    <div class="panel">
      <div class="panel__title">账本成员 <span class="muted">${state.members.length} 人</span></div>
      <p class="panel__desc">家庭成员可以查看这本账的所有记录。</p>
      <div class="memlist">
        ${state.members
          .map(
            (m) => `<div class="memrow">
              ${avatarNode(m.avatar, m.display_name, 'avatar')}
              <span style="flex:1;min-width:0">
                <span class="memrow__name">${escapeAttr(m.display_name)}</span>
                <span class="memrow__meta">${m.role === 'owner' ? '账本创建者' : '家庭成员'}</span>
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

    <div class="panel">
      <div class="panel__title">邀请家人</div>
      <p class="panel__desc">${isOwner ? '生成一个邀请码，10 分钟内有效。' : '账本创建者可以生成邀请码；你也可以用别人的码加入另一本账。'}</p>
      <div class="invite-code" id="inviteCode" title="点击复制">${state.invite ? state.invite.code : ''}</div>
      ${
        state.invite
          ? `<p class="muted" id="inviteHint">还剩 ${state.invite.left} 秒失效${state.invite.copied ? ' · 已复制' : ' · 点数字可复制'}</p>`
          : ''
      }
      <div class="stack">
        <button type="button" class="btn btn--primary btn--sm" id="genInvite">${state.invite ? '换一个邀请码' : '生成邀请码'}</button>
      </div>
    </div>

    <div class="panel">
      <div class="panel__title">加入家庭</div>
      <p class="panel__desc">输入对方给的 6 位码，就会加入对方那本账。</p>
      <div class="invite-row">
        <input class="input" id="joinCode" placeholder="6 位邀请码" maxlength="6" autocapitalize="characters" />
        <button type="button" class="btn btn--ghost btn--sm" id="joinHousehold">加入</button>
      </div>
    </div>

    <div class="panel">
      <div class="panel__title">退出家庭</div>
      <p class="panel__desc">${
        state.members.length > 1
          ? isOwner
            ? '你是这个账本的创建者。退出会把创建者身份转给最早加入的家人，你的账目会留在原账本里。'
            : '退出后这个账本里的账你就看不到了。你自己的账会跟着你走。'
          : '这个账本只有你一个人。退出会给你换一个新的空账本，<b>原来的账目和分类会一起搬过去</b>，不会丢。'
      }</p>
      <button type="button" class="btn btn--danger btn--sm" data-leave-household>退出家庭</button>
    </div>

    <div class="panel">
      <div class="panel__title">账号</div>
      <p class="panel__desc">退出后需要重新输入用户名和密码，账目不会丢。</p>
      <button type="button" class="btn btn--ghost btn--sm" id="logoutBtn">退出登录</button>
    </div>

    <div class="panel">
      <div class="panel__title">回收站 <span class="muted">${state.bin.length ? `${state.bin.length} 条` : ''}</span></div>
      <p class="panel__desc">删掉的账会留在这里，想恢复随时点一下。</p>
      ${
        state.binLoading
          ? '<p class="hint">正在读回收站…</p>'
          : state.bin.length
            ? `<div class="binlist">${state.bin
                .map(
                  (e) => `<div class="binrow">
                    <span class="row__icon">${catIcon(e.category_name)}</span>
                    <span class="binrow__main">
                      <span class="row__title">${escapeAttr(e.note || e.category_name)}</span>
                      <span class="row__sub">${escapeAttr(e.occurred_on)} · ${escapeAttr(e.author_name || '')}</span>
                    </span>
                    <span class="row__amount">−${fmtMoney(e.amount_cents, { symbol: false })}</span>
                    <button type="button" class="btn btn--ghost btn--sm" data-restore="${e.id}">恢复</button>
                  </div>`,
                )
                .join('')}</div>`
            : '<p class="hint">回收站是空的。</p>'
      }
    </div>
  `;
}

/* ================================================================== 交互 */

function downloadRows(){
  const rows=filteredEntries().map(e=>[e.occurred_on,e.direction==='income'?'收入':'支出',(e.amount_cents/100).toFixed(2),e.category_name,e.author_name,e.note]);
  const quote=value=>{
    let t=String(value??'');
    if(/^\s*[=+@-]/.test(t))t="'"+t;
    return '"'+t.replaceAll('"','""')+'"';
  };
  const csv=[['日期','收支','金额（元）','分类','成员','备注'],...rows].map(r=>r.map(quote).join(',')).join('\r\n');
  const a=document.createElement('a'),range=rangeBounds(state.range);
  a.href=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
  a.download='家庭明细_'+range.from+'_'+range.to+'.csv';a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
function bindView() {
  $$('[data-trend-day]').forEach(btn => btn.addEventListener('click', () => {
    state.filters = { keyword:'', direction:'all', category:'all' };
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
      state.draft.direction = btn.dataset.dir;
      const first = state.categories.find((c) => c.direction === state.draft.direction);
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
      state.draft.note = noteInput.value;
    });
  }
  const dateInput = $('#draftDate', view);
  if (dateInput) {
    dateInput.addEventListener('change', () => {
      state.draft.date = dateInput.value || todayStr();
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
    btn.addEventListener('click', async () => {
      btn.disabled = true;
      try {
        await api('POST', `/api/entries/${btn.dataset.restore}/restore`);
        toast('已恢复');
        loadBin();
        loadEntries();
        loadStats();
      } catch (err) {
        btn.disabled = false;
        toast(err.message || '恢复失败');
      }
    });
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
      if (state.view !== 'list') state.filters = { keyword:'', direction:'all', category:'all' };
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
  const codeEl = $('#inviteCode', view);
  if (codeEl && state.invite) {
    codeEl.addEventListener('click', () => copyInvite());
  }
  const join = $('#joinHousehold', view);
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
  state.draft.yuan = '';
  state.draft.dec = null;
  paintAmount();
  syncSaveState();
}

/** 保存按钮与提示行（不置灰，只标 blocked，点了会说原因） */
function syncSaveState() {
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
      if (d.dec.length >= 2) return;
      d.dec += key;
    } else {
      if (d.yuan.length >= 6) return; // ¥999,999.99 封顶
      if (d.yuan === '0') d.yuan = key;
      else d.yuan += key;
    }
  }

  paintAmount();
  syncSaveState();
}

/* -------------------------------------------------------------- 保存一笔 */

async function saveDraft() {
  if (state.saving) return;
  const d = state.draft;
  const cents = draftCents();
  if (!cents) {
    markSaveError('金额要大于 0，先按数字键输入');
    return;
  }
  if (!d.categoryId) {
    markSaveError('选一个分类再保存');
    return;
  }

  const owner=boxKey();
  state.saving = true;
  const btn = $('#saveEntry');
  if (btn) {
    btn.classList.add('is-loading');
    btn.disabled = true;
  }

  const payload = {
    amountCents: cents,
    direction: d.direction,
    categoryId: String(d.categoryId),
    note: d.note.trim(),
    occurredOn: d.date,
    clientUuid: crypto.randomUUID(),
  };

  try {
    const data = await api('POST', '/api/entries', payload);
    const entry = data.entry || {};
    const sign = d.direction === 'income' ? '+' : '−';
    const label = `${sign}${fmtMoney(payload.amountCents)}`;
    state.draft.yuan = '';
    state.draft.dec = null;
    state.draft.note = '';
    state.saving = false;
    state.highlightId = entry.id || null;
    setTimeout(() => {
      if (state.highlightId === (entry.id || null)) {
        state.highlightId = null;
      }
    }, 1600);
    render();
    loadEntries();
    loadStats();
    toast(`已记 ${label}`, entry.id
      ? {
          label: '撤销',
          run: async () => {
            try {
              await api('DELETE', `/api/entries/${entry.id}`);
              loadEntries();
              loadStats();
              toast('已撤销');
            } catch {
              toast('撤销失败，去明细里删');
            }
          },
        }
      : null);
  } catch (err) {
    state.saving = false;
    if (looksOffline(err)) {
      if (!owner || !writeOutbox([...readOutbox(owner),payload],owner)) {
        render(); toast('设备存储不可用，未保存，请保留输入并联网重试'); return;
      }
      if(owner!==boxKey()) return;
      state.draft.yuan = '';
      state.draft.dec = null;
      state.draft.note = '';
      render();
      toast('网络不通，已先存在这台设备上，联网后自动上传');
    } else {
      render();
      toast(err.message || '保存失败，再试一次');
    }
  }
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
async function loadBin() {
  state.binLoading = true;
  if (state.view === 'me') render();
  try {
    const data = await api('GET', '/api/entries/deleted');
    state.bin = data.entries || [];
  } catch {
    state.bin = [];
  } finally {
    state.binLoading = false;
    if (state.view === 'me') render();
  }
}

/* ------------------------------------------------------------ 离线补传 */

let flushing = false;
async function flushOutbox() {
  const key=boxKey();
  if (!key || flushing) return;
  flushing=true;
  let done=0;
  try {
    for(const item of readOutbox(key)){
      if(key!==boxKey()) break;
      try {
        await api('POST','/api/entries',item);
        if(!writeOutbox(readOutbox(key).filter(x=>x.clientUuid!==item.clientUuid),key)) break;
        done++;
      } catch(err) { if(looksOffline(err)||err.status===401) break; }
    }
  } finally { flushing=false; syncNotice(); }
  if(key!==boxKey())return;
  if(done){toast('已同步 '+done+' 笔');loadEntries();loadStats()}
  else if(readOutbox(key).length)toast('同步未完成，账目仍保存在本机');
}

window.addEventListener('online', flushOutbox);

/* -------------------------------------------------------------- 条目弹层 */

function openEntry(id) {
  const e = state.entries.find((x) => String(x.id) === String(id));
  if (!e) return;
  const sign = e.direction === 'income' ? '+' : '−';
  openModal(`
    <div class="modal__title">${escapeAttr(e.note || e.category_name)}</div>
    <div class="modal__amount">${sign}${fmtMoney(e.amount_cents)}</div>
    <div class="modal__meta">${catIcon(e.category_name)}<span>${e.category_name} · ${e.occurred_on} · ${escapeAttr(e.author_name || '')}</span></div>

    <div class="modal__actions">
      <button type="button" class="btn btn--danger" data-act="delete">删除</button>
      <button type="button" class="btn btn--ghost" data-act="edit">改一下</button>
    </div>
    <div class="modal__actions" style="margin-top:8px">
      <button type="button" class="btn btn--primary" data-act="close">好</button>
    </div>
  `);

  const modal = $('#modal');
  $('[data-act="close"]', modal).addEventListener('click', closeModal);
  $('[data-act="edit"]', modal).addEventListener('click', () => openEdit(e));
  $('[data-act="delete"]', modal).addEventListener('click', () => confirmDelete(e));
}

function openEdit(e) {
  const cats = state.categories.map(
    (c) => `<option value="${c.id}" ${String(c.id) === String(e.category_id) ? 'selected' : ''}>${c.name}</option>`,
  );
  openModal(`
    <div class="modal__title">改一下</div>
    <div class="modal__field">
      <label class="modal__label">金额</label>
      <input class="input" id="editAmount" inputmode="decimal" value="${(e.amount_cents / 100).toFixed(2)}" />
    </div>
    <div class="modal__field">
      <label class="modal__label">备注</label>
      <input class="input" id="editNote" maxlength="40" value="${escapeAttr(e.note || '')}" placeholder="写点什么" />
    </div>
    <div class="modal__field">
      <label class="modal__label">分类</label>
      <select class="select" id="editCategory">${cats.join('')}</select>
    </div>
    <div class="modal__field">
      <label class="modal__label">日期</label>
      <input class="input" id="editDate" type="date" value="${e.occurred_on}" />
    </div>
    <div class="modal__actions">
      <button type="button" class="btn btn--ghost" data-act="cancel">取消</button>
      <button type="button" class="btn btn--primary" data-act="save">保存</button>
    </div>
  `);

  const modal = $('#modal');
  $('[data-act="cancel"]', modal).addEventListener('click', closeModal);
  $('[data-act="save"]', modal).addEventListener('click', async (ev) => {
    const btn = ev.currentTarget;
    const amount = Math.round(Number($('#editAmount', modal).value.replace(/[^\d.]/g, '')) * 100);
    if (!amount || amount < 0) {
      toast('金额要大于 0');
      return;
    }
    btn.classList.add('is-loading');
    btn.disabled = true;
    try {
      await api('PATCH', `/api/entries/${e.id}`, {
        amountCents: amount,
        note: $('#editNote', modal).value.trim(),
        categoryId: $('#editCategory', modal).value,
        occurredOn: $('#editDate', modal).value,
      });
      closeModal();
      toast('改好了');
      loadEntries();
      loadStats();
    } catch (err) {
      btn.classList.remove('is-loading');
      btn.disabled = false;
      toast(looksOffline(err) ? '网络不通，改不了，先放一放' : err.message || '改不动，再试一次');
    }
  });
}

function confirmDelete(e) {
  openModal(`
    <div class="modal__title">删掉这笔？</div>
    <div class="modal__amount">${e.direction === 'income' ? '+' : '−'}${fmtMoney(e.amount_cents)}</div>
    <div class="modal__meta"><span>${e.category_name} · ${e.occurred_on}</span></div>
    <p class="muted" style="margin-top:10px">删掉后可以从这里撤销。</p>
    <div class="modal__actions">
      <button type="button" class="btn btn--ghost" data-act="cancel">取消</button>
      <button type="button" class="btn btn--danger" data-act="ok">删除</button>
    </div>
  `);
  const modal = $('#modal');
  $('[data-act="cancel"]', modal).addEventListener('click', closeModal);
  $('[data-act="ok"]', modal).addEventListener('click', async (ev) => {
    const btn = ev.currentTarget;
    btn.classList.add('is-loading');
    btn.disabled = true;
    try {
      await api('DELETE', `/api/entries/${e.id}`);
      closeModal();
      loadEntries();
      loadStats();
      toast('已删除', {
        label: '撤销',
        run: async () => {
          try {
            await api('POST', `/api/entries/${e.id}/restore`);
            loadEntries();
            loadStats();
            toast('已恢复');
          } catch {
            toast('恢复失败');
          }
        },
      });
    } catch (err) {
      btn.classList.remove('is-loading');
      btn.disabled = false;
      toast(looksOffline(err) ? '网络不通，删不掉' : err.message || '删除失败');
    }
  });
}

/* -------------------------------------------------------------- 家庭管理 */

async function generateInvite() {
  const btn = $('#genInvite');
  if (btn) {
    btn.classList.add('is-loading');
    btn.disabled = true;
  }
  try {
    const data = await api('POST', '/api/household/invite', {});
    state.invite = { code: data.code, expiresAt: data.expiresAt, left: data.ttlSeconds || 600, copied: false };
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
    state.invite.left -= 1;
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
  if (!state.invite) return;
  try {
    await navigator.clipboard.writeText(state.invite.code);
    state.invite.copied = true;
    const hint = $('#inviteHint');
    if (hint) hint.textContent = `还剩 ${state.invite.left} 秒失效 · 已复制`;
    toast('邀请码已复制');
  } catch {
    toast(`邀请码：${state.invite.code}`);
  }
}

async function joinHousehold() {
  const input = $('#joinCode');
  const code = (input?.value || '').trim().toUpperCase();
  if (code.length !== 6) {
    toast('邀请码是 6 位');
    return;
  }
  const btn = $('#joinHousehold');
  if (btn) {
    btn.classList.add('is-loading');
    btn.disabled = true;
  }
  try {
    await api('POST', '/api/household/join', { code });
    toast('加入成功');
    await boot();
    setView('list');
  } catch (err) {
    if (btn) {
      btn.classList.remove('is-loading');
      btn.disabled = false;
    }
    toast(err.message || '邀请码不对或已过期');
  }
}

async function doLogout() {
  try {
    await api('POST', '/api/auth/logout', {});
  } catch {
    /* 离线也要能退出 */
  }
  state.me = null;
  state.entries = [];
  state.stats = null;
  state.invite = null;
  clearInterval(state.inviteTimer);
  showAuth();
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

function openLeaveDialog() {
  const me = state.me || {};
  const isOwner = me.role === 'owner';
  const others = state.members.filter((m) => String(m.id) !== String(me.id));
  const multi = others.length > 0;
  const myCount = (state.entries || []).filter((e) => String(e.created_by) === String(me.id)).length;

  const title = multi ? '退出这个账本？' : '换一个新账本？';

  const lines = [];
  if (multi && isOwner) {
    lines.push(
      `这个账本一共 ${state.members.length} 人。退出后创建者会转给最早加入的「${others[0].display_name}」，账本本身不会消失。`,
    );
    lines.push(`你这段时间记的 ${myCount} 笔会留在原账本里，你之后看不到它们。`);
  } else if (multi) {
    lines.push(`这个账本还有 ${others.length} 位家人。退出后你就看不到这个账本里的账目了。`);
    lines.push(`你自己记的账会跟着你走，${others.map((o) => o.display_name).join('、')} 记的你之后看不到了。`);
  } else {
    lines.push('这个账本只有你一个人。换新账本时，你的账目、分类和统计会一起搬过去，不会丢。');
    lines.push('新账本还是叫「我的账本」，你可以随时在「我的」里再换名字。');
  }

  const confirmText = multi
    ? '我知道退出后看不到原来那本账了'
    : '我知道会换成一个新账本';

  showModal(
    `
    <div class="modal__card" role="dialog" aria-modal="true" aria-labelledby="leaveTitle" aria-describedby="leaveDesc">
      <h2 class="modal__title" id="leaveTitle">${title}</h2>
      <div class="modal__note" id="leaveDesc">
        ${lines.map((l) => `<p>${l}</p>`).join('')}
      </div>
      <label class="checkrow">
        <input type="checkbox" id="leaveConfirm" />
        <span>${confirmText}</span>
      </label>
      <div class="modal__actions">
        <button type="button" class="btn btn--ghost" data-close id="leaveCancel">再想想</button>
        <button type="button" class="btn btn--danger" id="leaveDo" disabled>确认退出</button>
      </div>
    </div>
  `,
    '#leaveCancel',
  );

  const check = $('#leaveConfirm');
  const doBtn = $('#leaveDo');
  check.addEventListener('change', () => {
    doBtn.disabled = !check.checked;
  });

  doBtn.addEventListener('click', async () => {
    doBtn.disabled = true;
    doBtn.setAttribute('aria-busy', 'true');
    doBtn.classList.add('is-loading');
    try {
      await api('POST', '/api/household/leave', { confirm: true });
      invalidateCache(['/api/me', '/api/categories', '/api/entries', '/api/stats']);
      state.draft.categoryId = null;
      state.bin = [];
      closeModal();
      toast('已退出，换到新账本了');
      await boot();
    } catch (err) {
      doBtn.disabled = false;
      doBtn.removeAttribute('aria-busy');
      doBtn.classList.remove('is-loading');
      toast(err.message || '退出失败');
    }
  });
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

onUnauthorized = () => showAuth();

setAuthMode('login');
boot();
