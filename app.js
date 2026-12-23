/* 莒優留言牆 v2 前端（放在 GitHub Pages，資料由 Apps Script 後端提供） */
(function () {
'use strict';

const CFG = window.PADLET_CONFIG || {};
const $ = (s, el) => (el || document).querySelector(s);
const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
const root = $('#root');
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { if (v === null || v === undefined) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};
const params = new URLSearchParams(location.search);
const BOOT = { b: (params.get('b') || '').replace(/[^A-Za-z0-9]/g, ''), t: params.get('t') || '' };

const S = {
  cfg: null, me: store.get('jgp2_me', null), token: store.get('jgp2_token', ''), passes: store.get('jgp2_pass', {}),
  view: '', boardId: '', data: null, sig: '', pending: null, imgs: {}, loadingImgs: {}, drafts: {}, expanded: {}, poll: null, placing: ''
};
if (S.me && !S.me.code) { S.me = null; store.set('jgp2_me', null); }  // v2.1 起學生要登入碼，舊的記憶清掉

/* ---------- 圖示 ---------- */
const ICON = {
  doc: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h6"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  pdf: '<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
  heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z"/>',
  chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
  send: '<path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  more: '<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>',
  pin: '<path d="M12 17v5"/><path d="M9 10.8V4h6v6.8l3 3.2H6z"/>',
  eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeoff: '<path d="M17.9 17.9A10.1 10.1 0 0 1 12 20c-7 0-11-8-11-8a18.5 18.5 0 0 1 5.1-5.9M9.9 4.2A9.1 9.1 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.2 3.2M1 1l22 22"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>',
  check: '<path d="M20 6L9 17l-5-5"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
  back: '<path d="M15 18l-6-6 6-6"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  x: '<path d="M18 6L6 18M6 6l12 12"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="M21 21l-4.3-4.3"/>',
  move: '<path d="M5 9l-3 3 3 3M19 9l3 3-3 3M2 12h20"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>',
  alert: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>',
  layout: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
  board: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 9h18M9 21V9"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  brush: '<path d="M18.4 2.6a2 2 0 0 1 2.9 2.9L11 15.8 8.2 13z"/><path d="M7 14.5c-2 0-3.5 1.6-3.5 3.5 0 1.4-.7 2.5-1.5 3 3.6.6 7.5-.6 7.5-4z"/>',
  screen: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',
  pause: '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>',
  play: '<path d="M6 4l14 8-14 8z"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  eraser: '<path d="M20 20H8l-5-5a2 2 0 0 1 0-2.8L13.2 2a2 2 0 0 1 2.8 0l5 5a2 2 0 0 1 0 2.8L12 19"/><path d="M7 9l8 8"/>',
  text: '<path d="M4 6V4h16v2M12 4v16M8 20h8"/>',
  undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  hand: '<path d="M18 11V6a2 2 0 0 0-4 0v5M14 10V4a2 2 0 0 0-4 0v6M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.9-6-2.4l-3.6-3.6a2 2 0 0 1 2.8-2.8L7 15"/>',
  star: '<path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
  qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 17h4v4h-4"/>',
  archive: '<rect x="2" y="3" width="20" height="5" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8M10 12h4"/>',
  inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5.1L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.9A2 2 0 0 0 16.8 4H7.2a2 2 0 0 0-1.7 1.1z"/>'
};
const ic = n => '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">' + (ICON[n] || '') + '</svg>';

/* ---------- 共用 ---------- */
function esc(s) { return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function toast(msg, err) {
  const t = $('#toast');
  t.innerHTML = ic(err ? 'alert' : 'check') + '<span>' + esc(msg) + '</span>';
  t.className = 'show' + (err ? ' err' : '');
  clearTimeout(toast.h); toast.h = setTimeout(() => t.className = err ? 'err' : '', err ? 5000 : 2600);
}
function parseTime(t) { const m = /^(\d{4})\/(\d\d)\/(\d\d) (\d\d):(\d\d)/.exec(t || ''); return m ? new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5]) : null; }
function relTime(t) {
  const d = parseTime(t); if (!d) return '';
  const diff = (Date.now() - d.getTime()) / 60000;
  const hm = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
  if (diff < 1) return '剛剛';
  if (diff < 60) return Math.floor(diff) + ' 分鐘前';
  const today = new Date(); today.setHours(0, 0, 0, 0);
  if (d >= today) return '今天 ' + hm;
  if (d >= new Date(today.getTime() - 86400000)) return '昨天 ' + hm;
  return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + hm;
}
const AV_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316', '#6366f1', '#84cc16'];
function avatar(name, kind, size) {
  const n = String(name || '?');
  let h = 0; for (let i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) >>> 0;
  const ch = kind === 'anon' ? '?' : n.replace(/[○]/g, '').slice(0, 1) || '?';
  return '<span class="av' + (size ? ' ' + size : '') + (kind === 'teacher' ? ' teacher' : '') + '" style="background:' + AV_COLORS[h % AV_COLORS.length] + '">' + esc(kind === 'teacher' ? '師' : ch) + '</span>';
}
function safeUrl(u) { return /^https?:\/\//i.test(u || '') ? u : ''; }
function hostOf(u) { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return u; } }
function pathOf(u) { try { const x = new URL(u); const s = decodeURIComponent(x.pathname + x.search); return s === '/' ? '開啟網站' : s.slice(0, 80); } catch (e) { return ''; } }
function linkCard(u) {
  const list = String(u || '').split('\n').map(x => x.trim()).filter(Boolean);
  if (list.length > 1) return list.map(linkCard).join('');
  u = list[0] || '';
  if (!safeUrl(u)) return '';
  return '<a class="linkcard" href="' + esc(u) + '" target="_blank" rel="noopener noreferrer"><span class="lk">' + ic('link') + '</span><span class="lt"><div class="lh">' + esc(hostOf(u)) + '</div><div class="lp">' + esc(pathOf(u) || u) + '</div></span></a>';
}
function loading() { return '<div class="loading"><div class="spin"></div></div>'; }
function setTheme(t) { document.body.dataset.theme = t || 'ocean'; }
function setUrl(q) {
  try { const u = location.pathname + (q ? '?' + q : ''); history.replaceState(null, '', u); } catch (e) {}
}
function boardLink(id) { return location.origin + location.pathname + '?b=' + id; }

async function call(action, payload) {
  if (!CFG.API_URL) throw new Error('後端網址還沒設定。');
  const req = Object.assign({ action: action, token: S.token || '', student: S.me ? { sid: S.me.sid, code: S.me.code || '' } : null }, payload || {});
  let res;
  try { res = await fetch(CFG.API_URL, { method: 'POST', body: JSON.stringify(req), redirect: 'follow' }); }
  catch (e) { throw new Error('連線失敗，請檢查網路後再試一次。'); }
  let r;
  try { r = await res.json(); } catch (e) { throw new Error('伺服器回應看不懂，請稍後再試。'); }
  if (!r || !r.ok) {
    const msg = r && r.error ? r.error : '伺服器沒有回應，請再試一次。';
    if (action !== 'studentLogin' && S.me && !S.token && /登入碼|名單上找不到/.test(msg)) { S.me = null; store.set('jgp2_me', null); setTimeout(() => go('home'), 0); }
    throw new Error(msg);
  }
  return r.data;
}

/* ---------- 對話框 ---------- */
function dialog(html, cls) {
  closeDialog();
  const o = document.createElement('div');
  o.className = 'overlay' + (cls ? ' ' + cls : '');
  o.id = 'overlay';
  o.innerHTML = (cls === 'lightbox' || cls === 'qrstage' || cls === 'cvstage' || cls === 'pjstage') ? html : '<div class="dialog" role="dialog" aria-modal="true">' + html + '</div>';
  o.addEventListener('click', e => { if (e.target === o) closeDialog(); });
  document.body.appendChild(o);
  return o;
}
function closeDialog() { const o = $('#overlay'); if (o) o.remove(); }
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeDialog(); });
function confirmBox(title, text, okLabel) {
  return new Promise(resolve => {
    const o = dialog('<div class="dh"><h2>' + esc(title) + '</h2></div><div class="db"><p style="margin:0;color:var(--ink2)">' + esc(text) + '</p></div>' +
      '<div class="df"><button class="btn" data-no>取消</button><button class="btn danger solid" data-yes>' + esc(okLabel) + '</button></div>');
    $('[data-no]', o).onclick = () => { closeDialog(); resolve(false); };
    $('[data-yes]', o).onclick = () => { closeDialog(); resolve(true); };
  });
}

/* ---------- 圖片壓縮 ---------- */
function shrink(file, max, q) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.width * s)); c.height = Math.max(1, Math.round(img.height * s));
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', q).split(',')[1]);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('這張圖片讀不出來，換一張試試。')); };
    img.src = url;
  });
}
async function readImage(file) {
  if (!file) return null;
  if (!/^image\//.test(file.type)) throw new Error('只能上傳圖片檔。');
  return { full: await shrink(file, 1600, 0.82), thumb: await shrink(file, 480, 0.7) };
}

/* ---------- 頂端列 ---------- */
function renderMe() {
  const box = $('#meBox');
  if (S.token) {
    box.innerHTML = '<div class="me">' + avatar('老師', 'teacher', 'sm') + '<span>老師模式</span>' +
      '<button class="btn ghost" data-act="dash">' + ic('board') + '總儀表板</button><button class="btn ghost" data-act="logout" aria-label="老師登出">' + ic('logout') + '</button></div>';
  } else if (S.me) {
    box.innerHTML = '<div class="me">' + avatar(S.me.masked, 'student', 'sm') + '<span>' + esc(S.me.cls) + '・' + esc(S.me.masked) + '</span><button class="btn ghost" data-act="switch">換人</button></div>';
  } else box.innerHTML = '';
}
$('#logo').onclick = () => go(S.token ? 'dash' : 'home');
$('#meBox').addEventListener('click', async e => {
  const a = e.target.closest('[data-act]'); if (!a) return;
  if (a.dataset.act === 'dash') go('dash');
  if (a.dataset.act === 'switch') { S.me = null; store.set('jgp2_me', null); go('home'); }
  if (a.dataset.act === 'logout') { try { await call('logout'); } catch (err) {} S.token = ''; store.set('jgp2_token', null); toast('已登出'); go('home'); }
});

/* ---------- 路由 ---------- */
function go(view, arg) {
  stopPoll(); closeDialog();
  S.view = view; renderMe();
  if (view !== 'board' && view !== 'edit') setTheme('ocean');
  if (view === 'home') { setUrl(''); return renderHome(); }
  if (view === 'board') { S.boardId = arg; S.sig = ''; S.data = null; S.pending = null; setUrl('b=' + arg); return loadBoard(true); }
  if (view === 'dash') { setUrl(''); return renderDash(); }
  if (view === 'edit') return renderEdit(arg);
  if (view === 'history') return renderHistory();
}

/* ---------- 學生：選身分 ---------- */
function renderHome() {
  if (!S.me && !S.token) return renderPicker();
  root.innerHTML = '<main><h1 class="page-title">嗨，' + esc(S.me ? S.me.masked : '老師') + '！</h1><p class="sub">今天想去哪個版面？</p>' +
    '<div class="tiles" id="blist">' + loading() + '</div><div class="foot"><button data-act="login">老師登入</button></div></main>';
  $('[data-act=login]', root).onclick = showLogin;
  call('listBoards').then(list => {
    if (S.view !== 'home') return;
    $('#blist').innerHTML = list.length ? list.map(b =>
      '<div class="tile click" data-theme="' + esc(b.theme) + '" data-b="' + esc(b.id) + '"><div class="cover"><span class="emoji">' + esc(b.icon) + '</span>' +
      (b.needsPass ? '<span class="pill">' + ic('lock') + '要密語</span>' : '') + (b.opensAt ? '<span class="pill warn">' + ic('clock') + esc(b.opensAt) + ' 開放</span>' : '') + (b.closed ? '<span class="pill off">只能看</span>' : '') +
      '</div><div class="tb"><h3>' + esc(b.title) + '</h3><div class="desc">' + esc(b.desc) + '</div></div></div>'
    ).join('') : '<div class="empty" style="grid-column:1/-1"><span class="big">🌱</span>老師還沒有開版面喔！</div>';
    $$('[data-b]', root).forEach(el => el.onclick = () => go('board', el.dataset.b));
  }).catch(e => { $('#blist').innerHTML = '<div class="empty" style="grid-column:1/-1">' + esc(e.message) + '</div>'; });
}

function renderPicker() {
  const classes = S.cfg.classOrder || Object.keys(S.cfg.classes || {});
  root.innerHTML = '<main><div class="picker"><h1>你是誰？</h1><p class="sub" style="margin:0">先選班級，再按自己的名字。</p>' +
    (classes.length ? '<div class="cls-row">' + classes.map(c => '<button class="btn" data-cls="' + esc(c) + '">' + esc(c) + '</button>').join('') + '</div><div class="names" id="names"></div>'
      : '<div class="empty"><span class="big">📋</span>學生名單還是空的，請老師先在試算表的「學生名單」分頁填好。</div>') +
    '</div><div class="foot"><button data-act="login">老師登入</button></div></main>';
  $('[data-act=login]', root).onclick = showLogin;
  const pick = cls => {
    $$('[data-cls]', root).forEach(b => b.classList.toggle('on', b.dataset.cls === cls));
    $('#names').innerHTML = (S.cfg.classes[cls] || []).map(s =>
      '<button data-sid="' + esc(s.sid) + '" data-m="' + esc(s.masked) + '">' + avatar(s.masked, 'student', 'lg') + '<span>' + esc(s.masked) + '</span></button>').join('');
    $$('[data-sid]', root).forEach(b => b.onclick = () => askCode({ sid: b.dataset.sid, cls: cls, masked: b.dataset.m }));
  };
  $$('[data-cls]', root).forEach(b => b.onclick = () => pick(b.dataset.cls));
  if (classes.length === 1) pick(classes[0]);
}

/* ---------- 學生登入碼 ---------- */
function askCode(who) {
  const o = dialog('<div class="dh">' + avatar(who.masked, 'student') + '<h2>' + esc(who.cls) + '・' + esc(who.masked) + '</h2><button class="btn icon ghost" data-x aria-label="關閉">' + ic('x') + '</button></div>' +
    '<div class="db"><input class="inp code-inp" type="password" id="codeIn" inputmode="numeric" pattern="[0-9]*" maxlength="4" placeholder="輸入 4 位數登入碼" autocomplete="off">' +
    '<p class="sub" style="margin:8px 0 0;font-size:13px">登入碼是老師發給你的 4 個數字。這台裝置會記住你，用公用平板記得按「換人」。</p></div>' +
    '<div class="df"><button class="btn" data-x>取消</button><button class="btn primary" id="codeGo">進入</button></div>');
  $$('[data-x]', o).forEach(b => b.onclick = closeDialog);
  const inp = $('#codeIn');
  inp.addEventListener('input', () => { inp.value = inp.value.replace(/\D/g, '').slice(0, 4); });
  const goIn = async () => {
    const code = inp.value.trim();
    if (code.length !== 4) { toast('登入碼是 4 個數字。', true); return inp.focus(); }
    const btn = $('#codeGo'); btn.disabled = true;
    try {
      await call('studentLogin', { student: { sid: who.sid, code: code } });
      S.me = { sid: who.sid, cls: who.cls, masked: who.masked, code: code };
      store.set('jgp2_me', S.me);
      closeDialog();
      toast('嗨！' + S.me.masked);
      if (BOOT.b) go('board', BOOT.b); else go('home');
    } catch (e) { toast(e.message, true); btn.disabled = false; inp.value = ''; inp.focus(); }
  };
  $('#codeGo').onclick = goIn;
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') goIn(); });
  inp.focus();
}

/* ---------- 老師登入 ---------- */
function showLogin() {
  const o = dialog('<div class="dh">' + avatar('老師', 'teacher') + '<h2>老師登入</h2><button class="btn icon ghost" data-x aria-label="關閉">' + ic('x') + '</button></div>' +
    '<div class="db"><input class="inp" type="password" id="pw" placeholder="教師密碼" autocomplete="current-password">' +
    '<p class="sub" style="margin:8px 0 0;font-size:13px">這台裝置會記住 180 天。共用電腦用完請登出。</p></div>' +
    '<div class="df"><button class="btn" data-x>取消</button><button class="btn primary" id="pwGo">登入</button></div>');
  $$('[data-x]', o).forEach(b => b.onclick = closeDialog);
  const goLogin = async () => {
    const b = $('#pwGo'); b.disabled = true;
    try {
      const r = await call('login', { password: $('#pw').value });
      S.token = r.token; store.set('jgp2_token', r.token); closeDialog(); toast('登入成功'); go('dash');
    } catch (e) { toast(e.message, true); b.disabled = false; }
  };
  $('#pwGo').onclick = goLogin;
  $('#pw').addEventListener('keydown', e => { if (e.key === 'Enter') goLogin(); });
  $('#pw').focus();
}

/* ---------- 版面 ---------- */
function stopPoll() { if (S.poll) clearTimeout(S.poll); S.poll = null; }
function schedulePoll() { stopPoll(); if (S.view === 'board') S.poll = setTimeout(() => { if (document.hidden) schedulePoll(); else loadBoard(false); }, 20000); }
function busyTyping() {
  const a = document.activeElement;
  const draft = Object.keys(S.drafts).some(k => { const d = S.drafts[k]; return d && (d.body || d.link || d.image); });
  return draft || !!$('#overlay') || (a && root.contains(a) && /^(TEXTAREA|INPUT|SELECT)$/.test(a.tagName));
}

async function loadBoard(first) {
  const id = S.boardId;
  if (first) root.innerHTML = '<div class="wallpage"><main>' + loading() + '</main></div>';
  try {
    const data = await call('getBoard', { boardId: id, pass: S.passes[id] || '' });
    if (S.view !== 'board' || S.boardId !== id) return;
    const sig = JSON.stringify(data);
    if (sig !== S.sig) {
      if (!first && S.data && busyTyping()) { S.pending = { data: data, sig: sig }; const nb = $('#newBar'); if (nb) nb.classList.remove('hidden'); }
      else { S.data = data; S.sig = sig; S.pending = null; renderBoard(); }
    }
  } catch (e) {
    if (S.view !== 'board' || S.boardId !== id) return;
    if (/密語/.test(e.message)) { delete S.passes[id]; store.set('jgp2_pass', S.passes); return askPass(id, first ? '' : e.message); }
    if (/名單上找不到|登入碼|登入已過期/.test(e.message)) {
      if (/登入已過期/.test(e.message)) { S.token = ''; store.set('jgp2_token', null); }
      else { S.me = null; store.set('jgp2_me', null); }
      toast(e.message, true); return go('home');
    }
    if (first) {
      root.innerHTML = '<div class="wallpage"><main><div class="empty"><span class="big">🧭</span>' + esc(e.message) + '<div style="margin-top:14px"><button class="btn" id="backHome">' + ic('back') + '回版面列表</button></div></div></main></div>';
      $('#backHome').onclick = () => go(S.token ? 'dash' : 'home');
    } else toast(e.message, true);
  }
  schedulePoll();
}

function askPass(id, msg) {
  const o = dialog('<div class="dh"><h2>' + ic('lock') + ' 這個版面需要密語</h2></div><div class="db">' + (msg ? '<p class="sub" style="margin:0 0 8px">' + esc(msg) + '</p>' : '') +
    '<input class="inp" id="passIn" placeholder="輸入老師給的密語"></div><div class="df"><button class="btn" data-no>回列表</button><button class="btn primary" data-yes>進入</button></div>');
  $('[data-no]', o).onclick = () => go('home');
  const ok = () => { S.passes[id] = $('#passIn').value.trim(); store.set('jgp2_pass', S.passes); closeDialog(); loadBoard(true); };
  $('[data-yes]', o).onclick = ok;
  $('#passIn').addEventListener('keydown', e => { if (e.key === 'Enter') ok(); });
  $('#passIn').focus();
}

function canPost() { const d = S.data; return d.teacher || (!d.board.features.locked && d.board.features.studentPost); }
function layoutName(k) { return ({ wall: '牆面', columns: '分欄', rows: '分列', stream: '串流', timeline: '時間軸', map: '底圖' })[k] || k; }
function hasSec(k) { return k === 'columns' || k === 'rows'; }
const POST_COLORS = [['', '白色'], ['red', '紅'], ['orange', '橘'], ['yellow', '黃'], ['green', '綠'], ['teal', '青'], ['blue', '藍'], ['purple', '紫'], ['pink', '粉紅']];
function swatches(cur, act, id) {
  return '<div class="swatches">' + POST_COLORS.map(c => '<button type="button" class="sw' + (c[0] === (cur || '') ? ' on' : '') + '" data-pc="' + c[0] + '"' + (act ? ' data-act="' + act + '" data-id="' + esc(id) + '"' : '') + ' title="' + c[1] + '" aria-label="' + c[1] + '"></button>').join('') + '</div>';
}
function galleryHtml(p) {
  const im = p.images && p.images.length ? p.images : (p.thumb ? [{ thumb: p.thumb, image: p.image }] : []);
  if (!im.length) return '';
  if (im.length === 1) return '<img class="media" alt="貼文圖片" data-thumb="' + esc(im[0].thumb) + '" data-full="' + esc(im[0].image) + '">';
  return '<div class="gallery n' + Math.min(im.length, 6) + '">' + im.map((x, i) => '<img class="gimg' + (i === 0 ? ' big' : '') + '" alt="貼文圖片 ' + (i + 1) + '" data-thumb="' + esc(x.thumb) + '" data-full="' + esc(x.image) + '">').join('') + '</div>';
}

function renderBoard() {
  const d = S.data, b = d.board, T = d.teacher;
  setTheme(b.theme);
  const nComments = d.posts.reduce((n, p) => n + p.comments.length, 0);
  let h = '<div class="wallpage" data-theme="' + esc(b.theme) + '"><main>' +
    '<div id="newBar" class="newbar hidden" data-act="refresh">' + ic('sun') + '有新內容，點這裡更新</div>' +
    '<div class="bhead"><span class="bemoji">' + esc(b.icon) + '</span><div class="btxt"><h1>' + esc(b.title) + '</h1>' +
    (b.desc ? '<div class="bdesc">' + esc(b.desc) + '</div>' : '') +
    '<div class="meta-line"><span>' + ic('layout') + layoutName(b.layout) + '</span><span>' + ic('board') + d.posts.length + ' 則貼文</span><span>' + ic('chat') + nComments + ' 則留言</span>' +
    (T && b.status === '封存' ? '<span class="pill off">已封存</span>' : '') + (T ? schedPill(b) : '') + '</div></div>' +
    '<div class="tools">' + (T ? '<button class="btn sm" data-act="link">' + ic('qr') + 'QR code</button>' +
      '<button class="btn sm" data-act="newcanvas">' + ic('brush') + '開畫布</button>' +
      '<button class="btn sm" data-act="proj">' + ic('screen') + '投影</button>' +
      (b.layout !== 'map' ? '<button class="btn sm" data-act="sort">' + ic('move') + '排序</button>' : '') +
      '<button class="btn sm" data-act="settings">' + ic('gear') + '設定</button>' : '') +
    '<button class="btn sm" data-act="back">' + ic('back') + (T ? '儀表板' : '版面列表') + '</button></div></div>';
  if (!T && b.features.locked) h += '<div class="locked-bar">' + ic('lock') + (b.closed ? '這個版面已經過了關閉時間，現在只能看。' : '老師暫停了這個版面，現在只能看。') + '</div>';
  if (T && b.features.locked) h += '<div class="locked-bar">' + ic('pause') + '<span>已暫停：學生只能看，不能發文、留言、畫畫。原本的內容都還在。</span><button class="btn sm" data-act="lock" data-v="0">' + ic('play') + '恢復</button></div>';
  if (hasSec(b.layout)) {
    const secs = b.sections.length ? b.sections : [''];
    h += '<div class="' + (b.layout === 'rows' ? 'rowsec' : 'cols') + '">' + secs.map(s => {
      const list = d.posts.filter(p => p.section === s || (s === secs[0] && secs.indexOf(p.section) < 0));
      return '<div class="col"><div class="col-h"><span>' + esc(s || '貼文') + '</span><span class="n">' + list.length + '</span><span class="sp"></span>' +
        (canPost() ? '<button class="btn icon ghost" data-act="new" data-sec="' + esc(s) + '" aria-label="在這欄新增">' + ic('plus') + '</button>' : '') +
        (T && s ? '<button class="btn icon ghost" data-act="secmenu" data-sec="' + esc(s) + '" aria-label="管理這一' + secWord(b.layout) + '">' + ic('more') + '</button>' : '') + '</div>' +
        '<div class="col-b">' + (list.length ? list.map(cardHtml).join('') : '<div class="empty" style="padding:24px 6px">還沒有貼文</div>') + '</div></div>';
    }).join('') + (T ? '<div class="col addsec"><button class="btn" data-act="secadd">' + ic('plus') + '新增' + secWord(b.layout) + '</button></div>' : '') + '</div>';
  } else if (b.layout === 'map') {
    h += mapHtml(d, T);
  } else if (b.layout === 'timeline' && d.posts.length) {
    h += '<div class="tline">' + d.posts.map(p => '<div class="tl-item"><div class="tl-when">' + esc(p.when || (p.time || '').slice(0, 10)) + '</div><div class="tl-dot"></div>' + cardHtml(p) + '</div>').join('') + '</div>';
  } else if (d.posts.length) {
    h += b.layout === 'stream' ? '<div class="stream">' + d.posts.map(cardHtml).join('') + '</div>' : '<div class="masonry" id="mas">' + d.posts.map(cardHtml).join('') + '</div>';
  } else {
    h += '<div class="empty"><span class="big">' + esc(b.icon) + '</span>還沒有貼文' + (canPost() ? '，按右下角的＋開始吧！' : '') + '</div>';
  }
  h += '</main>' + (canPost() && !hasSec(b.layout) ? '<button class="fab" data-act="new" data-sec="" aria-label="新增貼文">' + ic('plus') + '</button>' : '') + '</div>';
  root.innerHTML = h;
  if (b.layout === 'map') loadMapImage(b);
  layoutMasonry();
  watchMasonry();
  loadThumbs();
  loadCanvasPreviews();
}

/** 牆面：卡片依序放進目前最短的那一欄，新的貼文排在最上面一排 */
function layoutMasonry() {
  const box = $('#mas'); if (!box) return;
  const cards = $$('#mas article.card').sort((x, y) => x.dataset.i - y.dataset.i);
  const n = Math.max(1, Math.floor((box.clientWidth + 18) / 308)) || 1;
  cards.forEach(c => box.appendChild(c));
  $$('#mas .mcol').forEach(c => c.parentNode.removeChild(c));
  const cols = [];
  for (let i = 0; i < Math.min(n, Math.max(1, cards.length)); i++) { const c = document.createElement('div'); c.className = 'mcol'; box.appendChild(c); cols.push(c); }
  cards.forEach((card, i) => {
    let target = cols[i % cols.length];
    if (box.clientWidth) target = cols.reduce((a, c) => c.offsetHeight < a.offsetHeight ? c : a, cols[0]);
    target.appendChild(card);
  });
  box.dataset.n = cols.length;
}
let masObserver = null;
function watchMasonry() {
  const box = $('#mas');
  if (masObserver) { masObserver.disconnect(); masObserver = null; }
  if (!box || typeof ResizeObserver === 'undefined') return;
  masObserver = new ResizeObserver(() => {
    const n = Math.max(1, Math.floor((box.clientWidth + 18) / 308));
    if (String(Math.min(n, Math.max(1, $$('#mas article.card').length))) !== box.dataset.n) layoutMasonry();
  });
  masObserver.observe(box);
}
window.addEventListener('resize', () => {
  const box = $('#mas'); if (!box || S.view !== 'board') return;
  const n = Math.max(1, Math.floor((box.clientWidth + 18) / 308));
  if (String(Math.min(n, Math.max(1, $$('#mas article.card').length))) !== box.dataset.n) layoutMasonry();
});

function statusPills(x) {
  return (x.status === '待審核' ? '<span class="pill warn">' + ic('clock') + '等老師核准</span>' : '') +
    (x.status === '隱藏' ? '<span class="pill off">' + ic('eyeoff') + '已隱藏，學生看不到</span>' : '');
}
function authorName(a) { return esc(a.name) + (a.kind === 'me' ? '<span class="pill accent" style="margin-left:6px">我</span>' : '') + (a.cls ? ' <span class="tm">' + esc(a.cls) + '</span>' : ''); }

function cardHtml(p) {
  const d = S.data, f = d.board.features, T = d.teacher;
  const cls = 'card' + (p.color ? ' pc-' + p.color : '') + (p.pinned ? ' pinned' : '') + (p.status === '待審核' ? ' pending' : '') + (p.status === '隱藏' ? ' hid' : '');
  let h = '<article class="' + cls + '" data-post="' + esc(p.id) + '" data-i="' + S.data.posts.indexOf(p) + '">';
  h += galleryHtml(p);
  h += '<div class="cbody"><div class="who">' + avatar(p.author.name, p.author.kind) + '<div><div class="nm">' + authorName(p.author) + '</div><div class="tm">' + relTime(p.time) + (p.edited ? '・已編輯' : '') + '</div></div><span class="sp"></span>' +
    (p.pinned ? '<span class="pill accent">' + ic('pin') + '置頂</span>' : '') + (T ? postMenu(p) : (p.mine && !f.locked ? myMenu(p) : '')) + '</div>' +
    (p.title ? '<h3>' + esc(p.title) + '</h3>' : '') + (p.body ? '<div class="txt">' + esc(p.body) + '</div>' : '') + linkCard((p.links && p.links.length ? p.links : [p.link]).join('\n')) + filesHtml(p) +
    (p.canvas ? canvasCardHtml(p.canvas) : '') + feedbackHtml(p.feedback) +
    ((p.status !== '顯示') ? '<div class="badges">' + statusPills(p) + '</div>' : '') + '</div>';
  h += '<div class="cfoot">';
  if (f.allowLike || T) h += '<button class="react' + (p.liked ? ' on' : '') + '" data-act="like" data-id="' + esc(p.id) + '"' + (p.status !== '顯示' ? ' disabled' : '') + '>' + ic('heart') + '<span>' + p.likes + '</span></button>';
  h += '<span class="react" style="cursor:default">' + ic('chat') + '<span>' + p.comments.length + '</span></span><span class="sp"></span>';
  if (T && p.status === '待審核') h += '<button class="btn sm primary" data-act="status" data-kind="post" data-id="' + esc(p.id) + '" data-s="顯示">' + ic('check') + '核准</button>';
  h += '</div>';
  const canComment = T || (f.studentComment && !f.locked && p.status === '顯示');
  if (p.comments.length || canComment) {
    h += '<div class="cmts">';
    const all = p.comments, open = S.expanded[p.id] || all.length <= 2;
    if (!open) h += '<button class="more" data-act="expand" data-id="' + esc(p.id) + '">查看全部 ' + all.length + ' 則留言</button>';
    (open ? all : all.slice(-2)).forEach(c => h += commentHtml(c));
    if (canComment) h += composerHtml(p.id);
    h += '</div>';
  }
  return h + '</article>';
}

function postMenu(p) {
  const secs = hasSec(S.data.board.layout) ? S.data.board.sections : [];
  return '<div class="menu-wrap"><button class="btn icon ghost" data-act="menu" aria-label="管理這則貼文">' + ic('more') + '</button><div class="menu hidden">' +
    (p.kind !== 'canvas' ? '<button data-act="edit" data-id="' + esc(p.id) + '">' + ic('edit') + '編輯貼文</button>' : '') +
    '<div class="lbl">貼文顏色</div>' + swatches(p.color, 'pcolor', p.id) + '<hr>' +
    '<button data-act="fb" data-id="' + esc(p.id) + '">' + ic('star') + '老師回饋</button>' +
    (p.canvas ? '<button data-act="assign" data-id="' + esc(p.canvas.id) + '">' + ic('users') + '改指派的學生</button>' : '') +
    (S.data.board.layout === 'map' && S.data.board.bg ? '<button data-act="repin" data-id="' + esc(p.id) + '">' + ic('move') + (p.pos ? '移動位置' : '釘到底圖上') + '</button>' : '') +
    '<button data-act="pin" data-id="' + esc(p.id) + '" data-v="' + (p.pinned ? '0' : '1') + '">' + ic('pin') + (p.pinned ? '取消置頂' : '置頂') + '</button>' +
    (p.status === '待審核' ? '<button data-act="status" data-kind="post" data-id="' + esc(p.id) + '" data-s="顯示">' + ic('check') + '核准</button>' : '') +
    (p.status === '隱藏' ? '<button data-act="status" data-kind="post" data-id="' + esc(p.id) + '" data-s="顯示">' + ic('eye') + '恢復顯示</button>'
      : '<button data-act="status" data-kind="post" data-id="' + esc(p.id) + '" data-s="隱藏">' + ic('eyeoff') + '先隱藏</button>') +
    (secs.length > 1 ? '<hr><div class="lbl">移到哪一' + (S.data.board.layout === 'rows' ? '列' : '欄') + '</div>' + secs.filter(s => s !== p.section).map(s => '<button data-act="move" data-id="' + esc(p.id) + '" data-sec="' + esc(s) + '">' + ic('move') + esc(s) + '</button>').join('') : '') +
    '<hr><button class="danger" data-act="remove" data-kind="post" data-id="' + esc(p.id) + '">' + ic('trash') + '移除貼文和附件</button></div></div>';
}

function myMenu(p) {
  return '<div class="menu-wrap"><button class="btn icon ghost" data-act="menu" aria-label="我的貼文">' + ic('more') + '</button><div class="menu hidden">' +
    (p.kind !== 'canvas' ? '<button data-act="edit" data-id="' + esc(p.id) + '">' + ic('edit') + '編輯貼文</button>' : '') +
    (S.data.board.layout === 'map' && S.data.board.bg && !S.data.board.features.locked ? '<button data-act="repin" data-id="' + esc(p.id) + '">' + ic('move') + (p.pos ? '移動位置' : '釘到底圖上') + '</button>' : '') +
    '<div class="lbl">貼文顏色</div>' + swatches(p.color, 'pcolor', p.id) +
    (p.kind !== 'canvas' && S.data.board.features.allowRemoveOwn ? '<hr><button class="danger" data-act="removemine" data-id="' + esc(p.id) + '">' + ic('trash') + '移除我的貼文</button>' : '') + '</div></div>';
}

function commentHtml(c) {
  const T = S.data.teacher;
  const cls = 'cmt' + (c.status === '待審核' ? ' pending' : '') + (c.status === '隱藏' ? ' hid' : '');
  let tools = '';
  if (T) {
    tools = '<div class="tools">' + (c.status === '待審核' ? '<button class="iconbtn" title="核准" data-act="status" data-kind="comment" data-id="' + esc(c.id) + '" data-s="顯示">' + ic('check') + '</button>' : '') +
      (c.status === '隱藏' ? '<button class="iconbtn" title="恢復顯示" data-act="status" data-kind="comment" data-id="' + esc(c.id) + '" data-s="顯示">' + ic('eye') + '</button>'
        : '<button class="iconbtn" title="先隱藏" data-act="status" data-kind="comment" data-id="' + esc(c.id) + '" data-s="隱藏">' + ic('eyeoff') + '</button>') +
      '<button class="iconbtn" title="移除留言和附件" data-act="remove" data-kind="comment" data-id="' + esc(c.id) + '">' + ic('trash') + '</button></div>';
  }
  return '<div class="' + cls + '" data-cmt="' + esc(c.id) + '">' + avatar(c.author.name, c.author.kind, 'sm') + '<div class="bub"><div class="ln"><b>' + authorName(c.author) + '</b><span class="tm">' + relTime(c.time) + '</span></div>' +
    (c.body ? '<div class="txt">' + esc(c.body) + '</div>' : '') +
    (c.thumb ? '<img class="thumb" alt="留言圖片" data-thumb="' + esc(c.thumb) + '" data-full="' + esc(c.image) + '">' : '') + linkCard(c.link) +
    (c.status !== '顯示' ? '<div class="badges">' + statusPills(c) + '</div>' : '') + '</div>' + tools + '</div>';
}

function composerHtml(pid) {
  const d = S.data, f = d.board.features, T = d.teacher, dr = S.drafts[pid] || {};
  return '<div class="composer" data-cform="' + esc(pid) + '">' +
    (dr.image ? '<div class="prev"><img src="data:image/jpeg;base64,' + dr.image.thumb + '" alt="預覽"><button data-act="dropimg" data-id="' + esc(pid) + '" aria-label="拿掉圖片">' + ic('x') + '</button></div>' : '') +
    '<textarea rows="1" maxlength="300" placeholder="寫留言…" data-field="body">' + esc(dr.body || '') + '</textarea>' +
    '<input class="cl' + (dr.showLink ? '' : ' hidden') + '" type="url" placeholder="貼上連結 https://…" data-field="link" value="' + esc(dr.link || '') + '">' +
    '<div class="row">' +
    ((f.allowImage || T) ? '<label class="iconbtn" title="附圖片">' + ic('image') + '<input type="file" accept="image/*" class="hidden" data-field="image"></label>' : '') +
    ((f.allowLink || T) ? '<button class="iconbtn" title="附連結" data-act="showlink" data-id="' + esc(pid) + '">' + ic('link') + '</button>' : '') +
    '<span class="sp"></span><button class="send" data-act="send" data-id="' + esc(pid) + '" aria-label="送出留言">' + ic('send') + '</button></div></div>';
}

function draft(id) { return (S.drafts[id] = S.drafts[id] || {}); }

async function reloadNow() {
  try {
    const data = await call('getBoard', { boardId: S.boardId, pass: S.passes[S.boardId] || '' });
    if (S.view !== 'board') return;
    S.data = data; S.sig = JSON.stringify(data); S.pending = null; renderBoard();
  } catch (e) { toast(e.message, true); }
}
async function teacherAct(action, payload, okMsg) {
  try { await call(action, payload); if (okMsg) toast(okMsg); await reloadNow(); } catch (e) { toast(e.message, true); }
}

root.addEventListener('click', async e => {
  if (S.view !== 'board' || !S.data) return;
  const img = e.target.closest('img[data-thumb]');
  if (img) return showFull(img.dataset.full || img.dataset.thumb);
  const mb = e.target.closest('#mapBox');
  if (mb && S.placing && !e.target.closest('.pin')) {
    const r = mb.getBoundingClientRect();
    const pos = { x: r.width ? (e.clientX - r.left) / r.width * 100 : 50, y: r.height ? (e.clientY - r.top) / r.height * 100 : 50 };
    const pid = S.placing; S.placing = ''; mb.classList.remove('placing');
    return teacherAct('setPostPos', { postId: pid, pos: pos, pass: S.passes[S.data.board.id] || '' }, '釘好了');
  }
  const a = e.target.closest('[data-act]');
  if (!e.target.closest('.menu-wrap')) $$('.menu', root).forEach(m => m.classList.add('hidden'));
  if (!a) return;
  const act = a.dataset.act, id = a.dataset.id, d = S.data, pass = S.passes[d.board.id] || '';
  if (act === 'menu') { const m = a.nextElementSibling; const was = m.classList.contains('hidden'); $$('.menu', root).forEach(x => x.classList.add('hidden')); if (was) { m.classList.remove('hidden'); placeMenu(a, m); } return; }
  if (act === 'refresh' && S.pending) { S.data = S.pending.data; S.sig = S.pending.sig; S.pending = null; return renderBoard(); }
  if (act === 'back') return go(d.teacher ? 'dash' : 'home');
  if (act === 'settings') return go('edit', d.board.id);
  if (act === 'link') return showLink(d.board.id, d.board.title);
  if (act === 'lock') return teacherAct('setLocked', { boardId: d.board.id, locked: a.dataset.v === '1' }, a.dataset.v === '1' ? '已暫停，學生只能看' : '已恢復，學生可以發文和留言');
  if (act === 'newcanvas') return newCanvases();
  if (act === 'proj') return openProjector();
  if (act === 'sort') return openSorter();
  if (act === 'secadd') return sectionAdd(d.board);
  if (act === 'repin') { S.placing = id; const mbx = $('#mapBox'); if (mbx) { mbx.classList.add('placing'); if (mbx.scrollIntoView) mbx.scrollIntoView({ block: 'center' }); } return toast('點底圖上的位置，把這則貼文釘上去'); }
  if (act === 'unpin') return teacherAct('setPostPos', { postId: id, pos: null, pass: pass }, '已從底圖拿下來');
  if (act === 'gopin') { const c = $('[data-post="' + id + '"]'); if (c) { if (c.scrollIntoView) c.scrollIntoView({ block: 'center' }); c.classList.add('flash'); setTimeout(() => c.classList.remove('flash'), 1600); } return; }
  if (act === 'secmenu') return sectionMenu(d.board, a.dataset.sec);
  if (act === 'removemine') {
    const ok = await confirmBox('移除你的貼文？', '貼文和底下的留言會從版面上消失，圖片和檔案也一起拿掉。', '移除');
    if (ok) return teacherAct('removeMyPost', { postId: id, pass: pass }, '已移除');
    return;
  }
  if (act === 'edit') { const ep = d.posts.find(x => x.id === id); if (ep) composer(ep.section || '', ep); return; }
  if (act === 'dl') return downloadFile(a.dataset.pid, id, a);
  if (act === 'pcolor') return teacherAct('setPostColor', { postId: id, color: a.dataset.pc, pass: pass }, '已換顏色');
  if (act === 'canvas') return openCanvas(id);
  if (act === 'assign') return assignCanvas(id);
  if (act === 'fb') return editFeedback(id);
  if (act === 'new') return composer(a.dataset.sec || '');
  if (act === 'expand') { S.expanded[id] = true; return renderBoard(); }
  if (act === 'showlink') { draft(id).showLink = true; const inp = $('[data-cform="' + id + '"] [data-field=link]', root); inp.classList.remove('hidden'); inp.focus(); return; }
  if (act === 'dropimg') { draft(id).image = null; return renderBoard(); }
  if (act === 'like') {
    a.disabled = true;
    try { const r = await call('toggleLike', { postId: id, pass: pass }); a.classList.toggle('on', r.liked); $('span', a).textContent = r.likes; S.sig = ''; }
    catch (err) { toast(err.message, true); }
    a.disabled = false; return;
  }
  if (act === 'pin') return teacherAct('setPin', { postId: id, pinned: a.dataset.v === '1' }, a.dataset.v === '1' ? '已置頂' : '已取消置頂');
  if (act === 'status') return teacherAct('setStatus', { kind: a.dataset.kind, id: id, status: a.dataset.s }, a.dataset.s === '隱藏' ? '已隱藏，學生看不到' : '已顯示');
  if (act === 'move') return teacherAct('movePost', { postId: id, section: a.dataset.sec }, '已移到「' + a.dataset.sec + '」');
  if (act === 'remove') {
    const isPost = a.dataset.kind === 'post';
    const ok = await confirmBox(isPost ? '移除這則貼文？' : '移除這則留言？',
      (isPost ? '貼文和底下所有留言都會從版面上消失，' : '留言會從版面上消失，') + '附件會移到你雲端硬碟的垃圾桶，30 天內可以從垃圾桶救回來。試算表會留一筆「已移除」的紀錄。', '移除');
    if (ok) return teacherAct('removeItem', { kind: a.dataset.kind, id: id }, '已移除');
    return;
  }
  if (act === 'send') {
    const form = a.closest('[data-cform]'), dr = draft(id);
    const body = $('[data-field=body]', form).value, link = $('[data-field=link]', form).value.trim();
    a.disabled = true;
    try {
      const r = await call('addComment', { postId: id, body: body, link: link, image: dr.image || null, pass: pass });
      delete S.drafts[id]; S.expanded[id] = true;
      toast(r.pending ? '送出了！老師核准後同學就看得到。' : '留言送出了！');
      await reloadNow();
    } catch (err) { toast(err.message, true); a.disabled = false; }
  }
});
root.addEventListener('input', e => {
  const form = e.target.closest('[data-cform]'); if (!form) return;
  const f = e.target.dataset.field;
  if (f === 'body' || f === 'link') draft(form.dataset.cform)[f] = e.target.value;
  if (e.target.tagName === 'TEXTAREA') { e.target.style.height = 'auto'; e.target.style.height = Math.min(140, e.target.scrollHeight) + 'px'; }
});
root.addEventListener('change', async e => {
  const form = e.target.closest('[data-cform]');
  if (!form || e.target.dataset.field !== 'image') return;
  try { toast('圖片處理中…'); draft(form.dataset.cform).image = await readImage(e.target.files[0]); renderBoard(); }
  catch (err) { toast(err.message, true); }
});

async function loadThumbs() {
  const want = [];
  $$('img[data-thumb]', root).forEach(el => {
    const id = el.dataset.thumb;
    if (S.imgs[id]) { el.src = S.imgs[id]; el.classList.add('loaded'); }
    else if (!S.loadingImgs[id] && want.indexOf(id) < 0) want.push(id);
  });
  for (let i = 0; i < want.length; i += 12) {
    const ids = want.slice(i, i + 12);
    ids.forEach(id => S.loadingImgs[id] = 1);
    try {
      const got = await call('getImages', { boardId: S.boardId, ids: ids, pass: S.passes[S.boardId] || '' });
      Object.keys(got).forEach(id => { if (got[id]) S.imgs[id] = got[id]; });
    } catch (e) { /* 圖片載不到就留灰底 */ }
    ids.forEach(id => delete S.loadingImgs[id]);
    $$('img[data-thumb]', root).forEach(el => { if (S.imgs[el.dataset.thumb]) { el.src = S.imgs[el.dataset.thumb]; el.classList.add('loaded'); } });
  }
}

async function showFull(id) {
  const o = dialog('<button class="btn icon x" aria-label="關閉">' + ic('x') + '</button><div class="spin"></div>', 'lightbox');
  $('.x', o).onclick = closeDialog;
  try {
    if (!S.imgs[id]) { const got = await call('getImages', { boardId: S.boardId, ids: [id], pass: S.passes[S.boardId] || '' }); if (got[id]) S.imgs[id] = got[id]; }
    if (!S.imgs[id]) throw new Error('這張圖片目前讀不到。');
    if ($('#overlay') !== o) return;
    $('.spin', o).outerHTML = '<img src="' + S.imgs[id] + '" alt="原圖">';
  } catch (e) { closeDialog(); toast(e.message, true); }
}

const FILE_ACCEPT = '.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.odt,.odp,.ods,.txt';
const FILE_MAX = 10 * 1024 * 1024;
function fileSize(n) { return n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; }
function filesHtml(p) {
  if (!p.files || !p.files.length) return '';
  return '<div class="files">' + p.files.map(f => '<button type="button" class="fchip" data-act="dl" data-pid="' + esc(p.id) + '" data-id="' + esc(f.id) + '"><span class="fi ext-' + esc(f.ext) + '">' + esc((f.ext || '').toUpperCase()) + '</span><span class="fn">' + esc(f.name) + '</span><span class="fs">' + fileSize(f.size) + '</span>' + ic('download') + '</button>').join('') + '</div>';
}
function readFileB64(file) {
  return new Promise((res, rej) => {
    if (file.size > FILE_MAX) return rej(new Error('「' + file.name + '」超過 10 MB，請換小一點的檔案。'));
    const r = new FileReader();
    r.onload = () => res({ name: file.name, size: file.size, data: String(r.result).split(',')[1] || '' });
    r.onerror = () => rej(new Error('檔案讀不到，請重新選一次。'));
    r.readAsDataURL(file);
  });
}
async function downloadFile(pid, fid, btn) {
  if (btn) btn.disabled = true;
  toast('檔案下載中…');
  try {
    const r = await call('getFile', { postId: pid, fileId: fid, pass: S.passes[S.boardId] || '' });
    const bin = atob(r.data), arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([arr], { type: r.mime }));
    a.download = r.name; document.body.appendChild(a); a.click(); a.remove();
    toast('已下載「' + r.name + '」');
  } catch (e) { toast(e.message, true); }
  if (btn) btn.disabled = false;
}

function composer(section, edit) {
  const d = S.data, f = d.board.features, T = d.teacher;
  const secs = !edit && hasSec(d.board.layout) ? d.board.sections : [];
  const MAXI = 6, MAXL = 5, MAXF = 3;
  const images = [], files = [], dropImg = [], dropFile = [];
  const oldImgs = edit ? (edit.images || []).slice() : [], oldFiles = edit ? (edit.files || []).slice() : [];
  let color = edit ? (edit.color || '') : '';
  const word = d.board.layout === 'rows' ? '列' : '欄';
  const canImg = f.allowImage || T, canLink = f.allowLink || T, canFile = f.allowFile || T;
  const oldLinks = edit ? (edit.links && edit.links.length ? edit.links : (edit.link ? [edit.link] : [])) : [];
  const linkInp = v => '<input class="inp lnk" type="url" placeholder="連結 https://…（可不填）" value="' + esc(v || '') + '">';
  const o = dialog('<div class="dh"><h2>' + (edit ? '編輯貼文' : '新增貼文') + '</h2><button class="btn icon ghost" data-x aria-label="關閉">' + ic('x') + '</button></div><div class="db">' +
    (secs.length ? '<div class="field"><label>放在哪一' + word + '</label><div class="seg" id="cpSec">' + secs.map(s => '<button data-s="' + esc(s) + '" class="' + (s === (section || secs[0]) ? 'on' : '') + '">' + esc(s) + '</button>').join('') + '</div></div>' : '') +
    (d.board.layout === 'timeline' ? '<div class="field"><label for="cpWhen">時間點（可不填）</label><input class="inp" id="cpWhen" maxlength="30" placeholder="例如：1901 年、第 3 天、上午 10 點" value="' + esc(edit ? (edit.when || '') : '') + '"></div>' : '') +
    (d.board.layout === 'map' && d.board.bg ? '<div class="field"><label>釘在底圖哪裡？（點一下圖；可不釘）</label><div class="cpmap" id="cpMap"><img alt="底圖" src="' + (S.imgs['bg_' + d.board.id] || '') + '"><span class="pin mine hidden" id="cpPin"></span></div></div>' : '') +
    '<div class="field"><input class="inp" id="cpTitle" maxlength="60" placeholder="標題" style="font-weight:700;font-size:17px" value="' + esc(edit ? edit.title : '') + '"></div>' +
    '<div class="field"><textarea class="inp" id="cpBody" maxlength="1000" rows="5" placeholder="想說什麼？">' + esc(edit ? edit.body : '') + '</textarea></div>' +
    (canImg ? '<div class="field"><div class="pics" id="cpPics"></div><label class="drop" id="cpDrop">' + ic('image') + '<span>選圖片（可一次選多張，最多 ' + MAXI + ' 張）</span><input type="file" id="cpImg" accept="image/*" multiple class="hidden"></label></div>' : '') +
    (canFile ? '<div class="field"><div id="cpFiles"></div><label class="drop sm" id="cpFDrop">' + ic('doc') + '<span>附檔案（PDF、Word、簡報、Excel，最多 ' + MAXF + ' 個，每個 10 MB 內）</span><input type="file" id="cpFile" accept="' + FILE_ACCEPT + '" multiple class="hidden"></label></div>' : '') +
    (canLink ? '<div class="field" id="cpLinks">' + (oldLinks.length ? oldLinks.map(linkInp).join('') : linkInp('')) + '</div><button type="button" class="btn sm ghost" id="cpMoreLink">' + ic('plus') + '再加一個連結</button>' : '') +
    '<div class="field" style="margin-top:12px"><label>貼文顏色</label><div id="cpColor">' + swatches(color, '', '') + '</div></div>' +
    '<div class="upbar hidden" id="cpProg"><i></i><span></span></div>' +
    '</div><div class="df"><button class="btn" data-x>取消</button><button class="btn primary" id="cpGo">' + ic(edit ? 'check' : 'send') + (edit ? '儲存' : '貼上去') + '</button></div>');
  $$('[data-x]', o).forEach(b => b.onclick = closeDialog);
  let pos = edit && edit.pos ? edit.pos : null;
  const cpMap = $('#cpMap', o);
  const drawPin = () => { const pin = $('#cpPin', o); if (!pin) return; pin.classList.toggle('hidden', !pos); if (pos) { pin.style.left = pos.x + '%'; pin.style.top = pos.y + '%'; } };
  if (cpMap) {
    cpMap.onclick = ev => { const r = cpMap.getBoundingClientRect(); pos = { x: r.width ? (ev.clientX - r.left) / r.width * 100 : 50, y: r.height ? (ev.clientY - r.top) / r.height * 100 : 50 }; drawPin(); };
    drawPin();
  }
  $$('#cpSec button', o).forEach(b => b.onclick = () => $$('#cpSec button', o).forEach(x => x.classList.toggle('on', x === b)));
  $$('#cpColor .sw', o).forEach(b => b.onclick = () => { color = b.dataset.pc; $$('#cpColor .sw', o).forEach(x => x.classList.toggle('on', x === b)); });
  const nImg = () => oldImgs.length + images.length, nFile = () => oldFiles.length + files.length;
  const drawPics = () => {
    const box = $('#cpPics', o); if (!box) return;
    box.innerHTML = oldImgs.map((im, i) => '<div class="pic"><img src="' + (S.imgs[im.thumb] || '') + '" alt="原本的圖 ' + (i + 1) + '"><button type="button" data-dropold="' + i + '" aria-label="拿掉這張">' + ic('x') + '</button></div>').join('') +
      images.map((im, i) => '<div class="pic"><img src="data:image/jpeg;base64,' + im.thumb + '" alt="預覽 ' + (i + 1) + '"><button type="button" data-drop="' + i + '" aria-label="拿掉這張">' + ic('x') + '</button></div>').join('');
    $$('[data-drop]', box).forEach(b => b.onclick = () => { images.splice(Number(b.dataset.drop), 1); drawPics(); });
    $$('[data-dropold]', box).forEach(b => b.onclick = () => { dropImg.push(oldImgs.splice(Number(b.dataset.dropold), 1)[0]); drawPics(); });
    $('#cpDrop', o).classList.toggle('hidden', nImg() >= MAXI);
  };
  const drawFiles = () => {
    const box = $('#cpFiles', o); if (!box) return;
    box.innerHTML = oldFiles.map((x, i) => '<div class="fline"><span class="fi ext-' + esc(x.ext) + '">' + esc(x.ext.toUpperCase()) + '</span><span class="fn">' + esc(x.name) + '</span><button type="button" class="iconbtn" data-fold="' + i + '" aria-label="拿掉這個檔案">' + ic('x') + '</button></div>').join('') +
      files.map((x, i) => '<div class="fline"><span class="fi">' + esc((x.name.split('.').pop() || '').toUpperCase()) + '</span><span class="fn">' + esc(x.name) + '</span><span class="fs">' + fileSize(x.size) + '</span><button type="button" class="iconbtn" data-fnew="' + i + '" aria-label="拿掉這個檔案">' + ic('x') + '</button></div>').join('');
    $$('[data-fnew]', box).forEach(b => b.onclick = () => { files.splice(Number(b.dataset.fnew), 1); drawFiles(); });
    $$('[data-fold]', box).forEach(b => b.onclick = () => { dropFile.push(oldFiles.splice(Number(b.dataset.fold), 1)[0]); drawFiles(); });
    $('#cpFDrop', o).classList.toggle('hidden', nFile() >= MAXF);
  };
  drawPics(); drawFiles();
  const fi = $('#cpImg', o);
  if (fi) fi.onchange = async () => {
    const list = Array.from(fi.files || []);
    if (nImg() + list.length > MAXI) toast('一則貼文最多 ' + MAXI + ' 張，多的先不放。', true);
    for (const file of list.slice(0, MAXI - nImg())) {
      try { images.push(await readImage(file)); drawPics(); } catch (err) { toast(err.message, true); }
    }
    fi.value = '';
  };
  const ff = $('#cpFile', o);
  if (ff) ff.onchange = async () => {
    const list = Array.from(ff.files || []);
    if (nFile() + list.length > MAXF) toast('一則貼文最多 ' + MAXF + ' 個檔案，多的先不放。', true);
    for (const file of list.slice(0, MAXF - nFile())) {
      if (!/\.(pdf|docx?|pptx?|xlsx?|od[tps]|txt)$/i.test(file.name)) { toast('「' + file.name + '」不是 PDF、Word、簡報或 Excel。', true); continue; }
      try { files.push(await readFileB64(file)); drawFiles(); } catch (err) { toast(err.message, true); }
    }
    ff.value = '';
  };
  const more = $('#cpMoreLink', o);
  if (more) {
    if ($$('#cpLinks .lnk', o).length >= MAXL) more.classList.add('hidden');
    more.onclick = () => {
      const n = $$('#cpLinks .lnk', o).length;
      if (n >= MAXL) return toast('一則貼文最多 ' + MAXL + ' 個連結', true);
      $('#cpLinks', o).insertAdjacentHTML('beforeend', linkInp(''));
      $$('#cpLinks .lnk', o)[n].focus();
      if (n + 1 >= MAXL) more.classList.add('hidden');
    };
  }
  const prog = (i, n, what) => { const bar = $('#cpProg', o); if (!bar) return; bar.classList.remove('hidden'); $('i', bar).style.width = Math.round(i / n * 100) + '%'; $('span', bar).textContent = '上傳' + what + ' ' + i + ' / ' + n; };
  $('#cpGo', o).onclick = async ev => {
    const btn = ev.currentTarget; btn.disabled = true;
    const on = $('#cpSec button.on', o);
    const links = $$('#cpLinks .lnk', o).map(x => x.value.trim()).filter(Boolean);
    const pass = S.passes[d.board.id] || '';
    const title = $('#cpTitle', o).value, body = $('#cpBody', o).value;
    const placeArgs = () => { const x = {}; if ($('#cpWhen', o)) x.when = $('#cpWhen', o).value.trim(); if (cpMap) x.pos = pos; return x; };
    let pid, pending = false, rest = images.slice();
    try {
      if (edit) {
        const r = await call('editPost', Object.assign({ postId: edit.id, title: title, body: body, links: links, color: color, pass: pass }, placeArgs()));
        pid = edit.id; pending = r.pending;
        for (const im of dropImg) await call('removePostMedia', { postId: pid, kind: 'image', id: im.thumb, pass: pass });
        for (const x of dropFile) await call('removePostMedia', { postId: pid, kind: 'file', id: x.id, pass: pass });
      } else {
        if (!title.trim() && !body.trim() && !links.length && !images.length && files.length) throw new Error('有附檔案的話，請寫個標題或一句說明。');
        if (images.length) prog(0, images.length, '圖片');
        const r = await call('createPost', Object.assign({ boardId: d.board.id, pass: pass, section: on ? on.dataset.s : '', title: title, body: body, links: links, color: color, image: images[0] || null }, placeArgs()));
        pid = r.id; pending = r.pending; rest = images.slice(1);
      }
    } catch (err) { toast(err.message, true); btn.disabled = false; return; }
    let failed = 0;
    const total = images.length;
    for (let i = 0; i < rest.length; i++) {
      prog(total - rest.length + i, total, '圖片');
      try { await call('addPostImage', { postId: pid, image: rest[i], pass: pass }); } catch (err) { failed++; }
    }
    for (let i = 0; i < files.length; i++) {
      prog(i, files.length, '檔案');
      try { await call('addPostFile', { postId: pid, file: { name: files[i].name, data: files[i].data }, pass: pass }); } catch (err) { failed++; toast(err.message, true); }
    }
    closeDialog();
    toast(failed ? '貼文存好了，但有 ' + failed + ' 個圖片或檔案沒傳上去，可以再編輯補上。' : (pending ? '送出了！老師核准後同學就看得到。' : (edit ? '貼文改好了！' : '貼文送出了！')), !!failed);
    await reloadNow();
  };
  $('#cpTitle', o).focus();
}

/* ---------- v2.5：匯出 PDF（瀏覽器列印存成 PDF） ---------- */
function pdfDialog(boardId) {
  const o = dialog('<div class="dh"><h2>' + ic('pdf') + ' 匯出 PDF</h2><button class="btn icon ghost" data-x aria-label="關閉">' + ic('x') + '</button></div><div class="db">' +
    '<label class="switch-row"><span>放進留言</span><span class="switch"><input type="checkbox" id="pdfCm" checked><i></i></span></label>' +
    '<label class="switch-row"><span>放進圖片</span><span class="switch"><input type="checkbox" id="pdfImg" checked><i></i></span></label>' +
    '<label class="switch-row"><span>顯示學生姓名</span><span class="switch"><input type="checkbox" id="pdfName" checked><i></i></span></label>' +
    '<p class="hint">按「產生」後會跳出列印視窗，目的地選「儲存為 PDF」。只會放已顯示的貼文和留言。</p></div>' +
    '<div class="df"><button class="btn" data-x>取消</button><button class="btn primary" id="pdfGo">' + ic('pdf') + '產生</button></div>');
  $$('[data-x]', o).forEach(x => x.onclick = closeDialog);
  $('#pdfGo', o).onclick = async ev => {
    ev.currentTarget.disabled = true;
    const opt = { comments: $('#pdfCm', o).checked, images: $('#pdfImg', o).checked, names: $('#pdfName', o).checked };
    closeDialog();
    await exportPdf(opt, boardId);
  };
}
async function exportPdf(opt, boardId) {
  let d = S.data;
  if (boardId && (!d || d.board.id !== boardId)) {
    toast('讀取版面中…');
    try { d = await call('getBoard', { boardId: boardId, pass: S.passes[boardId] || '' }); } catch (e) { return toast(e.message, true); }
  }
  const b = d.board;
  const posts = d.posts.filter(p => p.status === '顯示');
  if (!posts.length) return toast('還沒有可以匯出的貼文', true);
  if (opt.images) {
    const want = [];
    posts.forEach(p => (p.images || []).forEach(x => { if (!S.imgs[x.thumb] && want.indexOf(x.thumb) < 0) want.push(x.thumb); }));
    if (want.length) toast('整理圖片中…');
    for (let i = 0; i < want.length; i += 12) {
      try { const got = await call('getImages', { boardId: b.id, ids: want.slice(i, i + 12), pass: S.passes[b.id] || '' }); Object.keys(got).forEach(k => { if (got[k]) S.imgs[k] = got[k]; }); } catch (e) { /* 讀不到的圖就略過 */ }
    }
  }
  const who = a => a.kind === 'teacher' ? '老師' : (opt.names ? esc(a.name) + (a.cls ? '（' + esc(a.cls) + '）' : '') : '學生');
  const post = p => {
    let h = '<div class="pp' + (p.color ? ' pc-' + p.color : '') + '"><div class="pm">' + who(p.author) + '・' + esc(p.time.slice(0, 16)) + (p.edited ? '・已編輯' : '') + (p.when ? '・' + esc(p.when) : '') + '</div>' +
      (p.title ? '<h3>' + esc(p.title) + '</h3>' : '') + (p.body ? '<div class="pb">' + esc(p.body) + '</div>' : '');
    const links = p.links && p.links.length ? p.links : (p.link ? [p.link] : []);
    if (links.length) h += '<div class="pl">' + links.map(esc).join('<br>') + '</div>';
    if (opt.images) {
      const ims = (p.images || []).map(x => S.imgs[x.thumb]).filter(Boolean);
      if (p.canvas) { const cv = $('[data-post="' + p.id + '"] canvas'); try { if (cv) ims.push(cv.toDataURL('image/jpeg', .85)); } catch (e) { /* 略過 */ } }
      if (ims.length) h += '<div class="pi n' + Math.min(ims.length, 3) + '">' + ims.map(u => '<img src="' + u + '" alt="">').join('') + '</div>';
    }
    if (p.files && p.files.length) h += '<div class="pf">附件：' + p.files.map(f => esc(f.name)).join('、') + '</div>';
    if (p.feedback) { const st = STICKERS.find(x => x.key === p.feedback.s); h += '<div class="pfb">老師回饋：' + (st ? st.emoji + ' ' + esc(st.label) : '') + (st && p.feedback.t ? '，' : '') + esc(p.feedback.t || '') + '</div>'; }
    if (opt.comments) {
      const cm = p.comments.filter(c => c.status === '顯示');
      if (cm.length) h += '<div class="pc">' + cm.map(c => '<div><b>' + who(c.author) + '：</b>' + esc(c.body) + (c.link ? ' ' + esc(c.link) : '') + '</div>').join('') + '</div>';
    }
    return h + '</div>';
  };
  const today = new Date();
  let html = '<div class="ph"><div class="pt">' + esc(b.icon) + ' ' + esc(b.title) + '</div>' + (b.desc ? '<div class="pd">' + esc(b.desc) + '</div>' : '') +
    '<div class="pm">' + today.getFullYear() + '/' + (today.getMonth() + 1) + '/' + today.getDate() + ' 匯出・' + posts.length + ' 則貼文</div></div>';
  if (hasSec(b.layout) && b.sections.length) {
    b.sections.forEach((sc, i) => {
      const list = posts.filter(p => p.section === sc || (i === 0 && b.sections.indexOf(p.section) < 0));
      if (list.length) html += '<h2 class="psec">' + esc(sc) + '</h2>' + list.map(post).join('');
    });
  } else html += posts.map(post).join('');
  let area = $('#printArea');
  if (!area) { area = document.createElement('div'); area.id = 'printArea'; document.body.appendChild(area); }
  area.innerHTML = html;
  document.body.classList.add('printing');
  const done = () => { document.body.classList.remove('printing'); window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  await new Promise(r => setTimeout(r, 300));
  try { window.print(); } catch (e) { toast('這台裝置不能直接列印，請改用電腦。', true); }
  setTimeout(done, 60000);
}

/* ---------- v2.4：老師手動排序 ---------- */
function openSorter() {
  const d = S.data, b = d.board;
  const secs = hasSec(b.layout) && b.sections.length ? b.sections : [''];
  const word = b.layout === 'rows' ? '列' : '欄';
  const groups = secs.map(sc => d.posts.filter(p => !p.pinned && (p.section === sc || (sc === secs[0] && secs.indexOf(p.section) < 0))));
  const pinned = d.posts.filter(p => p.pinned);
  const label = p => esc(p.title || (p.body || '').slice(0, 24) || (p.images && p.images.length ? '（圖片）' : '（連結）'));
  const row = p => '<li class="srt" data-id="' + esc(p.id) + '"><span class="grip" aria-hidden="true">⋮⋮</span><span class="st">' + label(p) + '</span><span class="sa">' + esc(p.author.name) + '</span>' +
    '<button type="button" class="iconbtn" data-up aria-label="往上">▲</button><button type="button" class="iconbtn" data-down aria-label="往下">▼</button></li>';
  const o = dialog('<div class="dh"><h2>' + ic('move') + ' 排序</h2><button class="btn icon ghost" data-x aria-label="關閉">' + ic('x') + '</button></div><div class="db">' +
    '<p class="sub" style="margin:0 0 10px">按住左邊的 ⋮⋮ 拖曳，或按 ▲▼ 移動。' + (secs.length > 1 ? '可以拖到別的' + word + '。' : '') + '儲存後版面會改成「手動排序」。' + (pinned.length ? '置頂的貼文固定在最前面，不在這裡排。' : '') + '</p>' +
    secs.map((sc, i) => (secs.length > 1 || sc ? '<div class="sh">' + esc(sc || '貼文') + '</div>' : '') + '<ul class="sortlist" data-sec="' + esc(sc) + '">' + groups[i].map(row).join('') + '</ul>').join('') +
    '</div><div class="df"><button class="btn" data-x>取消</button><button class="btn primary" id="srtGo">' + ic('check') + '儲存順序</button></div>');
  $$('[data-x]', o).forEach(x => x.onclick = closeDialog);
  o.addEventListener('click', e => {
    const up = e.target.closest('[data-up]'), down = e.target.closest('[data-down]');
    if (!up && !down) return;
    const li = e.target.closest('li');
    if (up && li.previousElementSibling) li.parentNode.insertBefore(li, li.previousElementSibling);
    if (down && li.nextElementSibling) li.parentNode.insertBefore(li.nextElementSibling, li);
  });
  if (window.Sortable) $$('.sortlist', o).forEach(ul => window.Sortable.create(ul, { group: 'posts', handle: '.grip', animation: 150, ghostClass: 'ghost' }));
  $('#srtGo', o).onclick = async ev => {
    ev.currentTarget.disabled = true;
    const order = pinned.map(p => ({ id: p.id, section: p.section }));
    $$('.sortlist', o).forEach(ul => $$('li', ul).forEach(li => order.push({ id: li.dataset.id, section: ul.dataset.sec })));
    closeDialog();
    await teacherAct('reorderPosts', { boardId: b.id, order: order }, '順序存好了');
  };
}

function qrSvg(text) {
  if (typeof qrcode !== 'function') return '';
  try { const q = qrcode(0, 'M'); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 8, margin: 2, scalable: true }); }
  catch (e) { return ''; }
}
function showLink(id, title) {
  const url = boardLink(id), svg = qrSvg(url);
  const o = dialog('<div class="dh"><h2>' + ic('qr') + ' 學生掃碼進入</h2><button class="btn icon ghost" data-x aria-label="關閉">' + ic('x') + '</button></div><div class="db">' +
    (title ? '<p style="margin:0 0 8px;font-weight:700">' + esc(title) + '</p>' : '') +
    (svg ? '<div class="qrbox">' + svg + '</div>' : '<p class="sub">QR code 沒有載入，請改用下面的連結。</p>') +
    '<p class="sub" style="margin:10px 0">學生用相機掃描，選好自己的名字、輸入登入碼，就會直接進到這個版面。</p>' +
    '<input class="inp" id="lnk" readonly value="' + esc(url) + '"></div><div class="df">' +
    (svg ? '<button class="btn" id="qrBig">' + ic('qr') + '放大投影</button>' : '') + '<button class="btn primary" id="lnkCopy">複製連結</button></div>');
  $$('[data-x]', o).forEach(b => b.onclick = closeDialog);
  $('#lnkCopy', o).onclick = async () => {
    const i = $('#lnk', o); i.select();
    try { await navigator.clipboard.writeText(url); toast('已複製'); }
    catch (e) { let ok = false; try { ok = document.execCommand('copy'); } catch (x) {} toast(ok ? '已複製' : '請長按網址自己複製', !ok); }
  };
  if (svg) $('#qrBig', o).onclick = () => showQrStage(svg, title);
}
function showQrStage(svg, title) {
  const o = dialog('<div class="qrstage-in"><h1>' + esc(title || '莒優留言牆') + '</h1><div class="qrbig">' + svg + '</div><p>拿平板相機掃我，選名字、輸入登入碼</p>' +
    '<button class="btn" data-x>' + ic('x') + '關閉</button></div>', 'qrstage');
  const done = () => { if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {}); closeDialog(); };
  $('[data-x]', o).onclick = done;
  o.onclick = e => { if (e.target === o) done(); };
  if (o.requestFullscreen) o.requestFullscreen().catch(() => {});
}

/* ---------- 老師：一鍵封存／還原 ---------- */
async function setBoardStatus(id, status) {
  if (status === '封存' && !(await confirmBox('封存這個版面？', '封存後學生看不到、也進不去。貼文、留言、附件都還在，隨時可以在儀表板下方按「還原」。', '封存'))) return;
  try {
    const b = await call('getBoardSettings', { boardId: id });
    await call('saveBoard', { board: { id: b.id, title: b.title, desc: b.desc, icon: b.icon, layout: b.layout, sectionsText: b.sectionsText,
      sort: b.sort, theme: b.theme, features: b.features, pass: b.pass, status: status, openAt: b.openAt || '', closeAt: b.closeAt || '' } });
    toast(status === '封存' ? '已封存，資料都還在' : '已還原，學生看得到了');
    if (S.view === 'dash') renderDash();
  } catch (e) { toast(e.message, true); }
}

function csvText(rows) { return '\ufeff' + rows.map(r => r.map(v => '"' + String(v === undefined || v === null ? '' : v).replace(/"/g, '""') + '"').join(',')).join('\r\n'); }
function saveFile(name, text) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  a.download = name; document.body.appendChild(a); a.click(); a.remove();
}
async function downloadCsv(id) {
  try { const r = await call('exportBoard', { boardId: id }); saveFile(r.title + '_' + new Date().toISOString().slice(0, 10) + '.csv', csvText(r.rows)); toast('已下載 CSV'); }
  catch (e) { toast(e.message, true); }
}


/* ---------- v2.2：定時、複製、回饋 ---------- */
const STICKERS = [
  { key: 'great', emoji: '👍', label: '很棒' }, { key: 'creative', emoji: '💡', label: '有創意' },
  { key: 'evidence', emoji: '🔍', label: '有證據' }, { key: 'think', emoji: '🤔', label: '再想想' }, { key: 'more', emoji: '✏️', label: '再補充' }
];
function shortTime(v) { return v ? Number(v.slice(5, 7)) + '/' + Number(v.slice(8, 10)) + ' ' + v.slice(11, 16) : ''; }
function schedPill(b) {
  const s = b.schedule || {};
  if (!s.open && !s.close) return '';
  if (b.sched === 'before') return '<span class="pill warn">' + ic('clock') + shortTime(s.open) + ' 開放</span>';
  if (b.sched === 'after') return '<span class="pill off">' + ic('clock') + '已過關閉時間</span>';
  return '<span class="pill">' + ic('clock') + (s.close ? shortTime(s.close) + ' 關閉' : '定時開放中') + '</span>';
}
function feedbackHtml(fb) {
  if (!fb) return '';
  const st = STICKERS.find(x => x.key === fb.s);
  return '<div class="fbk">' + (st ? '<span class="stk">' + st.emoji + ' ' + esc(st.label) + '</span>' : '<span class="stk">' + ic('star') + '老師</span>') + (fb.t ? '<span class="fbt">' + esc(fb.t) + '</span>' : '') + '</div>';
}
function editFeedback(pid) {
  const p = S.data.posts.find(x => x.id === pid); if (!p) return;
  const cur = p.feedback || { s: '', t: '' };
  let pick = cur.s;
  const o = dialog('<div class="dh"><h2>' + ic('star') + ' 老師回饋</h2><button class="btn icon ghost" data-x aria-label="關閉">' + ic('x') + '</button></div><div class="db">' +
    '<p class="sub" style="margin:0 0 10px">' + esc(p.title || p.body.slice(0, 30) || '這則貼文') + '</p>' +
    '<div class="stickers">' + STICKERS.map(x => '<button data-s="' + x.key + '" class="' + (x.key === pick ? 'on' : '') + '"><span>' + x.emoji + '</span>' + esc(x.label) + '</button>').join('') + '</div>' +
    '<input class="inp" id="fbText" maxlength="100" placeholder="再補一句話（可不填）" value="' + esc(cur.t || '') + '"></div>' +
    '<div class="df">' + (p.feedback ? '<button class="btn" id="fbClear">拿掉回饋</button>' : '') + '<span class="sp"></span><button class="btn" data-x>取消</button><button class="btn primary" id="fbSave">送出</button></div>');
  $$('[data-x]', o).forEach(b => b.onclick = closeDialog);
  $$('.stickers button', o).forEach(b => b.onclick = () => { pick = pick === b.dataset.s ? '' : b.dataset.s; $$('.stickers button', o).forEach(x => x.classList.toggle('on', x.dataset.s === pick)); });
  const send = async (sticker, text) => { closeDialog(); await teacherAct('setFeedback', { postId: pid, sticker: sticker, text: text }, (sticker || text) ? '回饋送出了，學生看得到' : '已拿掉回饋'); };
  $('#fbSave', o).onclick = () => { const t = $('#fbText', o).value.trim(); if (!pick && !t) return toast('選一個貼紙或寫一句話', true); send(pick, t); };
  if ($('#fbClear', o)) $('#fbClear', o).onclick = () => send('', '');
}
async function copyBoard(id) {
  try {
    const b = await call('getBoardSettings', { boardId: id });
    const r = await call('saveBoard', { board: { title: (b.title + '（複製）').slice(0, 60), desc: b.desc, icon: b.icon, layout: b.layout, sectionsText: b.sectionsText,
      sort: b.sort, theme: b.theme, features: b.features, pass: b.pass, status: '開放', openAt: '', closeAt: '', audience: audOut(audState(b.audience)) } });
    toast('已複製設定，貼文不會帶過去。改個名字吧！');
    go('edit', r.id);
  } catch (e) { toast(e.message, true); }
}

/* ---------- v2.2：畫布 ---------- */
const CV = { W: 1600, H: 1000, COLORS: ['#1f2937', '#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6'], SIZES: [4, 10, 22], ERASERS: [20, 48, 96], TEXTS: [32, 52, 80] };
S.cv = {};
function flattenOps(ops) { const out = []; (ops || []).forEach(o => { if (!o) return; if (o.t === 'c') out.length = 0; else if (o.t === 'u') out.pop(); else out.push(o); }); return out; }
function drawOp(g, o) {
  if (o.t === 'p' || o.t === 'e') {
    g.strokeStyle = o.t === 'e' ? '#ffffff' : o.c; g.fillStyle = g.strokeStyle; g.lineWidth = o.w; g.lineCap = 'round'; g.lineJoin = 'round';
    const p = o.p || [];
    if (p.length === 2 || (p.length === 4 && p[0] === p[2] && p[1] === p[3])) { g.beginPath(); g.arc(p[0], p[1], o.w / 2, 0, Math.PI * 2); g.fill(); return; }
    g.beginPath(); g.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
    g.stroke();
  } else if (o.t === 'x') {
    g.fillStyle = o.c; g.font = 'bold ' + o.s + 'px "Noto Sans TC", sans-serif'; g.textBaseline = 'top'; g.fillText(o.v, o.x, o.y);
  }
}
function paintCanvas(cv, ops) {
  const g = cv && cv.getContext ? cv.getContext('2d') : null; if (!g) return;
  const k = cv.width / CV.W;
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#ffffff'; g.fillRect(0, 0, cv.width, cv.height);
  g.setTransform(k, 0, 0, k, 0, 0);
  flattenOps(ops).forEach(o => drawOp(g, o));
}
function canvasCardHtml(c) {
  const who = c.assigned.length ? c.assigned.map(x => esc(x.name)).join('、') : '還沒指派';
  return '<div class="cvcard"><canvas class="cvprev" data-cv="' + esc(c.id) + '" width="480" height="300"></canvas>' +
    '<div class="cvmeta"><span>' + ic('users') + who + '</span>' + (c.ctrl ? '<span class="pill accent">' + ic('brush') + esc(c.ctrl.name) + ' 正在畫</span>' : '') +
    (c.mine && !S.data.teacher ? '<span class="pill ok">你可以畫</span>' : '') + '</div>' +
    '<button class="btn sm primary" data-act="canvas" data-id="' + esc(c.id) + '">' + ic('brush') + '打開畫布</button></div>';
}
async function fetchCanvas(id, minVer) {
  const st = S.cv[id] || (S.cv[id] = { ver: 0, ops: [] });
  if (st.ver >= minVer && minVer >= 0) return st;
  const r = await call('getCanvas', { canvasId: id, since: st.ver, pass: S.passes[S.boardId] || '' });
  st.ops = r.reset ? r.ops : st.ops.concat(r.ops); st.ver = r.ver; st.info = r;
  return st;
}
async function loadCanvasPreviews() {
  if (!S.data) return;
  for (const p of S.data.posts) {
    if (!p.canvas) continue;
    try {
      const st = await fetchCanvas(p.canvas.id, p.canvas.ver);
      const el = root.querySelector('canvas[data-cv="' + p.canvas.id + '"]');
      if (el) paintCanvas(el, st.ops);
    } catch (e) { /* 預覽載不到就留白 */ }
  }
}

function openCanvas(id) {
  const p = S.data.posts.find(x => x.canvas && x.canvas.id === id); if (!p) return;
  const T = S.data.teacher;
  const st = S.cv[id] || (S.cv[id] = { ver: 0, ops: [] });
  const C = { id: id, tool: 'p', color: CV.COLORS[0], size: 1, pending: [], queue: Promise.resolve(), seq: 0, drawing: null, info: Object.assign({ canTake: p.canvas.mine && !p.canvas.paused }, p.canvas) };
  S.cvOpen = C;
  const o = dialog('<div class="cvwrap"><div class="cvtop"><b>' + esc(p.title) + '</b><span id="cvWho" class="cvwho"></span><span class="sp"></span>' +
    '<button class="btn sm primary hidden" id="cvTake">' + ic('hand') + '接手</button><button class="btn sm hidden" id="cvRel">放開</button>' +
    '<button class="btn sm" data-x>' + ic('x') + '關閉</button></div>' +
    '<div class="cvtools hidden" id="cvTools">' +
    CV.COLORS.map(c => '<button class="sw" data-c="' + c + '" style="background:' + c + '" aria-label="顏色"></button>').join('') + '<i class="sep"></i>' +
    [0, 1, 2].map(i => '<button class="sz" data-z="' + i + '" aria-label="粗細"><span style="width:' + (6 + i * 6) + 'px;height:' + (6 + i * 6) + 'px"></span></button>').join('') + '<i class="sep"></i>' +
    '<button class="tl" data-t="p">' + ic('brush') + '筆</button><button class="tl" data-t="e">' + ic('eraser') + '橡皮擦</button><button class="tl" data-t="x">' + ic('text') + '打字</button>' +
    '<i class="sep"></i><button class="tl" id="cvUndo">' + ic('undo') + '復原</button>' +
    (T ? '<button class="tl" id="cvClear">' + ic('trash') + '清空</button><button class="tl" id="cvSave">' + ic('download') + '存成圖片</button>' : '') + '</div>' +
    '<div class="cvboard" id="cvBoard"><canvas id="cvMain" width="1600" height="1000"></canvas><input id="cvText" class="cvtext hidden" maxlength="60" placeholder="打字後按 Enter"></div>' +
    '<div class="cvhint" id="cvHint"></div></div>', 'cvstage');
  const cv = $('#cvMain', o);
  const repaint = () => paintCanvas(cv, st.ops.concat(C.pending));
  const ui = () => {
    const i = C.info, me = !!(i.ctrl && i.ctrl.me);
    $('#cvWho', o).innerHTML = i.ctrl ? ic('brush') + esc(i.ctrl.name) + ' 正在畫' : '目前沒有人在畫';
    $('#cvTake', o).classList.toggle('hidden', !i.canTake || me);
    $('#cvRel', o).classList.toggle('hidden', !me);
    $('#cvTools', o).classList.toggle('hidden', !me);
    cv.classList.toggle('live', me);
    $('#cvHint', o).textContent = i.paused ? '老師暫停了，現在只能看。' : me ? '換別人畫時，請按「放開」。2 分鐘沒動筆會自動放開。'
      : i.canTake ? '你被指派在這個畫布，按「接手」就可以畫。' : '你可以看，被指派的同學才能畫。';
    $$('.sw', o).forEach(b => b.classList.toggle('on', b.dataset.c === C.color));
    $$('.sz', o).forEach(b => b.classList.toggle('on', Number(b.dataset.z) === C.size));
    $$('.tl[data-t]', o).forEach(b => b.classList.toggle('on', b.dataset.t === C.tool));
  };
  const sync = async (full) => {
    if (full) { st.ver = 0; st.ops = []; }
    const seq = ++C.seq;
    const r = await call('getCanvas', { canvasId: id, since: st.ver, pass: S.passes[S.boardId] || '' });
    if (seq !== C.seq || S.cvOpen !== C) return;
    st.ops = r.reset ? r.ops : st.ops.concat(r.ops); st.ver = r.ver; C.info = r;
    repaint(); ui();
  };
  const tick = async () => {
    if (S.cvOpen !== C || !document.body.contains(cv)) { S.cvOpen = null; return; }
    if (!C.drawing && !C.pending.length && !document.hidden) { try { await sync(false); } catch (e) { /* 下次再試 */ } }
    C.timer = setTimeout(tick, 2500);
  };
  const send = op => {
    C.pending.push(op); repaint();
    C.queue = C.queue.then(async () => {
      C.seq++;
      try {
        const r = await call('canvasDraw', { canvasId: id, ops: [op], pass: S.passes[S.boardId] || '' });
        C.pending.splice(C.pending.indexOf(op), 1);
        if (r.ver === st.ver + 1) { st.ops.push(op); st.ver = r.ver; repaint(); }
        else await sync(true);
      } catch (e) {
        C.pending.length = 0; toast(e.message, true);
        try { await sync(true); } catch (e2) { repaint(); }
      }
    });
  };
  const pos = e => { const r = cv.getBoundingClientRect(); return [Math.round((e.clientX - r.left) / (r.width || 1) * CV.W), Math.round((e.clientY - r.top) / (r.height || 1) * CV.H)]; };
  const canDraw = () => !!(C.info.ctrl && C.info.ctrl.me);
  cv.addEventListener('pointerdown', e => {
    if (!canDraw()) return;
    e.preventDefault();
    const [x, y] = pos(e);
    if (C.tool === 'x') { placeText(x, y, e); return; }
    C.drawing = { t: C.tool, w: C.tool === 'e' ? CV.ERASERS[C.size] : CV.SIZES[C.size], p: [x, y] };
    if (C.tool === 'p') C.drawing.c = C.color;
    if (cv.setPointerCapture) try { cv.setPointerCapture(e.pointerId); } catch (x2) {}
    paintCanvas(cv, st.ops.concat(C.pending, [C.drawing]));
  });
  cv.addEventListener('pointermove', e => {
    const d = C.drawing; if (!d) return;
    const [x, y] = pos(e), n = d.p.length;
    if (Math.abs(x - d.p[n - 2]) + Math.abs(y - d.p[n - 1]) < 3 || n >= 6000) return;
    d.p.push(x, y);
    const g = cv.getContext && cv.getContext('2d'); if (!g) return;
    const k = cv.width / CV.W; g.setTransform(k, 0, 0, k, 0, 0);
    g.strokeStyle = d.t === 'e' ? '#ffffff' : d.c; g.lineWidth = d.w; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(d.p[n - 2], d.p[n - 1]); g.lineTo(x, y); g.stroke();
  });
  const up = () => { const d = C.drawing; if (!d) return; C.drawing = null; send(d); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('pointerleave', up);
  const txt = $('#cvText', o);
  const placeText = (x, y, e) => {
    const r = cv.getBoundingClientRect(), b = $('#cvBoard', o).getBoundingClientRect();
    txt.style.left = (e.clientX - b.left) + 'px'; txt.style.top = (e.clientY - b.top) + 'px';
    txt.dataset.x = x; txt.dataset.y = y; txt.value = ''; txt.classList.remove('hidden'); txt.focus();
  };
  const commitText = () => {
    if (txt.classList.contains('hidden')) return;
    const v = txt.value.trim(); txt.classList.add('hidden');
    if (v && canDraw()) send({ t: 'x', x: Number(txt.dataset.x), y: Number(txt.dataset.y), c: C.color, s: CV.TEXTS[C.size], v: v });
  };
  txt.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); commitText(); } if (e.key === 'Escape') { e.stopPropagation(); txt.classList.add('hidden'); } });
  txt.addEventListener('blur', commitText);
  $$('.sw', o).forEach(b => b.onclick = () => { C.color = b.dataset.c; if (C.tool === 'e') C.tool = 'p'; ui(); });
  $$('.sz', o).forEach(b => b.onclick = () => { C.size = Number(b.dataset.z); ui(); });
  $$('.tl[data-t]', o).forEach(b => b.onclick = () => { C.tool = b.dataset.t; ui(); });
  $('#cvUndo', o).onclick = () => { if (canDraw()) send({ t: 'u' }); };
  if ($('#cvClear', o)) $('#cvClear', o).onclick = () => { if (canDraw() && window.confirm('清空整個畫布？清空後大家都會看到空白畫布。')) send({ t: 'c' }); };
  if ($('#cvSave', o)) $('#cvSave', o).onclick = async () => {
    try {
      const off = document.createElement('canvas'); off.width = CV.W; off.height = CV.H;
      paintCanvas(off, st.ops);
      const url = off.toDataURL('image/jpeg', 0.9);
      const r = await call('canvasSave', { canvasId: id, image: url.split(',')[1] || '' });
      toast('已存成「' + r.name + '」，放在這個版面的附件資料夾');
    } catch (e) { toast(e.message, true); }
  };
  $('#cvTake', o).onclick = async () => { try { C.info = await call('canvasTake', { canvasId: id, pass: S.passes[S.boardId] || '' }); ui(); } catch (e) { toast(e.message, true); } };
  $('#cvRel', o).onclick = async () => { try { C.info = await call('canvasRelease', { canvasId: id, pass: S.passes[S.boardId] || '' }); ui(); } catch (e) { toast(e.message, true); } };
  $('[data-x]', o).onclick = () => {
    clearTimeout(C.timer); S.cvOpen = null;
    if (C.info.ctrl && C.info.ctrl.me) call('canvasRelease', { canvasId: id, pass: S.passes[S.boardId] || '' }).catch(() => {});
    closeDialog(); S.sig = ''; loadBoard(false);
  };
  o.onclick = null;
  ui(); repaint();
  sync(false).catch(e => toast(e.message, true)).then(() => { C.timer = setTimeout(tick, 2500); });
}

/* ---------- v2.3：開放對象 ---------- */
function audState(a) {
  if (!a || a.all) return { mode: 'all', cls: [], sids: [] };
  return { mode: 'some', cls: (a.cls || []).slice(), sids: (a.sids || []).slice() };
}
function audOut(st) { return st.mode === 'all' ? { all: true } : { cls: st.cls, sids: st.sids }; }
function audSees(st, r) { return st.mode === 'all' || st.cls.indexOf(r.cls) >= 0 || st.sids.indexOf(r.sid) >= 0; }
function audPill(a) { return a && !a.all ? '<span class="pill">' + ic('users') + '開放 ' + a.count + ' 人</span>' : ''; }
function gradeOf(cls) { const m = /^([1-6])\d{2}$/.exec(cls); return m ? m[1] : ''; }
const GRADE_NAME = { 1: '一年級', 2: '二年級', 3: '三年級', 4: '四年級', 5: '五年級', 6: '六年級' };
async function boardRoster(boardId) {
  const [roster, b] = await Promise.all([call('roster'), call('getBoardSettings', { boardId: boardId })]);
  const st = audState(b.audience);
  return roster.filter(r => audSees(st, r));
}
function audPicker(roster, st) {
  const by = {}, order = [];
  roster.forEach(r => { if (!by[r.cls]) { by[r.cls] = []; order.push(r.cls); } by[r.cls].push(r); });
  const grades = [...new Set(order.map(gradeOf).filter(Boolean))].sort();
  const draw = () => {
    $$('#eAud button', root).forEach(x => x.classList.toggle('on', x.dataset.v === st.mode));
    const box = $('#eAudPick', root), hint = $('#eAudHint', root);
    const n = roster.filter(r => audSees(st, r)).length;
    if (st.mode === 'all') { box.innerHTML = ''; hint.textContent = '名單上 ' + roster.length + ' 位學生都看得到這個版面。'; return; }
    box.innerHTML = (grades.length > 1 ? '<div class="chiprow"><span class="cl">年級</span>' + grades.map(g => {
      const cs = order.filter(c => gradeOf(c) === g);
      return '<button type="button" class="chip grade' + (cs.every(c => st.cls.indexOf(c) >= 0) ? ' on' : '') + '" data-g="' + g + '">' + GRADE_NAME[g] + '</button>';
    }).join('') + '</div>' : '') +
      order.map(c => '<div class="chiprow"><button type="button" class="chip cls' + (st.cls.indexOf(c) >= 0 ? ' on' : '') + '" data-c="' + esc(c) + '">' + esc(c) + ' 整班</button>' +
        by[c].map(r => { const whole = st.cls.indexOf(c) >= 0; return '<button type="button" class="chip' + (whole || st.sids.indexOf(r.sid) >= 0 ? ' on' : '') + (whole ? ' dim' : '') + '" data-sid="' + esc(r.sid) + '"' + (whole ? ' disabled' : '') + '>' + esc(r.name) + '</button>'; }).join('') + '</div>').join('');
    hint.textContent = n ? '共 ' + n + ' 位學生看得到。勾「整班」之後，名單上新加進這班的學生也看得到。' : '還沒勾任何人，至少勾一班或一位學生。';
    $$('[data-g]', box).forEach(x => x.onclick = () => {
      const cs = order.filter(c => gradeOf(c) === x.dataset.g), on = cs.every(c => st.cls.indexOf(c) >= 0);
      cs.forEach(c => { const k = st.cls.indexOf(c); if (on && k >= 0) st.cls.splice(k, 1); if (!on && k < 0) st.cls.push(c); });
      draw();
    });
    $$('[data-c]', box).forEach(x => x.onclick = () => { const k = st.cls.indexOf(x.dataset.c); if (k >= 0) st.cls.splice(k, 1); else st.cls.push(x.dataset.c); draw(); });
    $$('[data-sid]', box).forEach(x => x.onclick = () => { const k = st.sids.indexOf(x.dataset.sid); if (k >= 0) st.sids.splice(k, 1); else st.sids.push(x.dataset.sid); draw(); });
  };
  $$('#eAud button', root).forEach(x => x.onclick = () => { st.mode = x.dataset.v; draw(); });
  draw();
}

function rosterChips(roster, picked) {
  const by = {}, order = [];
  roster.forEach(r => { if (!by[r.cls]) { by[r.cls] = []; order.push(r.cls); } by[r.cls].push(r); });
  return order.map(c => '<div class="chiprow"><span class="cl">' + esc(c) + '</span>' + by[c].map(r => '<button type="button" class="chip' + (picked.indexOf(r.sid) >= 0 ? ' on' : '') + '" data-sid="' + esc(r.sid) + '">' + esc(r.name) + '</button>').join('') + '</div>').join('');
}

async function newCanvases() {
  let roster = [];
  try { roster = await boardRoster(S.data.board.id); } catch (e) { return toast(e.message, true); }
  const b = S.data.board;
  const groups = [];
  const ensure = n => { while (groups.length < n) groups.push({ name: '', sids: [] }); groups.length = n; };
  ensure(3);
  const o = dialog('<div class="dh"><h2>' + ic('brush') + ' 開畫布</h2><button class="btn icon ghost" data-x aria-label="關閉">' + ic('x') + '</button></div><div class="db">' +
    '<div class="field"><label for="ncTitle">題目</label><input class="inp" id="ncTitle" maxlength="40" value="畫布" placeholder="例如：糖廠地圖"></div>' +
    '<div class="field"><label for="ncBody">說明（可不填）</label><textarea class="inp" id="ncBody" maxlength="1000" placeholder="例如：畫出從大門到煙囪的路線"></textarea></div>' +
    (hasSec(b.layout) ? '<div class="field"><label for="ncSec">放在哪一' + (b.layout === 'rows' ? '列' : '欄') + '</label><select class="inp" id="ncSec">' + b.sections.map(x => '<option>' + esc(x) + '</option>').join('') + '</select></div>' : '') +
    '<div class="field"><label for="ncN">要開幾個畫布</label><div style="display:flex;gap:8px;align-items:center"><select class="inp" id="ncN" style="max-width:110px">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(n => '<option' + (n === 3 ? ' selected' : '') + '>' + n + '</option>').join('') + '</select>' +
    '<button type="button" class="btn sm" id="ncAuto">把名單平均分進去</button></div></div>' +
    '<div id="ncGroups"></div><p class="hint">每個畫布可以指派好幾位學生，一次只有一人在畫，按「接手」換人。沒被指派的學生只能看。</p></div>' +
    '<div class="df"><button class="btn" data-x>取消</button><button class="btn primary" id="ncGo">開畫布</button></div>');
  $$('[data-x]', o).forEach(x => x.onclick = closeDialog);
  const draw = () => {
    $('#ncGroups', o).innerHTML = groups.map((g, i) => '<div class="ncg" data-g="' + i + '"><div class="ncgh"><b>畫布 ' + (i + 1) + '</b><input class="inp sm" data-name maxlength="20" placeholder="第 ' + (i + 1) + ' 組" value="' + esc(g.name) + '"><span class="n">' + g.sids.length + ' 人</span></div>' + rosterChips(roster, g.sids) + '</div>').join('');
    $$('.ncg', o).forEach(el => {
      const g = groups[Number(el.dataset.g)];
      $('[data-name]', el).oninput = e => { g.name = e.target.value; };
      $$('.chip', el).forEach(c => c.onclick = () => {
        const k = g.sids.indexOf(c.dataset.sid);
        if (k >= 0) g.sids.splice(k, 1); else g.sids.push(c.dataset.sid);
        c.classList.toggle('on', k < 0); $('.n', el).textContent = g.sids.length + ' 人';
      });
    });
  };
  $('#ncN', o).onchange = e => { ensure(Number(e.target.value)); draw(); };
  $('#ncAuto', o).onclick = () => { groups.forEach(g => g.sids = []); roster.forEach((r, i) => groups[i % groups.length].sids.push(r.sid)); draw(); };
  $('#ncGo', o).onclick = async ev => {
    const btn = ev.currentTarget; btn.disabled = true;
    try {
      const r = await call('createCanvases', { boardId: b.id, title: $('#ncTitle', o).value, body: $('#ncBody', o).value, section: $('#ncSec', o) ? $('#ncSec', o).value : '',
        canvases: groups.map(g => ({ name: g.name, sids: g.sids })) });
      closeDialog(); toast('開好 ' + r.length + ' 個畫布'); await reloadNow();
    } catch (e) { toast(e.message, true); btn.disabled = false; }
  };
  draw();
}

async function assignCanvas(cid) {
  const p = S.data.posts.find(x => x.canvas && x.canvas.id === cid); if (!p) return;
  let roster = [];
  try { roster = await boardRoster(S.data.board.id); } catch (e) { return toast(e.message, true); }
  const picked = p.canvas.assigned.map(x => x.sid).filter(Boolean);
  const o = dialog('<div class="dh"><h2>' + ic('users') + ' 改指派的學生</h2><button class="btn icon ghost" data-x aria-label="關閉">' + ic('x') + '</button></div><div class="db">' +
    '<p class="sub" style="margin:0 0 10px">' + esc(p.title) + '</p>' + rosterChips(roster, picked) + '</div>' +
    '<div class="df"><button class="btn" data-x>取消</button><button class="btn primary" id="asGo">儲存</button></div>');
  $$('[data-x]', o).forEach(x => x.onclick = closeDialog);
  $$('.chip', o).forEach(c => c.onclick = () => {
    const k = picked.indexOf(c.dataset.sid);
    if (k >= 0) picked.splice(k, 1); else picked.push(c.dataset.sid);
    c.classList.toggle('on', k < 0);
  });
  $('#asGo', o).onclick = async () => { closeDialog(); await teacherAct('canvasAssign', { canvasId: cid, sids: picked }, '已更新指派'); };
}

/* ---------- v2.2：投影大字模式 ---------- */
function openProjector() {
  const d = S.data, list = d.posts.filter(p => p.status === '顯示');
  if (!list.length) return toast('還沒有可以投影的貼文', true);
  let i = 0, timer = null;
  const o = dialog('<div class="pjwrap" data-theme="' + esc(d.board.theme) + '"><div class="pjcard" id="pjCard"></div>' +
    '<div class="pjbar"><button class="btn" id="pjPrev" aria-label="上一則">' + ic('back') + '</button><span id="pjNum"></span>' +
    '<button class="btn" id="pjNext" aria-label="下一則"><span style="display:inline-block;transform:scaleX(-1)">' + ic('back') + '</span></button>' +
    '<button class="btn" id="pjPlay">' + ic('play') + '自動播放</button><button class="btn" id="pjX">' + ic('x') + '關閉</button></div></div>', 'pjstage');
  const show = () => {
    const p = list[i];
    const cm = p.comments.filter(c => c.status === '顯示').slice(-3);
    $('#pjCard', o).innerHTML = '<div class="pjwho">' + avatar(p.author.name, p.author.kind) + '<b>' + esc(p.author.name) + '</b><span>' + relTime(p.time) + '</span></div>' +
      (p.title ? '<h1>' + esc(p.title) + '</h1>' : '') + (p.body ? '<div class="pjtxt">' + esc(p.body) + '</div>' : '') +
      (p.image ? '<img class="pjimg" id="pjImg" alt="貼文圖片">' : '') +
      (p.canvas ? '<canvas class="pjcv" id="pjCv" width="1600" height="1000"></canvas>' : '') +
      (p.link ? '<div class="pjlink">' + ic('link') + esc(p.link) + '</div>' : '') + feedbackHtml(p.feedback) +
      (cm.length ? '<div class="pjcm">' + cm.map(c => '<div><b>' + esc(c.author.name) + '</b>' + esc(c.body) + '</div>').join('') + '</div>' : '') +
      '<div class="pjstat">' + ic('heart') + p.likes + '　' + ic('chat') + p.comments.length + '</div>';
    $('#pjNum', o).textContent = (i + 1) + ' / ' + list.length;
    if (p.image) {
      const put = url => { const el = $('#pjImg', o); if (el && url) el.src = url; };
      if (S.imgs[p.image]) put(S.imgs[p.image]);
      else if (S.imgs[p.thumb]) put(S.imgs[p.thumb]);
      call('getImages', { boardId: S.boardId, ids: [p.image], pass: S.passes[S.boardId] || '' }).then(g => { if (g[p.image]) { S.imgs[p.image] = g[p.image]; if (list[i] === p) put(g[p.image]); } }).catch(() => {});
    }
    if (p.canvas) fetchCanvas(p.canvas.id, p.canvas.ver).then(st => { if (list[i] === p) paintCanvas($('#pjCv', o), st.ops); }).catch(() => {});
  };
  const step = n => { i = (i + n + list.length) % list.length; show(); };
  const stop = () => { if (timer) clearInterval(timer); timer = null; $('#pjPlay', o).innerHTML = ic('play') + '自動播放'; };
  const close = () => { stop(); document.removeEventListener('keydown', key); if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {}); closeDialog(); };
  const key = e => {
    if (!document.body.contains(o)) { stop(); document.removeEventListener('keydown', key); return; }
    if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); step(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
  };
  document.addEventListener('keydown', key);
  $('#pjPrev', o).onclick = () => step(-1);
  $('#pjNext', o).onclick = () => step(1);
  $('#pjX', o).onclick = close;
  $('#pjPlay', o).onclick = () => { if (timer) return stop(); timer = setInterval(() => { if (!document.body.contains(o)) return stop(); step(1); }, 8000); $('#pjPlay', o).innerHTML = ic('pause') + '暫停播放'; };
  o.onclick = null;
  show();
  if (o.requestFullscreen) o.requestFullscreen().catch(() => {});
}

/* ---------- 老師：總儀表板 ---------- */
const FEAT_SHORT = { studentComment: '留言', studentPost: '學生貼文', allowImage: '圖片', allowLink: '連結', allowLike: '按讚' };

async function renderDash() {
  if (!S.token) { go('home'); return showLogin(); }
  root.innerHTML = '<main>' + loading() + '</main>';
  let r;
  try { r = await call('dashboard'); } catch (e) {
    if (/登入已過期/.test(e.message)) { S.token = ''; store.set('jgp2_token', null); renderMe(); toast(e.message, true); go('home'); return showLogin(); }
    root.innerHTML = '<main><div class="empty">' + esc(e.message) + '</div></main>'; return;
  }
  if (S.view !== 'dash') return;
  const open = r.boards.filter(b => b.status !== '封存'), closed = r.boards.filter(b => b.status === '封存');
  const sum = k => open.reduce((n, b) => n + b[k], 0);
  const hr = new Date().getHours();
  const hello = hr < 11 ? '早安' : hr < 14 ? '午安' : hr < 18 ? '下午好' : '晚安';
  const tile = b => {
    const feats = Object.keys(FEAT_SHORT).filter(k => b.features[k]).map(k => '<span class="pill">' + FEAT_SHORT[k] + '</span>').join('') +
      (b.features.needApproval ? '<span class="pill warn">要審核</span>' : '') + (b.features.locked ? '<span class="pill warn">暫停投稿</span>' : '') +
      (!b.features.showName ? '<span class="pill">同學間匿名</span>' : '') + (!b.features.seeOthers ? '<span class="pill">看不到同學</span>' : '') +
      (b.needsPass ? '<span class="pill">' + ic('lock') + '密語</span>' : '') + schedPill(b) + audPill(b.audience);
    return '<div class="tile' + (b.status === '封存' ? ' archived' : '') + '" data-theme="' + esc(b.theme) + '"><div class="cover"><span class="emoji">' + esc(b.icon) + '</span>' +
      (b.pending ? '<span class="pill warn">待審核 ' + b.pending + '</span>' : (b.today ? '<span class="pill ok">今天 +' + b.today + '</span>' : '')) + '</div>' +
      '<div class="tb"><h3>' + esc(b.title) + '</h3><div class="desc">' + esc(b.desc || '（沒有說明）') + '</div>' +
      '<div class="stats"><span>' + ic('board') + '<b>' + b.posts + '</b>貼文</span><span>' + ic('chat') + '<b>' + b.comments + '</b>留言</span><span>' + ic('users') + '<b>' + b.students + '</b>人參與</span></div>' +
      '<div class="tm" style="font-size:12px;color:var(--muted)">' + ic('clock') + ' 最後活動：' + (b.last ? relTime(b.last) : '還沒有') + '・' + layoutName(b.layout) + '</div>' +
      '<div class="chips">' + feats + '</div>' +
      '<div class="acts"><button class="btn sm primary" data-open="' + esc(b.id) + '">開啟版面</button><span class="sp"></span>' +
      '<button class="btn icon ghost" title="設定" data-edit="' + esc(b.id) + '">' + ic('gear') + '</button>' +
      '<button class="btn icon ghost" title="QR code／學生連結" data-link="' + esc(b.id) + '">' + ic('qr') + '</button>' +
      '<button class="btn icon ghost" title="下載 CSV" data-csv="' + esc(b.id) + '">' + ic('download') + '</button>' +
      '<button class="btn icon ghost" title="複製版面" data-copy="' + esc(b.id) + '">' + ic('copy') + '</button>' +
      (b.status === '封存' ? '<button class="btn icon ghost" title="移除版面" data-rmboard="' + esc(b.id) + '">' + ic('trash') + '</button><button class="btn sm" data-restore="' + esc(b.id) + '">還原</button>' : '<button class="btn icon ghost" title="封存" data-archive="' + esc(b.id) + '">' + ic('archive') + '</button>') + '</div></div></div>';
  };
  root.innerHTML = '<main><div style="display:flex;gap:12px;align-items:flex-end;flex-wrap:wrap"><div style="flex:1;min-width:240px"><h1 class="page-title">老師，' + hello + '</h1><p class="sub" style="margin:0">所有版面都在這裡。</p></div>' +
    '<button class="btn" id="dHist">' + ic('search') + '依學生查詢</button><button class="btn primary" id="dNew">' + ic('plus') + '新增版面</button></div>' +
    (r.rosterCount ? '' : '<div class="notice">' + ic('alert') + '<div>「學生名單」分頁還是空的，學生沒辦法選身分。請先在試算表填好班級和姓名。</div></div>') +
    '<div class="kpis"><div class="kpi"><span class="ico">' + ic('board') + '</span><div><b>' + open.length + '</b><small>開放中的版面</small></div></div>' +
    '<div class="kpi"><span class="ico ok">' + ic('sun') + '</span><div><b>' + sum('today') + '</b><small>今天新增</small></div></div>' +
    '<div class="kpi"><span class="ico warn">' + ic('inbox') + '</span><div><b>' + sum('pending') + '</b><small>等你核准</small></div></div>' +
    '<div class="kpi"><span class="ico grape">' + ic('users') + '</span><div><b>' + r.rosterCount + '</b><small>名單上的學生</small></div></div></div>' +
    '<div class="section-h">開放中（' + open.length + '）</div><div class="tiles">' + (open.length ? open.map(tile).join('') : '<div class="empty" style="grid-column:1/-1"><span class="big">🪄</span>還沒有版面，按「新增版面」開第一個。</div>') + '</div>' +
    (closed.length ? '<details class="arch"><summary class="section-h">' + ic('archive') + '已封存（' + closed.length + '）<small>點開可還原</small></summary><div class="tiles">' + closed.map(tile).join('') + '</div></details>' : '') + '</main>';
  $('#dNew').onclick = () => go('edit', '');
  $('#dHist').onclick = () => go('history');
  $$('[data-open]', root).forEach(el => el.onclick = () => go('board', el.dataset.open));
  $$('[data-edit]', root).forEach(el => el.onclick = () => go('edit', el.dataset.edit));
  $$('[data-link]', root).forEach(el => el.onclick = () => showLink(el.dataset.link, (r.boards.find(x => x.id === el.dataset.link) || {}).title));
  $$('[data-archive]', root).forEach(el => el.onclick = () => setBoardStatus(el.dataset.archive, '封存'));
  $$('[data-copy]', root).forEach(el => el.onclick = () => copyBoard(el.dataset.copy));
  $$('[data-restore]', root).forEach(el => el.onclick = () => setBoardStatus(el.dataset.restore, '開放'));
  $$('[data-csv]', root).forEach(el => el.onclick = () => downloadCsv(el.dataset.csv));
  $$('[data-rmboard]', root).forEach(el => el.onclick = () => removeBoard(el.dataset.rmboard, (r.boards.find(x => x.id === el.dataset.rmboard) || {}).title));
}

/* ---------- 老師：版面設定 ---------- */
const LAYOUT_PV = {
  wall: '<i style="flex:1;height:60%"></i><i style="flex:1;height:100%"></i><i style="flex:1;height:75%"></i>',
  timeline: '<span style="position:relative;display:flex;gap:6px;width:100%;align-items:center"><b style="position:absolute;left:0;right:0;top:50%;height:2px;background:currentColor;opacity:.35"></b><i style="flex:1;height:60%"></i><i style="flex:1;height:60%"></i><i style="flex:1;height:60%"></i></span>',
  map: '<span style="position:relative;width:100%;height:100%;border-radius:6px;background:rgba(0,0,0,.08)"><i style="position:absolute;left:20%;top:30%;width:9px;height:9px;border-radius:50%"></i><i style="position:absolute;left:62%;top:55%;width:9px;height:9px;border-radius:50%"></i><i style="position:absolute;left:40%;top:70%;width:9px;height:9px;border-radius:50%"></i></span>',
  columns: '<i style="flex:1"></i><i style="flex:1"></i><i style="flex:1"></i>',
  stream: '<i style="width:50%;margin:0 auto;height:100%"></i>',
  rows: '<span style="display:flex;flex-direction:column;gap:4px;width:100%;height:100%"><i style="flex:1;width:100%"></i><i style="flex:1;width:100%"></i><i style="flex:1;width:100%"></i></span>'
};
async function renderEdit(id) {
  if (!S.token) { go('home'); return showLogin(); }
  let b = { id: '', title: '', desc: '', icon: S.cfg.icons[0], layout: 'wall', sectionsText: '', sort: 'new', theme: S.cfg.themes[0], pass: '', status: '開放', features: {} };
  S.cfg.features.forEach(x => b.features[x.key] = x.def);
  if (id) {
    root.innerHTML = '<main>' + loading() + '</main>';
    try { b = await call('getBoardSettings', { boardId: id }); } catch (e) { root.innerHTML = '<main><div class="empty">' + esc(e.message) + '</div></main>'; return; }
  }
  let roster = [];
  try { roster = await call('roster'); } catch (e) { roster = []; }
  if (S.view !== 'edit') return;
  setTheme(b.theme);
  const aud = audState(b.audience);
  const st = { icon: b.icon, layout: b.layout, theme: b.theme, sort: b.sort, status: b.status, locked: !!b.features.locked };
  const groups = {};
  S.cfg.features.forEach(x => (groups[x.group] = groups[x.group] || []).push(x));
  root.innerHTML = '<main><button class="btn ghost" id="eBack" style="margin-bottom:8px">' + ic('back') + (id ? '回版面' : '回儀表板') + '</button>' +
    '<h1 class="page-title">' + (id ? '版面設定' : '新增版面') + '</h1><p class="sub">左邊是版面的樣子，右邊勾選學生可以做的事。</p>' +
    (id ? '' : '<div class="panel tpls"><h2>' + ic('board') + '從範本開始</h2><div class="tplrow" id="eTpl">' + TEMPLATES.map((t, i) => '<button type="button" data-t="' + i + '"><b>' + esc(t.icon) + ' ' + esc(t.name) + '</b><small>' + esc(t.hint) + '</small></button>').join('') + '</div></div>') +
    '<div class="settings"><div class="panel">' +
    '<div class="field"><label for="eTitle">標題</label><input class="inp" id="eTitle" maxlength="60" value="' + esc(b.title) + '" placeholder="例如：橋頭糖廠觀察"></div>' +
    '<div class="field"><span class="flabel">圖示</span><div class="emojis" id="eIcons">' + S.cfg.icons.map(c => '<button data-v="' + esc(c) + '" class="' + (c === st.icon ? 'on' : '') + '">' + esc(c) + '</button>').join('') + '</div></div>' +
    '<div class="field"><label for="eDesc">說明</label><textarea class="inp" id="eDesc" maxlength="300" placeholder="學生進版面會先看到這段，可以寫任務指令">' + esc(b.desc) + '</textarea></div>' +
    '<div class="field"><span class="flabel">排版</span><div class="layouts" id="eLay">' + S.cfg.layouts.map(l => '<button data-v="' + l.key + '" class="' + (l.key === st.layout ? 'on' : '') + '"><div class="pv">' + (LAYOUT_PV[l.key] || '') + '</div><b>' + esc(l.label) + '</b><small>' + esc(l.hint) + '</small></button>').join('') + '</div></div>' +
    '<div class="field" id="eBgWrap"><span class="flabel">底圖</span><div class="bgprev" id="eBgPrev"></div>' +
      '<div class="toolrow"><label class="btn" id="eBgPick">' + ic('image') + '<span>選一張底圖</span><input type="file" accept="image/*" id="eBgFile" class="hidden"></label><button type="button" class="btn ghost" id="eBgClear">拿掉底圖</button></div>' +
      '<div class="hint">例如校園平面圖、糖廠地圖、課本插圖。學生發文時點一下圖上的位置，把貼文釘上去。</div></div>' +
    '<div class="field" id="eSecWrap"><label for="eSec">分類名稱（分欄、分列用）</label><textarea class="inp" id="eSec" placeholder="一行一個，例如：\n觀察\n提問\n我的發現">' + esc(b.sectionsText) + '</textarea></div>' +
    '<div class="field"><span class="flabel">主題色</span><div class="themes" id="eTheme">' + S.cfg.themes.map(t => '<button data-theme="' + t + '" data-v="' + t + '" class="' + (t === st.theme ? 'on' : '') + '" aria-label="' + t + '"></button>').join('') + '</div></div>' +
    '<div class="field"><span class="flabel">排序</span><div class="seg" id="eSort"><button data-v="new" class="' + (st.sort === 'new' ? 'on' : '') + '">新的在前</button><button data-v="old" class="' + (st.sort === 'old' ? 'on' : '') + '">舊的在前</button><button data-v="manual" class="' + (st.sort === 'manual' ? 'on' : '') + '">手動</button></div><div class="hint">選「手動」後，在版面按「排序」拖曳調整。</div></div>' +
    '</div><div style="display:flex;flex-direction:column;gap:20px">' +
    (id ? '<div class="panel"><h2>' + ic('gear') + '版面工具</h2><div class="toolrow">' +
      '<button class="btn" id="eLock" type="button"></button>' +
      '<button class="btn" id="eCsv" type="button">' + ic('download') + '下載 CSV</button>' +
      '<button class="btn" id="ePdf" type="button">' + ic('pdf') + '匯出 PDF</button></div>' +
      '<div class="hint" id="eLockHint"></div></div>' : '') +
    Object.keys(groups).map(g => '<div class="panel"><h2>' + esc(g) + '</h2>' + groups[g].filter(x => x.key !== 'locked').map(x =>
      '<label class="switch-row"><span>' + esc(x.label) + '</span><span class="switch"><input type="checkbox" data-f="' + x.key + '"' + (b.features[x.key] ? ' checked' : '') + '><i></i></span></label>').join('') + '</div>').join('') +
    '<div class="panel"><h2>' + ic('lock') + '進入與狀態</h2><div class="field"><label for="ePass">進入密語</label><input class="inp" id="ePass" maxlength="30" value="' + esc(b.pass) + '" placeholder="可不填；填了學生要輸入才進得去"></div>' +
    '<div class="field"><span class="flabel">狀態</span><div class="seg" id="eStatus"><button data-v="開放" class="' + (st.status !== '封存' ? 'on' : '') + '">開放</button><button data-v="封存" class="' + (st.status === '封存' ? 'on' : '') + '">封存</button></div>' +
    '<div class="hint">封存後學生看不到，資料都還在試算表，隨時可以改回開放。</div></div></div>' +
    '<div class="panel"><h2>' + ic('clock') + '定時開關</h2>' +
    '<div class="field"><label for="eOpen">開放時間</label><input class="inp" type="datetime-local" id="eOpen" value="' + esc(b.openAt || '') + '"></div>' +
    '<div class="field"><label for="eClose">關閉時間</label><input class="inp" type="datetime-local" id="eClose" value="' + esc(b.closeAt || '') + '"></div>' +
    '<div class="hint">都可以不填。開放時間前學生進不去；過了關閉時間變成只能看，內容都保留。</div>' +
    '<button class="btn sm ghost" id="eClearTime" type="button">清掉定時</button></div>' +
    (id ? '<div class="panel danger-zone"><h2>' + ic('trash') + '移除版面</h2><p class="hint" style="margin-top:0">版面會從儀表板和學生首頁消失，誰都打不開。附件資料夾移到你雲端硬碟的垃圾桶，30 天內可以救回；試算表的貼文紀錄會留著。只是暫時不用的話，用上面的「封存」就好。</p>' +
      '<button class="btn danger solid" id="eRemove" type="button">' + ic('trash') + '移除這個版面</button></div>' : '') +
    '<div class="panel"><h2>' + ic('users') + '開放對象</h2><div class="seg" id="eAud"><button data-v="all">全部學生</button><button data-v="some">指定班級或學生</button></div>' +
    '<div id="eAudPick" style="margin-top:10px"></div><div class="hint" id="eAudHint"></div></div>' +
    '</div></div><div class="savebar"><button class="btn" id="eCancel">取消</button><button class="btn primary" id="eSave">' + ic('check') + '儲存</button></div></main>';
  const pickOne = (sel, key, after) => $$(sel + ' button', root).forEach(btn => btn.onclick = () => {
    st[key] = btn.dataset.v; $$(sel + ' button', root).forEach(x => x.classList.toggle('on', x === btn)); if (after) after();
  });
  const secWrap = () => { $('#eSecWrap').classList.toggle('hidden', !hasSec(st.layout)); $('#eBgWrap').classList.toggle('hidden', st.layout !== 'map'); };
  st.bg = !!b.bg; st.bgNew = null; st.bgClear = false;
  const bgDraw = () => {
    const box = $('#eBgPrev');
    if (st.bgNew) box.innerHTML = '<img alt="新的底圖" src="data:image/jpeg;base64,' + st.bgNew + '">';
    else if (st.bg && !st.bgClear) box.innerHTML = S.imgs['bg_' + id] ? '<img alt="目前的底圖" src="' + S.imgs['bg_' + id] + '">' : '<div class="hint">讀取目前的底圖…</div>';
    else box.innerHTML = '<div class="hint">還沒有底圖</div>';
    $('#eBgClear').classList.toggle('hidden', !(st.bgNew || (st.bg && !st.bgClear)));
  };
  bgDraw();
  if (id && st.bg && !S.imgs['bg_' + id]) call('getBoardImage', { boardId: id }).then(r => { if (r.url) S.imgs['bg_' + id] = r.url; bgDraw(); }).catch(() => {});
  $('#eBgFile').onchange = async ev => {
    const file = ev.target.files[0]; if (!file) return;
    try { if (!/^image\//.test(file.type)) throw new Error('只能用圖片當底圖。'); st.bgNew = await shrink(file, 1800, 0.82); st.bgClear = false; bgDraw(); }
    catch (err) { toast(err.message, true); }
    ev.target.value = '';
  };
  $('#eBgClear').onclick = () => { if (st.bgNew) st.bgNew = null; else st.bgClear = true; bgDraw(); };
  const tplBox = $('#eTpl');
  if (tplBox) $$('button', tplBox).forEach(btn => btn.onclick = () => {
    const t = TEMPLATES[Number(btn.dataset.t)];
    $$('button', tplBox).forEach(x => x.classList.toggle('on', x === btn));
    if (!$('#eTitle').value.trim() || $('#eTitle').dataset.tpl) { $('#eTitle').value = t.title || ''; $('#eTitle').dataset.tpl = t.title ? '1' : ''; }
    $('#eDesc').value = t.desc || '';
    $('#eSec').value = (t.sections || []).join('\n');
    const pick = (sel, v) => { const btn2 = $(sel + ' button[data-v="' + v + '"]'); if (btn2) btn2.click(); };
    pick('#eLay', t.layout || 'wall');
    pick('#eSort', t.sort || 'new');
    if (t.icon && S.cfg.icons.indexOf(t.icon) >= 0) pick('#eIcons', t.icon);
    const fx = Object.assign({}, TEMPLATE_BASE, t.features || {});
    $$('[data-f]', root).forEach(c => { if (fx[c.dataset.f] !== undefined) c.checked = !!fx[c.dataset.f]; });
    toast('已套用「' + t.name + '」，可以再改');
  });
  pickOne('#eIcons', 'icon'); pickOne('#eLay', 'layout', secWrap); pickOne('#eTheme', 'theme', () => setTheme(st.theme));
  pickOne('#eSort', 'sort'); pickOne('#eStatus', 'status'); secWrap();
  const back = () => id ? go('board', id) : go('dash');
  $('#eBack').onclick = back; $('#eCancel').onclick = back;
  $('#eClearTime').onclick = () => { $('#eOpen').value = ''; $('#eClose').value = ''; };
  if (id) {
    const lockUi = () => {
      $('#eLock').innerHTML = ic(st.locked ? 'play' : 'pause') + (st.locked ? '恢復投稿' : '暫停投稿');
      $('#eLock').classList.toggle('primary', st.locked);
      $('#eLockHint').textContent = st.locked ? '現在暫停中：學生只能看，不能發文、留言、畫畫。' : '暫停後學生只能看，原本的內容都還在。這三顆按了馬上生效，不用按儲存。';
    };
    lockUi();
    $('#eLock').onclick = async ev => {
      const btn = ev.currentTarget; btn.disabled = true;
      try { await call('setLocked', { boardId: id, locked: !st.locked }); st.locked = !st.locked; lockUi(); toast(st.locked ? '已暫停，學生只能看' : '已恢復，學生可以發文和留言'); }
      catch (e) { toast(e.message, true); }
      btn.disabled = false;
    };
    $('#eCsv').onclick = () => downloadCsv(id);
    $('#ePdf').onclick = () => pdfDialog(id);
    $('#eRemove').onclick = () => removeBoard(id, b.title);
  }
  audPicker(roster, aud);
  $('#eSave').onclick = async ev => {
    const btn = ev.currentTarget; btn.disabled = true;
    const features = {};
    $$('[data-f]', root).forEach(c => features[c.dataset.f] = c.checked);
    features.locked = st.locked;
    try {
      const r = await call('saveBoard', { board: {
        id: b.id, title: $('#eTitle').value, desc: $('#eDesc').value, icon: st.icon, layout: st.layout, sectionsText: $('#eSec').value,
        sort: st.sort, theme: st.theme, features: features, pass: $('#ePass').value, status: st.status,
        openAt: $('#eOpen').value, closeAt: $('#eClose').value, audience: audOut(aud)
      } });
      if (st.layout === 'map' && (st.bgNew || st.bgClear)) {
        try { await call('setBoardImage', st.bgNew ? { boardId: r.id, image: st.bgNew } : { boardId: r.id, clear: true }); delete S.imgs['bg_' + r.id]; }
        catch (err) { toast('版面存好了，但底圖沒傳上去：' + err.message, true); go('board', r.id); return; }
      }
      toast('已儲存'); go('board', r.id);
    } catch (e) { toast(e.message, true); btn.disabled = false; }
  };
}

/* ---------- 老師：依學生查詢 ---------- */
async function renderHistory() {
  if (!S.token) { go('home'); return showLogin(); }
  root.innerHTML = '<main><button class="btn ghost" id="hBack" style="margin-bottom:8px">' + ic('back') + '回儀表板</button><h1 class="page-title">依學生查詢</h1>' +
    '<p class="sub">跨所有版面，列出一位學生的貼文和留言（含已隱藏、待審核、已移除）。</p><div id="hPick">' + loading() + '</div><div id="hOut" style="margin-top:18px"></div></main>';
  $('#hBack').onclick = () => go('dash');
  let roster = [];
  try { roster = await call('roster'); } catch (e) { $('#hPick').innerHTML = '<div class="empty">' + esc(e.message) + '</div>'; return; }
  if (S.view !== 'history') return;
  const classes = [...new Set(roster.map(r => r.cls))];
  $('#hPick').innerHTML = '<div class="cls-row" style="margin-top:0">' + classes.map(c => '<button class="btn" data-cls="' + esc(c) + '">' + esc(c) + '</button>').join('') + '</div><div class="names" id="hNames"></div>';
  const pick = cls => {
    $$('#hPick [data-cls]').forEach(b => b.classList.toggle('on', b.dataset.cls === cls));
    $('#hNames').innerHTML = roster.filter(r => r.cls === cls).map(r => '<button data-sid="' + esc(r.sid) + '">' + avatar(r.name, 'student', 'lg') + '<span>' + esc(r.name) + '</span></button>').join('');
    $$('#hNames [data-sid]').forEach(b => b.onclick = () => showHistory(b.dataset.sid));
  };
  $$('#hPick [data-cls]').forEach(b => b.onclick = () => pick(b.dataset.cls));
  if (classes.length === 1) pick(classes[0]);
}
async function showHistory(sid) {
  $('#hOut').innerHTML = loading();
  try {
    const r = await call('studentHistory', { sid: sid });
    const st = r.student;
    const pillOf = s => s === '顯示' ? '' : '<span class="pill ' + (s === '待審核' ? 'warn' : 'off') + '">' + esc(s) + '</span>';
    $('#hOut').innerHTML = '<div style="display:flex;gap:12px;align-items:center;margin-bottom:12px">' + avatar(st.name, 'student', 'lg') + '<div style="flex:1"><b style="font-size:18px">' + esc(st.name) + '</b><div class="sub" style="margin:0">' + esc(st.cls) + '・共 ' + r.items.length + ' 筆</div></div>' +
      (r.items.length ? '<button class="btn" id="hCsv">' + ic('download') + '下載 CSV</button>' : '') + '</div>' +
      (r.items.length ? '<div class="timeline">' + r.items.map(i => '<div class="tl"><span class="dot' + (i.kind === '留言' ? ' c' : '') + '"></span><div class="tt"><div class="hd"><span class="pill accent">' + esc(i.kind) + '</span><b style="color:var(--ink)">' + esc(i.board) + '</b><span>' + relTime(i.time) + '</span>' + pillOf(i.status) + '</div>' +
        (i.title ? '<div style="font-weight:700;margin-top:4px">' + esc(i.title) + '</div>' : '') + (i.body ? '<div class="txt">' + esc(i.body) + '</div>' : '') + linkCard(i.link) +
        (i.file ? '<div class="hd" style="margin-top:6px">' + ic('file') + esc(i.file) + '</div>' : '') + '</div></div>').join('') + '</div>'
        : '<div class="empty"><span class="big">🌙</span>這位學生還沒有貼文或留言。</div>');
    const hc = $('#hCsv');
    if (hc) hc.onclick = () => saveFile(st.cls + '_' + st.name + '_留言牆紀錄.csv', csvText([['時間', '版面', '類型', '標題', '內容', '連結', '附件檔名', '狀態']].concat(
      r.items.map(i => [i.time, i.board, i.kind, i.title, i.body, i.link, i.file, i.status]))));
  } catch (e) { $('#hOut').innerHTML = '<div class="empty">' + esc(e.message) + '</div>'; }
}

/* ---------- 啟動 ---------- */
async function boot() {
  setTheme('ocean');
  if (!CFG.API_URL) {
    root.innerHTML = '<main><div class="picker" style="text-align:center"><div style="font-size:44px">🛠️</div><h1>留言牆還在準備中</h1><p class="sub">後端網址還沒接上，請老師稍等。</p></div></main>';
    return;
  }
  root.innerHTML = '<main>' + loading() + '</main>';
  try { S.cfg = await call('init'); } catch (e) { root.innerHTML = '<main><div class="empty"><span class="big">📡</span>' + esc(e.message) + '</div></main>'; return; }
  if (S.token) { try { await call('checkToken'); } catch (e) { S.token = ''; store.set('jgp2_token', null); } }
  if (S.me && !(S.cfg.classes[S.me.cls] || []).some(s => s.sid === S.me.sid)) { S.me = null; store.set('jgp2_me', null); }
  if (S.me) { const hit = (S.cfg.classes[S.me.cls] || []).find(s => s.sid === S.me.sid); if (hit && hit.masked !== S.me.masked) { S.me.masked = hit.masked; store.set('jgp2_me', S.me); } }
  renderMe();
  if (BOOT.t && !S.token) { go('home'); return showLogin(); }
  if (BOOT.b && (S.token || S.me)) return go('board', BOOT.b);
  go(S.token ? 'dash' : 'home');
}
/* ---------- v2.6：移除版面、在版面裡管分欄分列 ---------- */
function secWord(layout) { return layout === 'rows' ? '列' : '欄'; }

async function removeBoard(id, title) {
  const ok = await confirmBox('移除「' + (title || '這個版面') + '」？',
    '版面會從儀表板和學生首頁消失，你和學生都打不開。附件資料夾會移到你雲端硬碟的垃圾桶，30 天內可以救回；試算表的貼文紀錄會留著。', '移除版面');
  if (!ok) return;
  try { await call('removeBoard', { boardId: id }); toast('已移除版面'); go('dash'); }
  catch (e) { toast(e.message, true); }
}

function askText(title, value, okLabel, hint) {
  return new Promise(resolve => {
    const o = dialog('<div class="dh"><h2>' + esc(title) + '</h2></div><div class="db"><input class="inp" id="askIn" maxlength="40" value="' + esc(value || '') + '">' +
      (hint ? '<p class="hint">' + esc(hint) + '</p>' : '') + '</div>' +
      '<div class="df"><button class="btn" data-no>取消</button><button class="btn primary" data-yes>' + esc(okLabel) + '</button></div>');
    const inp = $('#askIn', o);
    const done = v => { closeDialog(); resolve(v); };
    $('[data-no]', o).onclick = () => done(null);
    $('[data-yes]', o).onclick = () => done(inp.value.trim());
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); done(inp.value.trim()); } });
    inp.focus();
  });
}

async function sectionAdd(b) {
  const w = secWord(b.layout);
  const name = await askText('新增一' + w, '', '新增', '例如：觀察、提問、我的發現');
  if (!name) return;
  return teacherAct('editSections', { boardId: b.id, op: 'add', name: name }, '已新增「' + name + '」');
}

function sectionMenu(b, sec) {
  const w = secWord(b.layout), secs = b.sections, i = secs.indexOf(sec);
  const before = b.layout === 'rows' ? '往上移' : '往左移', after = b.layout === 'rows' ? '往下移' : '往右移';
  const o = dialog('<div class="dh"><h2>「' + esc(sec) + '」這一' + w + '</h2><button class="btn icon ghost" data-x aria-label="關閉">' + ic('x') + '</button></div>' +
    '<div class="db secacts"><button class="btn" data-s="rename">' + ic('edit') + '改名稱</button>' +
    (i > 0 ? '<button class="btn" data-s="up">' + ic('move') + before + '</button>' : '') +
    (i < secs.length - 1 ? '<button class="btn" data-s="down">' + ic('move') + after + '</button>' : '') +
    (secs.length > 1 ? '<button class="btn danger" data-s="remove">' + ic('trash') + '移除這一' + w + '</button>' : '') + '</div>');
  $$('[data-x]', o).forEach(x => x.onclick = closeDialog);
  $$('[data-s]', o).forEach(btn => btn.onclick = async () => {
    const k = btn.dataset.s;
    closeDialog();
    if (k === 'rename') {
      const name = await askText('改名稱', sec, '改好了');
      if (name && name !== sec) return teacherAct('editSections', { boardId: b.id, op: 'rename', from: sec, name: name }, '已改成「' + name + '」');
      return;
    }
    if (k === 'up' || k === 'down') return teacherAct('editSections', { boardId: b.id, op: 'move', from: sec, dir: k === 'up' ? -1 : 1 }, '已移動');
    if (k === 'remove') {
      const to = secs[i === 0 ? 1 : 0];
      const n = S.data.posts.filter(p => p.section === sec).length;
      const ok = await confirmBox('移除「' + sec + '」這一' + w + '？', n ? '裡面的 ' + n + ' 則貼文會搬到「' + to + '」，不會不見。' : '這一' + w + '目前沒有貼文。', '移除');
      if (ok) return teacherAct('editSections', { boardId: b.id, op: 'remove', from: sec }, '已移除「' + sec + '」');
    }
  });
}



/* ---------- v2.7：版面範本、時間軸、底圖 ---------- */
const TEMPLATE_BASE = { studentPost: true, studentComment: true, allowImage: true, allowLink: true, allowLike: true, seeOthers: true, showName: true };
const TEMPLATES = [
  { name: 'KWL', icon: '💡', hint: '知道／想知道／學到', layout: 'columns', sections: ['我知道的', '我想知道的', '我學到的'], desc: '先寫你已經知道的，再寫你想知道的；這個單元結束後，回來補上你學到的。' },
  { name: '觀察提問發現', icon: '🔍', hint: '探究三步驟', layout: 'columns', sections: ['我觀察到', '我的問題', '我的發現'], desc: '一則貼文只寫一件事。觀察要寫看到什麼，問題要能去查、去試。' },
  { name: '正反辯論', icon: '💬', hint: '贊成／反對／還在想', layout: 'columns', sections: ['贊成', '反對', '還在想'], desc: '先選立場，再寫一個理由和一個證據。看到不同意的，用留言回應對方的理由。' },
  { name: '任務看板', icon: '🧩', hint: '待辦／進行中／完成', layout: 'columns', sections: ['待辦', '進行中', '完成'], sort: 'manual', desc: '把小組的工作寫成一張張卡片，做到哪裡就請老師移到哪一欄。' },
  { name: '出口卡', icon: '⭐', hint: '下課前的回顧', layout: 'columns', sections: ['今天學到', '還不太懂', '想問老師'], desc: '下課前三分鐘，每一欄各寫一句。只有老師看得到你的卡片。', features: { seeOthers: false, allowImage: false, allowLink: false, allowLike: false } },
  { name: '時間軸', icon: '📚', hint: '照時間排成一條線', layout: 'timeline', sort: 'old', desc: '每則貼文填一個「時間點」，例如年份或第幾天，貼文會沿著時間線排開。' },
  { name: '底圖釘選', icon: '🗺️', hint: '把發現釘在圖上', layout: 'map', desc: '在底圖上點一下你找到東西的位置，把你的發現釘上去。' }
];

function mapHtml(d, T) {
  const b = d.board;
  if (!b.bg) return '<div class="empty"><span class="big">🗺️</span>' + (T ? '還沒有底圖，到「設定」選一張圖。' : '老師還沒放底圖。') + '</div>' +
    (d.posts.length ? '<div class="stream">' + d.posts.map(cardHtml).join('') + '</div>' : '');
  const placed = d.posts.filter(p => p.pos), loose = d.posts.filter(p => !p.pos);
  let h = '<div class="mapbox" id="mapBox"><img id="mapImg" alt="底圖">' +
    placed.map((p, i) => '<button class="pin' + (p.color ? ' pc-' + p.color : '') + '" style="left:' + p.pos.x + '%;top:' + p.pos.y + '%" data-act="gopin" data-id="' + esc(p.id) + '" title="' + esc(p.title || '貼文') + '">' + (i + 1) + '</button>').join('') + '</div>';
  if (placed.length) h += '<div class="maplist">' + placed.map((p, i) => '<div class="mapitem"><span class="pnum">' + (i + 1) + '</span>' + cardHtml(p) + '</div>').join('') + '</div>';
  if (loose.length) h += '<div class="section-h">還沒釘到圖上（' + loose.length + '）</div><div class="maplist">' + loose.map(cardHtml).join('') + '</div>';
  if (!d.posts.length) h += '<div class="empty">還沒有貼文，按右下角的＋，再點圖上的位置釘上去。</div>';
  return h;
}

async function loadMapImage(b) {
  const img = $('#mapImg'); if (!img) return;
  const key = 'bg_' + b.id;
  if (!S.imgs[key]) {
    try { const r = await call('getBoardImage', { boardId: b.id, pass: S.passes[b.id] || '' }); if (r.url) S.imgs[key] = r.url; } catch (e) { /* 讀不到就留灰底 */ }
  }
  const now = $('#mapImg');
  if (now && S.imgs[key]) now.src = S.imgs[key];
  if (S.placing) { const mb = $('#mapBox'); if (mb) mb.classList.add('placing'); }
}


/* ---------- v2.7.1：貼文選單浮在最上層，太長可以捲動 ---------- */
function placeMenu(btn, m) {
  const r = btn.getBoundingClientRect(), vw = window.innerWidth || 1024, vh = window.innerHeight || 768;
  m.style.position = 'fixed'; m.style.right = 'auto'; m.style.maxHeight = '';
  const w = m.offsetWidth || 190, h = m.scrollHeight || 0;
  const below = vh - r.bottom - 12, above = r.top - 12;
  let top;
  if (h <= below || below >= above) { top = r.bottom + 4; m.style.maxHeight = Math.max(180, below) + 'px'; }
  else { const mh = Math.max(180, above); m.style.maxHeight = mh + 'px'; top = Math.max(8, r.top - 4 - Math.min(h, mh)); }
  m.style.left = Math.max(8, Math.min(r.right - w, vw - w - 8)) + 'px';
  m.style.top = top + 'px';
}
window.addEventListener('scroll', e => {
  if (e.target && e.target.closest && e.target.closest('.menu')) return;
  $$('.menu').forEach(x => x.classList.add('hidden'));
}, true);
window.addEventListener('resize', () => $$('.menu').forEach(x => x.classList.add('hidden')));

document.addEventListener('visibilitychange', () => { if (!document.hidden && S.view === 'board' && !S.poll) loadBoard(false); });
window.__padlet = { S: S, go: go, loadBoard: loadBoard };
boot();
})();
