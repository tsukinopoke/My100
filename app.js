/* My100 v4 — まだ知らない自分に、出会おう。 */
(() => {
'use strict';
const CFG = window.MY100_CONFIG || {};
const GOOGLE_CLIENT_ID = CFG.googleClientId || '';
const FEEDBACK_URL = CFG.feedbackUrl || '';
const FEEDBACK_ENV = CFG.feedbackEnvEntry || '';
const IDEA_URL = CFG.ideaFormUrl || '', IDEA_ENTRY = CFG.ideaEntry || '', IDEA_CAT_ENTRY = CFG.ideaCatEntry || '';
const IDEAS = window.MY100_IDEAS || {}, QS = window.MY100_QUESTIONS || [];
const APP_URL = CFG.appUrl || (location.protocol === 'https:' && !/claude/.test(location.host) ? location.origin + location.pathname.replace(/index\.html$/, '') : '');
const DEF_TAGS = CFG.hashtags || '#My100 #やりたいこと100';
const VERSION = '4.13.0';
const FOLDER = '今年やりたい100のこと';   // 前のバージョンと同じフォルダを使う
const DATA_FILE = 'data-v4.json';
const LEGACY_FILE = 'data.json';

/* ========== 小さな道具 ========== */
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clone = o => JSON.parse(JSON.stringify(o));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const ds = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const today = () => ds(new Date());
const addDays = (s, n) => { const d = new Date(s + 'T00:00:00'); d.setDate(d.getDate() + n); return ds(d); };
const daysTo = s => Math.round((new Date(s + 'T00:00:00') - new Date(today() + 'T00:00:00')) / 864e5);
const WD = '日月火水木金土';
const fmtD = s => !s ? '日付なし' : s.length === 7 ? `${+s.slice(5, 7)}月ごろ` : `${+s.slice(5, 7)}月${+s.slice(8, 10)}日`;
const mdw = s => s ? `${+s.slice(5, 7)}/${+s.slice(8, 10)}（${WD[new Date(s + 'T00:00:00').getDay()]}）` : '';
const yen = n => '¥' + Math.round(+n || 0).toLocaleString('ja-JP');
const svg = (p, w = 1.8) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${p}"/></svg>`;
const ICO = { more: 'M5 12h.01M12 12h.01M19 12h.01', lock: 'M7 11V8a5 5 0 0 1 10 0v3 M5.5 11h13v9h-13z', share: 'M12 15V4 M8 8l4-4 4 4 M5 13v6h14v-6', plus: 'M12 5v14M5 12h14', cal: 'M4 6h16v14H4z M4 10h16 M8 3.5v4 M16 3.5v4', paste: 'M9 4h6v3H9z M7 5H5v15h14V5h-2 M9 12h6 M9 16h4', idea: 'M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1 M12 9l1 2 2 1-2 1-1 2-1-2-2-1 2-1z' };
const CHECK = svg('M5 12.5l4.5 4.5L19 7.5', 3);
const SP = /\|\|(.+?)\|\|/g;
const spSplit = a => { const i = a.indexOf('|'); return i < 0 ? [a, ''] : [a.slice(0, i), a.slice(i + 1)]; };
const txt = s => esc(s).replace(SP, (m, a) => { const [r, al] = spSplit(a); return al ? `<span class="spl alt" data-act="reveal" title="タップで中身を見る"><span class="a">${al}</span><span class="r">${r}</span></span>` : `<span class="spl" data-act="reveal">${r}</span>`; });
const mask = s => String(s ?? '').replace(SP, (m, a) => spSplit(a)[1] || '●●●');
const plain = s => String(s ?? '').replace(SP, (m, a) => spSplit(a)[0]);
const norm = s => plain(s).replace(/[\s　・、。!！?？]/g, '').toLowerCase();

/* ========== 年（年度にも対応） ========== */
const ys0 = () => (S && +S.yearStart) || 1;
function yearOf(d) { if (!d) return curY(); const y = +d.slice(0, 4), m = d.length >= 7 ? +d.slice(5, 7) : 1; return ys0() === 1 ? y : (m >= ys0() ? y : y - 1); }
function curY() { const d = new Date(); const y = d.getFullYear(), m = d.getMonth() + 1; return ys0() === 1 ? y : (m >= ys0() ? y : y - 1); }
const yl = y => y == null ? 'いつか' : ys0() === 1 ? `${y}年` : `${y}年度`;
const rel = y => { const c = curY(); return y === c ? '今年' : y === c + 1 ? '来年' : y > c ? `${y - c}年後` : `${c - y}年前`; };

/* ========== カテゴリー・タイプ・状態 ========== */
const BASE_CATS = [['travel', '旅行'], ['outing', 'おでかけ・季節'], ['hobby', '趣味'], ['study', '学習'], ['work', '仕事'], ['health', '健康'], ['people', '人間関係'], ['shopping', '買い物'], ['life', '生活'], ['beauty', '美容'], ['money', 'お金'], ['other', 'その他']];
const BASE_IDS = BASE_CATS.map(c => c[0]);
const CCOL = { travel: ['#dfe9fb', '#4f74c8'], outing: ['#e4f0f7', '#3f7f9e'], hobby: ['#ece6ff', '#6b5fd6'], study: ['#e6e2fb', '#5d51c9'], work: ['#e3e9f4', '#53627f'], health: ['#e2f1ec', '#3d8a72'], people: ['#f5e6ee', '#a5587a'], shopping: ['#efe8fa', '#7d5cc0'], life: ['#f4efe2', '#8b7444'], beauty: ['#f3e6f5', '#9a5aa8'], money: ['#e8eef6', '#4f6a8f'], other: ['#ecebf2', '#6c6b78'] };
const CATURL = {};
const PICKS = [...BASE_IDS.map(k => ['cat_' + k, `img/cat_${k}.jpg`]), ...['once', 'habit', 'cert', 'long'].map(k => ['type_' + k, `img/type_${k}.jpg`]), ['unknown', 'img/unknown.jpg'], ['found', 'img/found.jpg'], ['complete', 'img/complete.jpg'], ['hero', 'img/hero.jpg']];
const catImg = id => { if (CATURL[id]) return CATURL[id]; const c = S.cats && S.cats.find(x => x.id === id); if (c && c.img) { const p = PICKS.find(x => x[0] === c.img); if (p) return p[1]; } return `img/cat_${BASE_IDS.includes(id) ? id : 'other'}.jpg`; };
async function loadCatImgs() { let ch = false; for (const c of S.cats) { if (c.pid) { const v = await phGet(c.pid); if (v && CATURL[c.id] !== v) { CATURL[c.id] = v; ch = true; } } else if (CATURL[c.id]) { delete CATURL[c.id]; ch = true; } } if (ch) render(); }
const catName = id => { const c = S.cats.find(x => x.id === id); return c ? c.name : '未分類'; };
const catCol = id => CCOL[id] || ['#ecebf2', '#6c6b78'];
const SUGGEST = [[/花火|祭り|祭|プール|花見|桜|紅葉|イルミ|遊園地|テーマパーク|水族館|動物園|フェス|BBQ|バーベキュー|ピクニック|初詣|紅葉狩り|いちご狩り|ぶどう狩り|海水浴|蛍|クリスマス|ハロウィン|雪まつり|浴衣/, 'outing'], [/合格|資格|検定|英検|TOEIC|TOEFL|漢検|簿記|試験|勉強|学ぶ|講座|英語|読む|本を|読書/, 'study'], [/旅|行く|旅行|海外|温泉|観光|ホテル|キャンプ|登る|見に/, 'travel'], [/仕事|転職|昇進|副業|起業|プレゼン/, 'work'], [/走|ジム|ヨガ|健康|ダイエット|筋トレ|マラソン|歩く|睡眠|運動/, 'health'], [/家族|友達|彼氏|彼女|親|会う|プレゼント|誕生日|サプライズ/, 'people'], [/買う|購入|ほしい|欲しい|手に入れ/, 'shopping'], [/貯金|貯める|投資|万円|節約|お金|NISA/, 'money'], [/美容|ネイル|髪|コスメ|スキンケア|エステ|脱毛/, 'beauty'], [/部屋|引っ越|料理|掃除|家事|インテリア|片付け/, 'life'], [/ライブ|映画|ゲーム|写真|絵|作る|音楽|推し|趣味|陶芸|手芸|ピアノ/, 'hobby']];
const suggestCat = t => { for (const [re, id] of SUGGEST) if (re.test(t)) return id; return ''; };
const TYPES = { once: ['単発', '一度やれば達成'], habit: ['習慣', 'くり返して身につける'], cert: ['資格・期限', '期限や試験日がある'], long: ['長期', '何年かかけて進める'] };
const typeImg = t => `img/type_${TYPES[t] ? t : 'once'}.jpg`;
const ST = { todo: '未着手', doing: '進行中', ongoing: '継続中', done: 'できた', rest: 'おやすみ', released: '手放した', missed: '今回は届かなかった' };
const EXCL = ['rest', 'released', 'missed'];
const isActive = g => !['done', ...EXCL].includes(g.status);
const MILES = [[10, 'はじまりの光'], [25, 'ひとつめの結晶'], [50, 'プリズムの棚'], [100, '百の光'], [200, '光の回廊'], [300, '結晶の森'], [500, 'まだ知らない自分'], [1000, '光そのもの']];
const SEASONS = { '春': [3, 4, 5], '夏': [6, 7, 8], '秋': [9, 10, 11], '冬': [12, 1, 2], '桜': [3, 4], '花火': [7, 8], '紅葉': [10, 11], 'クリスマス': [12], '年末年始': [12, 1] };

/* ========== データ ========== */
const blank = () => ({ v: 4, name: '', goals: [], logs: [], wins: [], mems: [], cats: BASE_CATS.map(([id, name]) => ({ id, name, base: true, u: 1 })), who: ['ひとり', '友達', '恋人', '家族'], years: [], yearStart: 1, deleted: {}, photoMap: {}, sample: false, yon: {}, yoff: {} });
let S = blank();
let M = { sentIdeas: [], linked: false, folderId: null, photoFolderId: null, dataId: null, legacyId: null, lastSync: 0, trash: [], lastYear: null };
const V = { view: 'home', year: null, sub: 'list', tab: 'todo', cat: '', q: '', fwhen: 'some', scope: 'year', dexCat: '', rv: 'year', reveal: false, swapFrom: null };
let HS = null, fresh = false, D = null, added = [], removed = [], undoStack = [];

function mkGoal(o) {
  const y = curY();
  return Object.assign({ id: uid(), title: '', cat: '', type: 'once', status: 'todo', special: false, secret: false, budget: 0, spent: 0, who: [], date: '', months: [], season: '',
    habit: { freq: 'week', per: 0, goal: 0, dows: [], n: 2 }, cover: '', cert: { exam: '', deadline: '' }, long: { start: y, end: y, unit: '', target: 0, current: 0, steps: [] },
    years: [], regYear: y, hist: [], c: Date.now(), u: Date.now() }, o);
}
function fixGoal(g) {
  const d = mkGoal({});
  for (const k of Object.keys(d)) if (g[k] === undefined) g[k] = d[k];
  g.habit = Object.assign(d.habit, g.habit); g.cert = Object.assign(d.cert, g.cert); g.long = Object.assign(d.long, g.long);
  if (!Array.isArray(g.long.steps)) g.long.steps = [];
  if (!TYPES[g.type]) g.type = 'once'; if (!ST[g.status]) g.status = 'todo';
  return g;
}
/* 前のバージョン（v3）のデータを、新しい形に移す。IDは決まった形で作るので、何回移しても重ならない */
function migrate(d) {
  if (!d) return null;
  if (d.v >= 4 && Array.isArray(d.goals)) { const o = Object.assign(blank(), d); o.goals.forEach(fixGoal); for (const c of blank().cats) if (!o.cats.find(x => x.id === c.id)) o.cats.push(c); return o; }
  const o = blank(); o.name = d.name || ''; o.who = d.who && d.who.length ? d.who : o.who; o.deleted = d.deleted || {}; o.photoMap = d.photoMap || {}; o.sample = !!d.sample;
  const map = { travel: 'travel', learn: 'study', body: 'health', people: 'people', life: 'life', none: '' };
  const oldN = { food: '食べもの', make: '制作', event: 'イベント', exp: '体験', music: '音楽・推し' };
  const ys = new Set((d.years || []).filter(y => typeof y === 'number'));
  for (const i of d.items || []) {
    let cat = map[i.cat];
    if (cat === undefined) { const nm = oldN[i.cat] || 'その他'; let c = o.cats.find(x => x.name === nm); if (!c) { c = { id: 'c_' + i.cat, name: nm, u: 1 }; o.cats.push(c); } cat = c.id; }
    const type = i.type === 'habit' ? 'habit' : i.type === 'count' ? 'long' : 'once';
    const st = i.status === 'doing' && type === 'habit' ? 'ongoing' : (ST[i.status] ? i.status : 'todo');
    const g = mkGoal({ id: i.id, title: i.title || '', cat, type, status: st, special: !!i.fav, secret: !!i.secret, budget: +i.budget || 0, spent: +i.spent || 0, who: i.who || [], date: i.date || '', months: i.months || [], season: i.season || '', c: i.c || i.u || 1, u: i.u || 1, sample: i.sample });
    g.years = i.year != null ? [{ y: i.year, st: 'in' }] : []; g.regYear = i.year ?? curY();
    if (type === 'habit') g.habit = { freq: 'week', per: +i.hweek || 0, goal: +i.hgoal || 0 };
    if (type === 'long') g.long = { start: i.year ?? curY(), end: i.year ?? curY(), unit: (i.goal && i.goal.unit) || '', target: +(i.goal && i.goal.target) || 0, current: +(i.goal && i.goal.current) || 0, steps: [] };
    o.goals.push(g);
    (i.hdays || []).forEach(x => o.logs.push({ id: 'h_' + i.id + '_' + x, gid: g.id, d: x, kind: 'habit', t: '', u: 1 }));
    (i.log || []).forEach(l => o.logs.push({ id: l.id || ('l_' + i.id + '_' + l.d), gid: g.id, d: l.d, kind: 'note', t: l.t || '', n: l.n ?? null, u: 1 }));
    if (i.status === 'done') o.wins.push({ id: 'w_' + i.id, gid: g.id, date: i.doneDate || '', year: i.year ?? curY(), u: 1 });
    if (i.memo || (i.photos || []).length) o.mems.push({ id: 'm_' + i.id, gid: g.id, d: i.doneDate || '', text: i.memo || '', photos: i.photos || [], u: 1 });
    if (i.year != null) ys.add(i.year);
  }
  o.years = [...ys];
  return o;
}

const G = id => S.goals.find(g => g.id === id);
const memIn = (g, y) => g.years.find(m => m.y === y);
const planY = g => { const a = g.years.filter(m => m.st === 'in').map(m => m.y); return a.length ? Math.max(...a) : null; };
const yGoals = (y, st = 'in') => S.goals.filter(g => g.years.some(m => m.y === y && m.st === st));
const winOf = g => S.wins.find(w => w.gid === g.id);
const memsOf = g => S.mems.filter(m => m.gid === g.id).sort((a, b) => (a.d || '').localeCompare(b.d || ''));
const logsOf = g => S.logs.filter(l => l.gid === g.id && l.kind !== 'habit').sort((a, b) => (b.d || '').localeCompare(a.d || ''));
const photosOf = g => memsOf(g).flatMap(m => m.photos || []);
const someday = () => S.goals.filter(g => planY(g) == null && isActive(g));
const weekStart = d => { const x = new Date(d + 'T00:00:00'); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return ds(x); };
const dow = d => new Date(d + 'T00:00:00').getDay();
const hDays = g => [...new Set(S.logs.filter(l => l.gid === g.id && l.kind === 'habit').map(l => l.d))].sort();
const FREQ = { day: '毎日', week: '週に○回', dows: '曜日を決める', every: '○日おき', month: '月に○回' };
function habitStat(g) {
  const L = hDays(g), set = new Set(L), t = today(), h = g.habit, f = h.freq || 'week', ws = weekStart(t);
  let streak = 0, c = set.has(t) ? t : addDays(t, -1); while (set.has(c)) { streak++; c = addDays(c, -1); }
  let best = 0, run = 0, prev = null; for (const d of L) { run = prev && addDays(prev, 1) === d ? run + 1 : 1; best = Math.max(best, run); prev = d; }
  const wk = L.filter(d => d >= ws && d <= t).length, mo = L.filter(d => d.slice(0, 7) === t.slice(0, 7)).length, done = set.has(t);
  let label = '今週', period = wk, target = +h.per || 0, due = !done, extra = '', sched = true;
  if (f === 'day') { label = '今日'; period = done ? 1 : 0; target = 1; }
  else if (f === 'week') due = !done && (!target || wk < target);
  else if (f === 'month') { label = '今月'; period = mo; due = !done && (!target || mo < target); }
  else if (f === 'dows') {
    const dw = h.dows || []; target = dw.length; sched = dw.includes(dow(t));
    let passed = 0; for (let d = ws; d <= t; d = addDays(d, 1)) if (dw.includes(dow(d))) passed++;
    const behind = Math.max(0, passed - wk), fur = L.filter(d => d >= ws && d <= t && !dw.includes(dow(d))).length;
    due = !done && wk < target && (sched || behind > 0);
    if (!done && !sched && behind > 0) extra = '今日やれば振替'; else if (fur) extra = `振替${fur}回`;
  } else if (f === 'every') {
    const n = Math.max(1, +h.n || 2), last = L.filter(d => d < t).pop(), next = last ? addDays(last, n) : t;
    label = ''; target = 0; due = !done && next <= t;
    extra = done ? '今日やった' : next < t ? `予定より${-daysTo(next)}日おくれ` : next === t ? '今日の番' : `次は${mdw(next)}`;
  }
  let wstreak = 0;
  if ((f === 'week' || f === 'dows') && target) { if (wk >= target) wstreak = 1; let w = addDays(ws, -7); while (L.filter(d => d >= w && d < addDays(w, 7)).length >= target) { wstreak++; w = addDays(w, -7); } }
  return { total: set.size, streak, best, period, target, label, today: done, due, extra, mo, wstreak, sched, days: L };
}
function habitLine(g) {
  const h = habitStat(g), parts = [];
  if (g.habit.freq === 'day') parts.push(h.today ? '今日OK' : '今日まだ'); else if (h.label) parts.push(`${h.label}${h.period}${h.target ? '/' + h.target : ''}回`);
  if (h.extra) parts.push(h.extra);
  if (h.wstreak > 1) parts.push(`${h.wstreak}週連続`); else if (h.streak > 1) parts.push(`連続${h.streak}日`);
  parts.push(`合計${h.total}${+g.habit.goal ? '/' + g.habit.goal : ''}日`);
  return parts.join(' · ');
}
const freqTxt = g => { const h = g.habit, f = h.freq || 'week'; return f === 'day' ? '毎日' : f === 'week' ? `週${h.per || '○'}回` : f === 'month' ? `月${h.per || '○'}回` : f === 'every' ? `${h.n || 2}日おき` : '毎週' + [1, 2, 3, 4, 5, 6, 0].filter(i => (h.dows || []).includes(i)).map(i => '日月火水木金土'[i]).join('・'); };
const runTxt = (g, h) => ['week', 'dows'].includes(g.habit.freq) && h.wstreak ? `${h.wstreak}週連続で達成中` : `最長${h.best}日連続`;
const coverOf = g => g.cover || photosOf(g)[0] || '';
const certHours = g => S.logs.filter(l => l.gid === g.id && +l.h).reduce((a, l) => a + (+l.h), 0);
function yStat(y) {
  const L = yGoals(y), den = L.filter(g => !EXCL.includes(g.status)), done = L.filter(g => g.status === 'done');
  return { n: L.length, den: den.length, done: done.length, rate: den.length ? Math.round(done.length / den.length * 100) : 0, doing: L.filter(g => ['doing', 'ongoing'].includes(g.status)).length, rest: L.filter(g => EXCL.includes(g.status)).length, habit: L.filter(g => g.type === 'habit').length };
}
const allYears = () => [...new Set([...S.years, ...S.goals.flatMap(g => g.years.map(m => m.y))])].sort((a, b) => a - b);
const listMade = y => S.years.includes(y);
function ensureYear(y) { if (y != null && !S.years.includes(y)) { S.years.push(y); S.yon[y] = Date.now(); } }
function dropYear(y) { S.years = S.years.filter(v => v !== y); S.yoff[y] = Date.now(); }
const touch = o => { o.u = Date.now(); return o; };
function hist(g, what, from, to) { g.hist.push({ at: Date.now(), what, from: String(from ?? ''), to: String(to ?? '') }); if (g.hist.length > 80) g.hist.splice(0, g.hist.length - 80); }
function snap() { undoStack.push(JSON.stringify(S)); if (undoStack.length > 15) undoStack.shift(); }
function undo() { const u = undoStack.pop(); if (!u) { toast('元に戻せる操作はありません'); return; } const keep = S.photoMap; S = JSON.parse(u); S.photoMap = Object.assign({}, S.photoMap, keep); if (!$('#modal').hidden) closeModal(true); persist(); render(); loadCatImgs(); toast(undoStack.length ? '元に戻しました（もう一度押すと、さらに前へ）' : '元に戻しました', undoStack.length ? undo : null, 'さらに戻す'); }
function setYear(g, y) {
  const before = planY(g), cy = curY();
  g.years = g.years.filter(m => m.st !== 'in' || m.y === y || (m.y < cy && listMade(m.y) && (m.st = 'moved')));
  if (y != null) { const m = memIn(g, y); if (m) m.st = 'in'; else g.years.push({ y, st: 'in' }); }
  if (before !== y) hist(g, '予定の年', yl(before), yl(y));
}
function delGoal(g) {
  const t = Date.now(); S.deleted[g.id] = t;
  for (const k of ['logs', 'wins', 'mems']) S[k] = S[k].filter(x => { if (x.gid === g.id) { S.deleted[x.id] = t; return false; } return true; });
  S.goals = S.goals.filter(x => x.id !== g.id);
}
const findDup = (title, exceptId) => { const n = norm(title); return n ? S.goals.find(g => g.id !== exceptId && norm(g.title) === n && g.status !== 'released') : null; };

/* ========== この端末への保存（IndexedDB） ========== */
let db = null; const mem = {}, pcache = {};
function openDB() { return new Promise(res => { try { const r = indexedDB.open('yaritai100', 1); r.onupgradeneeded = () => { const d = r.result; d.createObjectStore('kv'); d.createObjectStore('photos'); }; r.onsuccess = () => res(r.result); r.onerror = () => res(null); r.onblocked = () => res(null); } catch (e) { res(null); } }); }
function tx(store, mode, fn) { return new Promise(res => { if (!db) return res(undefined); try { const t = db.transaction(store, mode); const r = fn(t.objectStore(store)); t.oncomplete = () => res(r && r.result); t.onerror = () => res(undefined); } catch (e) { res(undefined); } }); }
const kvGet = k => tx('kv', 'readonly', s => s.get(k));
const kvSet = (k, v) => tx('kv', 'readwrite', s => s.put(v, k));
async function phLocal(id) { if (pcache[id]) return pcache[id]; const v = db ? await tx('photos', 'readonly', s => s.get(id)) : mem[id]; if (v) pcache[id] = v; return v; }
async function phSet(id, v) { pcache[id] = v; if (db) await tx('photos', 'readwrite', s => s.put(v, id)); else mem[id] = v; }
async function phGet(id) { let v = await phLocal(id); if (!v && S.photoMap[id] && hasTok()) { try { const r = await api('files/' + S.photoMap[id] + '?alt=media'); v = await b2d(new Blob([await r.blob()], { type: 'image/jpeg' })); await phSet(id, v); } catch (e) { } } return v; }
async function phDrop(id) { delete pcache[id]; if (db) await tx('photos', 'readwrite', s => s.delete(id)); else delete mem[id]; if (S.photoMap[id]) { M.trash.push(S.photoMap[id]); delete S.photoMap[id]; saveMeta(); } }
async function gcPhotos() { if (!db) return; const keys = await tx('photos', 'readonly', s => s.getAllKeys()) || []; const used = new Set([...S.mems.flatMap(m => m.photos || []), ...S.goals.map(g => g.cover).filter(Boolean), ...S.cats.map(c => c.pid).filter(Boolean)]); for (const k of keys) if (!used.has(k)) await phDrop(k); for (const k of Object.keys(S.photoMap)) if (!used.has(k)) { M.trash.push(S.photoMap[k]); delete S.photoMap[k]; } saveMeta(); }
async function phAll() { if (!db) return { ...mem }; const k = await tx('photos', 'readonly', s => s.getAllKeys()) || []; const v = await tx('photos', 'readonly', s => s.getAll()) || []; const o = {}; k.forEach((x, i) => o[x] = v[i]); return o; }
let st = null;
function persist() { if (db) kvSet('data4', clone(S)); clearTimeout(st); if (hasTok()) st = setTimeout(sync, 1500); else if (M.linked) setSync('need'); }
function saveMeta() { if (db) kvSet('meta', clone(M)); }
async function fillImgs(root) { for (const im of root.querySelectorAll('img[data-pid]')) { const v = await phGet(im.dataset.pid); if (v) im.src = v; } }

/* ========== サンプル ========== */
function seed() {
  const y = curY(), p = y - 1, t = today();
  const add = (o, yrs) => { const g = mkGoal(Object.assign({ sample: true }, o)); g.years = yrs.map(v => typeof v === 'number' ? { y: v, st: 'in' } : v); g.regYear = (g.years[0] || { y }).y; S.goals.push(g); return g; };
  const win = (g, date, year) => S.wins.push({ id: uid(), gid: g.id, date, year, u: Date.now() });
  const g1 = add({ title: 'TOEICで800点を取る', cat: 'study', type: 'cert', status: 'doing', cert: { exam: addDays(t, 23), deadline: '' } }, [{ y: p, st: 'moved' }, y]);
  S.logs.push({ id: uid(), gid: g1.id, d: addDays(t, -3), kind: 'note', t: 'リスニング模試1回分', h: 2, u: 1 }, { id: uid(), gid: g1.id, d: addDays(t, -1), kind: 'note', t: '単語アプリで復習', h: 1, u: 1 });
  const g2 = add({ title: '朝ヨガを習慣にする', cat: 'health', type: 'habit', status: 'ongoing', habit: { freq: 'dows', per: 0, goal: 100, dows: [1, 3, 5], n: 2 } }, [y]);
  for (let n = 1; n < 200; n++) { const d = addDays(t, -n); if ([1, 3, 5].includes(dow(d)) ? (n * 7) % 10 < 8 : (n * 3) % 11 === 0) S.logs.push({ id: 'h_' + g2.id + '_' + d, gid: g2.id, d, kind: 'habit', t: '', u: 1 }); }
  const g4 = add({ title: '寝る前に3行日記', cat: 'life', type: 'habit', status: 'ongoing', habit: { freq: 'day', per: 0, goal: 365, dows: [], n: 2 } }, [y]);
  for (let n = 1; n < 120; n++) { const d = addDays(t, -n); if ((n * 5) % 9 !== 0) S.logs.push({ id: 'h_' + g4.id + '_' + d, gid: g4.id, d, kind: 'habit', t: '', u: 1 }); }
  const g3 = add({ title: '本を50冊読む', cat: 'hobby', type: 'long', status: 'doing', long: { start: y, end: y, unit: '冊', target: 50, current: 33, steps: [{ id: uid(), t: '20冊読む', done: true }, { id: uid(), t: '40冊読む', done: false }] } }, [y]);
  S.logs.push({ id: uid(), gid: g3.id, d: addDays(t, -5), kind: 'note', t: '||あや|友達||おすすめの小説が最高だった', n: 33, u: 1 });
  add({ title: 'ホームパーティーを開く', cat: 'people', date: addDays(t, 3), budget: 3000, who: ['友達'] }, [y]);
  add({ title: '京都で桜を見る', cat: 'travel', months: [4], season: '桜', budget: 30000, who: ['家族'] }, [y]);
  add({ title: 'サウナでととのう', cat: 'health', budget: 2000 }, [y]);
  add({ title: '新しいカメラを買う', cat: 'shopping', budget: 80000 }, [y]);
  const a = add({ title: '陶芸体験をする', cat: 'hobby', status: 'done', spent: 5500, special: true }, [y]); win(a, y + '-06-14', y);
  S.mems.push({ id: uid(), gid: a.id, d: y + '-06-14', text: 'ろくろ、思ったより難しかった。お茶碗が焼き上がるのが楽しみ。', photos: [], u: 1 });
  const b = add({ title: 'ハーフマラソン完走', cat: 'health', status: 'done', spent: 6000 }, [y]); win(b, y + '-03-08', y);
  const c = add({ title: '好きなアーティストのライブに行く', cat: 'hobby', status: 'done', spent: 9800 }, [y]); win(c, y + '-08', y);
  const d1 = add({ title: '星空を見にキャンプへ行く', cat: 'travel', status: 'done', spent: 12000, who: ['友達'] }, [y]); win(d1, y + '-10-12', y);
  const d2 = add({ title: 'パン作りに挑戦する', cat: 'life', status: 'done', spent: 1500 }, [y]); win(d2, y + '-05-03', y);
  const d3 = add({ title: '部屋を模様替えする', cat: 'life', status: 'done', spent: 20000 }, [y]); win(d3, y + '-02-20', y);
  add({ title: 'ギターを練習する', cat: 'hobby', status: 'rest' }, [y]);
  add({ title: '||みか|友達||の誕生日サプライズ', cat: 'people', secret: true, date: addDays(t, 12) }, [y]);
  add({ title: 'ウユニ塩湖に行く', cat: 'travel', budget: 350000 }, [y + 2]);
  add({ title: '一人で海外旅行', cat: 'travel' }, [y + 1]);
  add({ title: 'オーロラを見る', cat: 'travel', budget: 400000 }, []);
  add({ title: '茶道を習ってみる', cat: 'study' }, []);
  const f = add({ title: '富士山に登る', cat: 'travel', status: 'done', special: true, spent: 15000 }, [p]); win(f, p + '-08-20', p);
  S.mems.push({ id: uid(), gid: f.id, d: p + '-08-20', text: 'ご来光きれいだった', photos: [], u: 1 });
  const o = add({ title: '沖縄旅行', cat: 'travel', status: 'done', spent: 80000, who: ['家族'] }, [p]); win(o, p + '-09', p);
  add({ title: 'ピアノを再開する', cat: 'hobby', status: 'released' }, [p]);
  S.years = [...new Set([...(S.years || []), p, y])]; S.sample = true;
}

/* ========== 描画 ========== */
function render() {
  if (V.year == null) V.year = curY();
  applyUI();
  const navV = V.view === 'future' ? 'list' : V.view; document.querySelectorAll('#nav button').forEach(b => { if (b.dataset.v === navV) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  ['#nav', '#fab', '#hact'].forEach(s => $(s).classList.toggle('hide', fresh));
  if (SIMPLE() && V.view === 'list' && V.sub === 'list') $('#fab').classList.add('hide');
  renderSync();
  const showYears = !fresh && (V.view === 'list' || V.view === 'future' || (V.view === 'dex' && V.scope === 'year') || (V.view === 'review' && V.rv === 'year'));
  $('#years').classList.toggle('hide', !showYears);
  if (showYears) {
    const fut = V.view === 'future', y = V.year, st = fut ? null : yStat(y);
    $('#years').innerHTML = `<div class="ybar"><button class="yarr" data-act="yPrev" aria-label="前の年"${fut ? ' disabled' : ''}>‹</button><button class="ycur" data-act="yPick" aria-label="年をえらぶ"><b>${fut ? '来年から・いつか' : yl(y)}</b><small>${fut ? 'まとめて見る' : rel(y) + (st.n ? `・${st.n}個` : '')}</small><span class="ydn">▾</span></button><button class="yarr" data-act="yNext" aria-label="次の年"${fut ? ' disabled' : ''}>›</button></div>`;
  }
  const m = $('#main');
  if (fresh) m.innerHTML = vWelcome();
  else m.innerHTML = V.view === 'home' ? vHome() : V.view === 'list' ? vList() : V.view === 'future' ? vFuture() : V.view === 'dex' ? vDex() : vReview();
  if (!fresh && V.view === 'list' && V.sub === 'list') renderList();
  fillImgs(m);
}
function thumb(g, size) {
  const p = coverOf(g), src = g.cat ? catImg(g.cat) : typeImg(g.type);
  return `<span class="gth"${size ? ` style="width:${size}px;height:${size}px"` : ''}><img src="${src}" ${p && !(g.secret && !V.reveal) ? `data-pid="${esc(p)}"` : ''} alt="">${g.status === 'done' ? `<span class="ck">${CHECK}</span>` : ''}</span>`;
}
const showT = g => g.secret && !V.reveal ? `<span class="lk">${svg(ICO.lock)}ひみつのやりたいこと</span>` : txt(g.title);
function card(g, y, extra = '') {
  const s = g.status, m = y != null ? memIn(g, y) : null, moved = m && m.st === 'moved', sec = g.secret && !V.reveal;
  const tags = [];
  if (g.type !== 'once') tags.push(`<span class="tag ty">${TYPES[g.type][0]}</span>`);
  if (moved) tags.push(`<span class="tag grey">→ ${yl(planY(g))}へ</span>`);
  if (s === 'done') { const w = winOf(g); tags.push(`<span class="tag lav">${w ? fmtD(w.date) + 'にできた' : 'できた'}</span>`); }
  else if (EXCL.includes(s)) tags.push(`<span class="tag grey">${ST[s]}</span>`);
  else {
    if (['doing', 'ongoing'].includes(s)) tags.push(`<span class="tag">${ST[s]}</span>`);
    if (g.date) tags.push(`<span class="tag ${g.date === today() ? 'today' : ''}">${g.date === today() ? '今日' : mdw(g.date)}</span>`);
    else if (g.months.length) tags.push(`<span class="tag">${g.months.map(x => x + '月').join('・')}</span>`);
    if (g.type === 'cert' && g.cert.exam) { const n = daysTo(g.cert.exam); if (n >= 0) tags.push(`<span class="tag ${n <= 14 ? 'today' : ''}">試験まで${n}日</span>`); }
    if (y != null && y > curY() && V.view !== 'list') tags.push(`<span class="tag">${yl(y)}</span>`);
  }
  if (g.special) tags.push('<span class="tag sp">特別</span>');
  if (!sec && g.who.length && isActive(g)) g.who.forEach(w => tags.push(`<span class="tag">${esc(w)}</span>`));
  let sub = '';
  if (!sec && !moved && s !== 'done' && !EXCL.includes(s)) {
    if (g.type === 'habit') { const h = habitStat(g); let w = ''; for (let k = 6; k >= 0; k--) { const d = addDays(today(), -k); w += `<i class="${S.logs.some(l => l.gid === g.id && l.kind === 'habit' && l.d === d) ? 'on' : ''} ${k === 0 ? 'td' : ''}"></i>`; } sub = `<span class="dots">${w}<span>${habitLine(g)}</span></span>`; }
    if (g.type === 'long' && +g.long.target) sub = `<span class="mini"><span class="tr"><i style="width:${Math.min(100, g.long.current / g.long.target * 100)}%"></i></span><span class="nf">${+g.long.current}/${+g.long.target}${esc(g.long.unit)}</span></span>`;
    if (g.type === 'cert') { const h = certHours(g); if (h) sub = `<span class="mini">学習 <b class="nf">${h}</b> 時間</span>`; }
  }
  let act = '';
  if (!moved) {
    if (s === 'done') act = '';
    else if (s === 'rest') act = `<button class="b2" data-act="st" data-s="doing">再開</button>`;
    else if (s === 'released') act = `<button class="b2" data-act="again">もう一度</button>`;
    else if (s === 'missed') act = `<button class="b2" data-act="next">来年へ</button>`;
    else if (g.type === 'habit') { const on = habitStat(g).today; act = `<button class="b2" data-act="habit" aria-pressed="${on}">${on ? '今日OK' : '今日やった'}</button>`; }
    else if (g.type === 'cert' || g.type === 'long') act = `<button class="b2" data-act="log">＋記録</button>`;
    else act = `<button class="b1" data-act="done">${CHECK}できた</button>`;
    act += `<button class="more" data-act="menu" aria-label="ほかの操作">${svg(ICO.more, 3)}</button>`;
  }
  return `<div class="gc ${s === 'done' ? 'done' : ''} ${EXCL.includes(s) || moved ? 'quiet' : ''} ${extra ? 'wrap' : ''} ${V.flash === g.id ? 'flash' : ''}" data-id="${esc(g.id)}" data-y="${y ?? ''}"><button class="gb" data-act="edit">${thumb(g)}<span class="gtx"><span class="gt">${showT(g)}</span><span class="meta">${tags.join('')}</span></span></button><span class="ga">${act}</span>${sub ? `<div class="gsub" data-act="edit">${sub}</div>` : ''}${extra}</div>`;
}
function catChips(cur, act, list) {
  const cats = list || S.cats;
  return `<div class="chips"><button data-act="${act}" data-c="" aria-pressed="${!cur}">すべて</button>${cats.map(c => `<button class="ic" data-act="${act}" data-c="${esc(c.id)}" aria-pressed="${cur === c.id}"><img src="${catImg(c.id)}" alt="">${esc(c.name)}</button>`).join('')}</div>`;
}
const W = { step: 'intro' };
const SIMPLE = () => M.ui !== 'full';
function applyUI() { document.body.classList.toggle('simple', SIMPLE()); if (SIMPLE() && V.view === 'home') V.view = 'list'; }
function vWelcome() {
  const back = `<button class="lnk" data-act="wStep" data-s="intro">← もどる</button>`;
  if (W.step === 'store') return `<div class="welcome">${back}<h2 class="wh" style="margin-top:8px">データの保存先をえらぶ</h2><p class="wy">あとから設定で変えられます</p>
  ${GOOGLE_CLIENT_ID ? `<button class="opt rec" data-act="wGoogle"><span class="badge">おすすめ</span><b>Googleでログインして使う</b><span>スマホを変えても、なくしても消えない</span><span>保存先はあなたのGoogleドライブ。運営者は見られません</span></button>` : `<div class="opt" style="opacity:.6"><b>Googleでログインして使う</b><span>このページでは使えません。tsukinopoke.github.io/My100 で開くと選べます</span></div>`}
  <button class="opt" data-act="startEmpty"><b>ログインしないで使う</b><span>このスマホ（ブラウザ）の中だけに保存</span><span>機種変更の前には、バックアップか Google につなぐ必要があります</span></button>
  <p class="note" style="margin-top:14px">Googleでログインしても、このアプリが作ったファイル以外は見えません。<a href="privacy.html" style="color:var(--lav2)">くわしく</a></p></div>`;
  if (W.step === 'restore') return `<div class="welcome">${back}<h2 class="wh" style="margin-top:8px">前に使っていた人</h2><p class="wy">前のデータを、この端末にもどします</p>
  ${GOOGLE_CLIENT_ID ? `<button class="opt rec" data-act="restore"><b>Googleでログインしてもどす</b><span>前に Google につないでいた人はこちら</span></button>` : ''}
  <label class="opt"><b>バックアップファイルからもどす</b><span>設定の「ファイルに保存」で作ったファイル（my100-…json）</span><input type="file" accept=".json,application/json" id="imp" hidden></label></div>`;
  return `<div class="welcome"><img src="img/hero.jpg" alt="" class="hero"><h2 class="wh">やりたいこと、100個。</h2><p class="wt">まだ知らない自分に、出会おう。</p><p class="wy">まずは${yl(new Date().getMonth() >= 9 ? curY() + 1 : curY())}の100から。毎年続けて、何年分でもためておけます</p>
  <ol class="steps"><li><b>書く</b><span>やりたいことを書く。思いつかなければアイデア集から選べます</span></li><li><b>できた</b><span>叶ったら「できた」を押すだけ。写真やひとことも残せます</span></li><li><b>ふりかえる</b><span>できたことが集まって、何年分でも見返せます</span></li></ol>
  <button class="btn big pri" data-act="wStart">はじめる</button>
  <button class="lnk" data-act="tour">どんなアプリ？（1分で紹介）</button>
  <button class="lnk" data-act="wStep" data-s="restore" style="margin-top:10px">前に使っていた人はこちら</button>
  <p class="note" style="margin-top:12px"><a href="privacy.html" style="color:var(--lav2)">プライバシーポリシー</a>　·　無料で使えます</p></div>`;
}
const phead = (t, d) => `<div class="phead"><h1>${t}</h1><p>${d}</p></div>`;
function tipCard() {
  const T = M.tips || {};
  if (T[2] || !S.goals.length || S.wins.length) return '';
  return `<div class="tip"><p>叶ったら<b>「✓ できた」</b>を押すだけ。カードを押すとメモや写真、<b>長押し</b>でほかの年へ動かせます</p><button class="btn sm" data-act="tipOk" data-n="2">わかった</button></div>`;
}
function guideCards() {
  const y = curY(), out = [];
  if (!listMade(y) || !yGoals(y).length) { const n = yGoals(y).length + someday().length; out.push(`<button class="guide" data-act="newYear" data-y="${y}" style="width:100%;text-align:left"><img src="img/type_long.jpg" alt=""><span><b>${yl(y)}の100をつくろう</b><small>${yGoals(y).length ? `やる予定${yGoals(y).length}件が入っています。` : ''}${n ? '候補から選ぶだけで始められます' : 'まずは1つ書いてみよう'}</small></span></button>`); }
  if (new Date().getMonth() + 1 >= 10 && !listMade(y + 1)) { const n = yGoals(y + 1).length; out.push(`<button class="guide" data-act="newYear" data-y="${y + 1}" style="width:100%;text-align:left"><img src="img/unknown.jpg" alt=""><span><b>${yl(y + 1)}の100を準備しよう</b><small>${n ? `やる予定が${n}件あります` : '来年やりたいことを、先に書いておけます'}</small></span></button>`); }
  return out.join('');
}
function vHome() {
  const y = curY(), s = yStat(y), t = today();
  const todayL = yGoals(y).filter(g => isActive(g) && (g.date === t || (g.type === 'habit' && (habitStat(g).due || habitStat(g).today)) || (g.type === 'cert' && g.cert.exam && daysTo(g.cert.exam) >= 0 && daysTo(g.cert.exam) <= 30) || (g.date && g.date < t)));
  todayL.sort((a, b) => (a.type === 'habit' && habitStat(a).today) - (b.type === 'habit' && habitStat(b).today));
  const up = S.goals.filter(g => isActive(g) && g.date && g.date > t).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4);
  const wins = S.wins.filter(w => G(w.gid)).sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.u - a.u).slice(0, 3).map(w => G(w.gid));
  const real = S.goals.filter(g => !g.sample).length, bk = !M.linked && real >= 3 && Date.now() - Math.max(M.lastExport || 0, M.noLinkAsk || 0, (M.firstUse || Date.now()) - 27 * 864e5) > 30 * 864e5;
  return `<div class="panel prog" data-act="openYear" data-y="${y}" style="cursor:pointer"><div class="row2"><div><p style="margin:0;font-size:12px;color:var(--mut)">${S.name ? esc(S.name) + 'の' : ''}${yl(y)}のMy100</p><div class="big">${s.done}<small> できた</small></div></div><div style="text-align:right"><p style="margin:0;font-size:12px;color:var(--mut)">登録</p><p class="nf" style="margin:0;font-size:22px">${s.n}<span style="font-size:13px;color:var(--mut)">/100</span></p></div></div>
  <div class="bar"><i style="width:${s.rate}%"></i></div><div class="stats"><span>達成率 <b>${s.rate}%</b></span><span>進行中 <b>${s.doing}</b></span><span>習慣 <b>${s.habit}</b></span>${s.rest ? `<span>おやすみ・手放した <b>${s.rest}</b></span>` : ''}</div></div>
  ${guideCards()}
  ${bk ? `<div class="guide" style="background:#fff;flex-wrap:wrap"><span style="flex:1 1 200px"><b>スマホを変えても消えないように</b><small>いまはこの端末の中だけに保存しています。${GOOGLE_CLIENT_ID ? 'Googleでログインすると、自動で保存されます' : 'ファイルに保存しておくと安心です'}</small></span><span style="display:flex;gap:6px"><button class="btn sm" data-act="laterLink">あとで</button><button class="btn sm pri" data-act="${GOOGLE_CLIENT_ID ? 'connect' : 'exportFile'}">${GOOGLE_CLIENT_ID ? 'ログインする' : '保存する'}</button></span></div>` : ''}
  ${S.sample ? `<div class="guide" style="background:#fff"><span style="flex:1"><b>いまはサンプルが入っています</b><small>さわってみて、気に入ったら消して始めよう</small></span><button class="btn sm" data-act="clearSample">サンプルを消す</button></div>` : ''}
  <h3>今日やること</h3>${todayL.length ? `<div class="list">${todayL.map(g => card(g, y)).join('')}</div>` : '<p class="sub">今日の予定はありません。リストのカードから日にちを決められます</p>'}
  ${up.length ? `<h3>これからの予定</h3><div class="list">${up.map(g => card(g, planY(g))).join('')}</div>` : ''}
  <button class="guide" data-act="rand" style="width:100%;text-align:left;margin-top:14px"><img src="img/found.jpg" alt=""><span><b>迷ったら、今日やることを引いてみる</b><small>まだのものから、予算やだれとに合うものをランダムで1つ</small></span></button>
  <h3>さいきんできたこと</h3>${wins.length ? `<div class="dex">${wins.map(g => dexCard(g)).join('')}</div>` : '<p class="sub">「できた」を押すと、ここにカードが並びます</p>'}`;
}
function dexCard(g, no) {
  const w = winOf(g), p = coverOf(g), sec = g.secret && !V.reveal, src = g.cat ? catImg(g.cat) : typeImg(g.type);
  const inner = `<img src="${g.status === 'done' ? src : 'img/unknown.jpg'}" ${g.status === 'done' && p && !sec ? `data-pid="${esc(p)}"` : ''} alt=""><span class="dt"><span class="dn">${no ? 'No.' + String(no).padStart(3, '0') + '　' : ''}${g.status === 'done' ? (w ? fmtD(w.date) : '') : g.type === 'long' && +g.long.target ? `${g.long.current}/${g.long.target}${esc(g.long.unit)}` : 'まだ'}</span><span class="dtt">${showT(g)}</span></span>`;
  return g.special && g.status === 'done' ? `<button class="dc sp" data-act="edit" data-id="${esc(g.id)}"><div>${inner}</div></button>` : `<button class="dc ${g.status === 'done' ? '' : 'un'}" data-act="edit" data-id="${esc(g.id)}">${inner}</button>`;
}
function vList() {
  const y = V.year, s = yStat(y);
  const SUBN = { plan: '予定', money: 'お金', sum: 'まとめ' };
  const seg = V.sub === 'list' ? '' : `<div class="subhead"><button class="lnk" data-act="sub" data-s="list">← ${yl(y)}のリストにもどる</button><h3 style="margin:6px 0 10px">${yl(y)}の${SUBN[V.sub]}</h3></div>`;
  const notMade = !listMade(y) ? `<div class="guide"><img src="img/unknown.jpg" alt=""><span style="flex:1"><b>${yl(y)}のリストはまだ作っていません</b><small>${s.n ? `やる予定${s.n}件。作るときに最初から入ります` : '作ると、このリストが使えるようになります'}</small></span><button class="btn sm pri" data-act="newYear" data-y="${y}">作る</button></div>` : '';
  if (V.sub === 'plan') return seg + notMade + vPlan();
  if (V.sub === 'money') return seg + notMade + vMoney();
  if (V.sub === 'sum') return seg + notMade + vSum();
  const all = yGoals(y), nd = all.filter(g => g.status === 'done').length, na = all.filter(g => isActive(g)).length, nq = all.filter(g => EXCL.includes(g.status)).length;
  if (SIMPLE()) { V.tab = 'todo'; V.cat = ''; V.q = '';
    const dn = all.filter(g => g.status === 'done').sort((a, b) => ((winOf(b) || {}).date || '').localeCompare((winOf(a) || {}).date || '')), qt = all.filter(g => EXCL.includes(g.status)), mv = yGoals(y, 'moved');
    return `${phead(y > curY() ? `${yl(y)}にやりたいこと` : `${yl(y)}のやりたいこと`, '書いておいて、叶ったら「できた」を押そう')}${notMade}${y === curY() ? guideCards() : ''}<div class="panel prog sp1"><div class="row2"><div><p style="margin:0;font-size:12px;color:var(--mut)">${yl(y)}（${rel(y)}）</p><div class="big">${s.done}<small> / ${s.n} できた</small></div></div><p class="nf" style="margin:0;color:var(--mut);font-size:13px">あと${Math.max(0, 100 - s.n)}個で100</p></div><div class="bar"><i style="width:${s.rate}%"></i></div></div>
  ${s.n ? `<button class="btn wide addbig" data-act="addY" data-y="${y}">${svg(ICO.plus)}${yl(y)}にやりたいことを書く</button>` : ''}
  ${tipCard()}
  <div class="list" id="lst"></div>
  ${dn.length ? `<details class="fold" open><summary>できた（${dn.length}）</summary><div class="list">${dn.map(g => card(g, y)).join('')}</div></details>` : ''}
  ${qt.length || mv.length ? `<details class="fold"><summary>おやすみ・手放した・ほかの年へ（${qt.length + mv.length}）</summary><div class="list">${[...qt, ...mv].map(g => card(g, y)).join('')}</div></details>` : ''}
  ${all.length ? `<button class="btn wide soft" data-act="share" data-k="year">${svg(ICO.share)}${y > curY() ? `${yl(y)}の宣言画像を作る` : `${yl(y)}のリストをシェア`}</button>` : ''}`; }
  const moved = yGoals(y, 'moved');
  return `${phead(y > curY() ? `${yl(y)}にやりたいこと` : `${yl(y)}のやりたいこと`, '書いておいて、叶ったら「できた」を押そう')}${seg}${notMade}<p class="sub" style="margin-top:-2px">${yl(y)}（${rel(y)}）　登録 <b class="nf">${s.n}</b>/100　·　できた <b class="nf">${s.done}</b>　·　達成率 <b class="nf">${s.rate}%</b></p>
  <form class="qa" id="qa"><input id="qaT" placeholder="${yl(y)}にやりたいことを書く" autocomplete="off" aria-label="やりたいこと"><button>追加</button></form>
  ${tipCard()}
  ${y >= curY() && s.n < 100 && s.n >= 3 ? `<button class="hint" data-act="ideas">${svg(ICO.idea)}あと${100 - s.n}個。思いつかないときは<b>アイデア集</b></button>` : ''}
  <div class="seg">${[['todo', 'まだ', na], ['done', 'できた', nd], ['quiet', 'お休みなど', nq], ['all', 'ぜんぶ', all.length]].map(([k, l, n]) => `<button data-act="tab" data-t="${k}" aria-pressed="${V.tab === k}">${l}<b>${n}</b></button>`).join('')}</div>
  ${catChips(V.cat, 'fcat', S.cats.filter(c => all.some(g => g.cat === c.id)))}
  ${all.length > 8 ? `<input id="q" class="in" type="search" placeholder="リストの中をさがす" value="${esc(V.q)}" style="margin-bottom:10px" aria-label="さがす">` : ''}
  <div class="list" id="lst"></div>
  ${moved.length ? `<details class="fold"><summary>ほかの年に移したもの（${moved.length}件）</summary><div class="list">${moved.map(g => card(g, y)).join('')}</div></details>` : ''}
  ${listMade(y) && !all.length && !moved.length && y !== curY() ? `<button class="btn wide" style="color:var(--mut)" data-act="dropYear" data-y="${y}">この年のリストを消す</button>` : ''}
  ${na && (y < curY() || (y === curY() && new Date().getMonth() >= 10)) ? `<button class="btn wide" data-act="carryAll">まだの${na}件をまとめて${yl(y + 1)}へ</button>` : ''}
  <div class="views"><span>この年の</span><button class="btn sm" data-act="sub" data-s="plan">${svg(ICO.cal)}予定</button><button class="btn sm" data-act="sub" data-s="money">お金</button><button class="btn sm" data-act="sub" data-s="sum">まとめ</button></div>
  ${all.length ? `<button class="btn wide soft" data-act="share" data-k="year">${svg(ICO.share)}${y > curY() ? `${yl(y)}の宣言画像を作る` : `${yl(y)}のリストをシェア`}</button>` : ''}`;
}
function renderList() {
  const y = V.year, q = V.q.trim().toLowerCase(), t = today();
  let L = yGoals(y).filter(g => (V.tab === 'all' || (V.tab === 'done' ? g.status === 'done' : V.tab === 'quiet' ? EXCL.includes(g.status) : isActive(g))) && (!V.cat || g.cat === V.cat) && (!q || plain(g.title).toLowerCase().includes(q)));
  const rank = g => g.status === 'done' ? 9 : g.date === t ? 0 : (g.type === 'habit' && !habitStat(g).today) ? 1 : g.date ? 2 : ['doing', 'ongoing'].includes(g.status) ? 3 : 4;
  L.sort((a, b) => V.tab === 'done' ? ((winOf(b) || {}).date || '').localeCompare((winOf(a) || {}).date || '') : (rank(a) - rank(b)) || (a.date || '9').localeCompare(b.date || '9') || a.c - b.c);
  const total = yGoals(y).length;
  $('#lst').innerHTML = L.length ? L.map(g => card(g, y)).join('') : `<div class="empty"><img src="img/unknown.jpg" alt="">${!total ? `${yl(y)}のやりたいことは、まだありません<br><button class="btn big pri" style="margin-top:14px" data-act="addY" data-y="${y}">${svg(ICO.plus)}${yl(y)}の100を書きはじめる</button>` : V.tab === 'done' ? 'まだ「できた」はありません' : V.tab === 'todo' && !V.cat ? 'ぜんぶ叶いました！' : '条件に合うものがありません'}</div>`;
  fillImgs($('#lst'));
}
function vPlan() {
  const y = V.year, L = yGoals(y), t = today(), cur = y === curY();
  const mons = g => g.date ? [+g.date.slice(5, 7)] : g.months.length ? g.months : (SEASONS[g.season] || []);
  const up = L.filter(g => isActive(g) && g.date && g.date >= t).sort((a, b) => a.date.localeCompare(b.date));
  const late = L.filter(g => isActive(g) && g.date && g.date < t);
  const uns = L.filter(g => isActive(g) && g.type !== 'habit' && !g.date && !g.months.length);
  const pick = `<label class="pick">${svg(ICO.cal)}日にちを決める<input type="date" class="setdate" aria-label="日にちを決める"></label>`;
  let h = ''; for (let m = 1; m <= 12; m++) { const a = L.filter(g => mons(g).includes(m)); h += `<section class="mo ${cur && m === new Date().getMonth() + 1 ? 'now' : ''}"><h4><span><span class="nf">${m}</span>月</span><small>${a.length || ''}</small></h4><ul>${a.map(g => `<li><button class="li ${g.status === 'done' ? 'done' : ''}" data-act="edit" data-id="${esc(g.id)}">${g.date ? `<span class="nf">${+g.date.slice(8, 10)}日 </span>` : ''}${showT(g)}</button></li>`).join('')}</ul></section>`; }
  return `${late.length ? `<h3 style="margin-top:4px">日にちが過ぎたもの</h3><div class="list">${late.map(g => card(g, y, `<div class="mv">${pick}</div>`)).join('')}</div>` : ''}
  <h3 style="margin-top:4px">これからの予定</h3>${up.length ? `<div class="list">${up.map(g => card(g, y)).join('')}</div>` : '<p class="sub">日にちが決まった予定はまだありません</p>'}
  <h3>振り分け待ち（${uns.length}）</h3><p class="legend">先に書いておいて、あとから日にちや月を決められます</p>${uns.length ? `<div class="list">${uns.map(g => card(g, y, `<div class="mv">${pick}<button class="btn sm" data-act="setMonth" data-m="${new Date().getMonth() + 1}">今月中</button><button class="btn sm" data-act="setMonth" data-m="${new Date().getMonth() % 12 + 2}">来月</button></div>`)).join('')}</div>` : '<p class="sub">ぜんぶ振り分け済み</p>'}
  <h3>月ごと</h3><div class="cal">${h}</div>`;
}
function vMoney() {
  const L = yGoals(V.year), B = L.reduce((a, g) => a + (+g.budget || 0), 0), P = L.reduce((a, g) => a + (+g.spent || 0), 0);
  const cs = S.cats.map(c => { const a = L.filter(g => g.cat === c.id); return { c, b: a.reduce((x, g) => x + (+g.budget || 0), 0), p: a.reduce((x, g) => x + (+g.spent || 0), 0) }; }).filter(x => x.b || x.p);
  const mx = Math.max(1, ...cs.map(x => Math.max(x.b, x.p)));
  const bi = L.filter(g => +g.budget || +g.spent).sort((a, b) => (+b.budget || 0) - (+a.budget || 0));
  return `<div class="kpis"><div><span>予定している支出</span><b>${yen(B)}</b></div><div><span>使った</span><b>${yen(P)}</b></div><div><span>のこり</span><b>${yen(B - P)}</b></div></div>
  <h3>カテゴリーごと</h3><p class="legend">濃い色＝使った額、うすい色＝予定</p>${cs.length ? cs.map(x => `<div class="row"><span class="rl"><img src="${catImg(x.c.id)}" alt="">${esc(x.c.name)}</span><span class="tr"><em style="width:${x.b / mx * 100}%"></em><i style="width:${x.p / mx * 100}%"></i></span><span class="num">${yen(x.p)} / ${yen(x.b)}</span></div>`).join('') : '<p class="sub">まだ金額が入っていません</p>'}
  ${bi.length ? `<h3>お金がかかるもの</h3><table><thead><tr><th>やりたいこと</th><th class="n">予定</th><th class="n">使った</th></tr></thead><tbody>${bi.map(g => `<tr><td><button class="li" data-act="edit" data-id="${esc(g.id)}">${showT(g)}</button></td><td class="n">${yen(g.budget)}</td><td class="n">${g.spent ? yen(g.spent) : '—'}</td></tr>`).join('')}</tbody></table>` : ''}`;
}
function vSum() {
  const y = V.year, L = yGoals(y), s = yStat(y), B = L.reduce((a, g) => a + (+g.budget || 0), 0);
  const cs = S.cats.map(c => ({ c, n: L.filter(g => g.cat === c.id).length, d: L.filter(g => g.cat === c.id && g.status === 'done').length })).filter(x => x.n);
  const un = L.filter(g => !g.cat).length, mx = Math.max(1, ...cs.map(x => x.n));
  const dl = L.filter(g => isActive(g) && (g.cert.exam || g.cert.deadline || (g.type !== 'habit' && g.date))).sort((a, b) => (a.cert.exam || a.cert.deadline || a.date).localeCompare(b.cert.exam || b.cert.deadline || b.date));
  const lg = L.filter(g => g.type === 'long');
  const ty = Object.keys(TYPES).map(k => [k, L.filter(g => g.type === k).length]).filter(x => x[1]);
  return `<div class="kpis"><div><span>登録</span><b>${s.n}<small>/100</small></b></div><div><span>できた</span><b>${s.done}</b></div><div><span>予定の支出</span><b>${yen(B)}</b></div><div><span>期限があるもの</span><b>${dl.length}</b></div></div>
  ${s.n > 100 ? `<p class="note">100を超えています（${s.n}/100）。多すぎたら「来年へ」や「いつか」に移して調整できます。</p>` : ''}
  <h3>種類</h3><div class="tgs">${ty.map(([k, n]) => `<span class="tag" style="font-size:13px;padding:4px 12px">${TYPES[k][0]} <b class="nf" style="margin-left:4px">${n}</b></span>`).join('') || '<span class="sub">—</span>'}</div>
  <h3>カテゴリーごと</h3>${cs.map(x => `<div class="row"><span class="rl"><img src="${catImg(x.c.id)}" alt="">${esc(x.c.name)}</span><span class="tr"><em style="width:${x.n / mx * 100}%"></em><i style="width:${x.d / mx * 100}%"></i></span><span class="num">${x.d}/${x.n}</span></div>`).join('')}${un ? `<p class="legend" style="margin-top:6px">未分類 ${un}件</p>` : ''}
  ${dl.length ? `<h3>期限・日にちがあるもの</h3><div class="list">${dl.map(g => card(g, y)).join('')}</div>` : ''}
  ${lg.length ? `<h3>長期の目標</h3><div class="list">${lg.map(g => card(g, y)).join('')}</div>` : ''}`;
}
const WHEN = [['some', 'いつか'], ['1', '来年'], ['2', '2年後'], ['3', '3年後'], ['5', '5年後'], ['10', '10年後']];
function vFuture() {
  const c = curY(), fy = allYears().filter(y => y > c);
  const mvF = `<div class="mv"><button class="btn sm" data-act="toYear" data-y="${c}">今年に前倒し</button><button class="btn sm" data-act="edit">年を変える</button></div>`;
  const mvS = `<div class="mv"><button class="btn sm" data-act="toYear" data-y="${c}">今年</button><button class="btn sm" data-act="toYear" data-y="${c + 1}">来年</button><button class="btn sm" data-act="toYear" data-y="${c + 3}">3年後</button></div>`;
  const sd = someday();
  return `${phead('来年から・いつか', '先に書いておくと、その年のリストを作るときに最初から入ります')}
  <form class="qa" id="qaF"><input id="qaFT" placeholder="将来やりたいことを書く" autocomplete="off" aria-label="将来やりたいこと"><button>追加</button></form>
  <div class="chips">${WHEN.map(([k, l]) => `<button data-act="when" data-w="${k}" aria-pressed="${V.fwhen === k}">${l}${k === 'some' ? '' : `<span class="nf" style="opacity:.6;font-size:12px">${yl(c + (+k))}</span>`}</button>`).join('')}</div>
  ${fy.map(y => { const a = yGoals(y); return `<section class="fy"><h3><span class="nf">${y}</span>${rel(y)}<small>${a.length}件 · ${listMade(y) ? 'リスト作成ずみ' : 'やる予定'}</small><button class="btn sm" data-act="${listMade(y) ? 'openYear' : 'newYear'}" data-y="${y}">${listMade(y) ? 'リストを開く' : 'リストを作る'}</button></h3>${a.length ? `<div class="list">${a.map(g => card(g, y, mvF)).join('')}</div>` : '<p class="sub">まだ空っぽ</p>'}</section>`; }).join('')}
  <section class="fy"><h3>いつか<small>年は決めずにためておく · ${sd.length}件</small></h3>${sd.length ? `<div class="list">${sd.map(g => card(g, null, mvS)).join('')}</div>` : '<p class="sub">思いついたら書いておこう</p>'}</section>
  <button class="btn wide" data-act="newYearAsk">＋ 未来の年のリストを作る</button>`;
}
function vDex() {
  const y = V.year, scope = V.scope;
  const seg = phead('できたこと', '「できた」を押したものが、カードになってここに集まります') + `<div class="seg"><button data-act="scope" data-s="year" aria-pressed="${scope === 'year'}">${yl(y)}</button><button data-act="scope" data-s="all" aria-pressed="${scope === 'all'}">これまでぜんぶ</button></div>`;
  if (scope === 'all') {
    const W = S.wins.filter(w => G(w.gid)).sort((a, b) => (b.year - a.year) || (b.date || '').localeCompare(a.date || ''));
    const gs = W.map(w => G(w.gid)).filter(g => !V.dexCat || g.cat === V.dexCat);
    return `${seg}<div class="panel prog"><p style="margin:0;font-size:12px;color:var(--mut)">これまでにできたこと</p><div class="big">${W.length}<small> 個</small></div></div><div style="height:12px"></div>
    ${catChips(V.dexCat, 'dcat', S.cats.filter(c => W.some(w => (G(w.gid) || {}).cat === c.id)))}
    ${gs.length ? `<div class="dex">${gs.map(g => dexCard(g)).join('')}</div>` : '<div class="empty"><img src="img/unknown.jpg" alt="">まだカードがありません</div>'}`;
  }
  const L = yGoals(y).filter(g => !EXCL.includes(g.status)).sort((a, b) => a.c - b.c), s = yStat(y);
  const shown = L.map((g, i) => [g, i + 1]).filter(([g]) => !V.dexCat || g.cat === V.dexCat);
  const doneShown = shown.filter(([g]) => g.status === 'done'), unShown = shown.filter(([g]) => g.status !== 'done');
  return `${seg}${s.done >= 100 ? `<div class="complete"><img src="img/complete.jpg" alt=""><div><b style="font-size:18px">${yl(y)}の100、ぜんぶできた。</b><br><small>100の光が、ぜんぶつながった。</small></div></div>` : ''}
  <div class="panel prog"><div class="row2"><div><p style="margin:0;font-size:12px;color:var(--mut)">できた</p><div class="big">${s.done}<small> / ${L.length}</small></div></div><p class="nf" style="margin:0;color:var(--mut)">達成率 ${s.rate}%</p></div><div class="bar"><i style="width:${s.rate}%"></i></div></div><div style="height:12px"></div>
  ${catChips(V.dexCat, 'dcat', S.cats.filter(c => L.some(g => g.cat === c.id)))}
  ${shown.length ? `<div class="dex">${doneShown.map(([g, n]) => dexCard(g, n)).join('')}${unShown.map(([g, n]) => dexCard(g, n)).join('')}</div>` : `<div class="empty"><img src="img/unknown.jpg" alt="">${yl(y)}のカードはまだありません</div>`}`;
}
function tlEntries(from, to, gs) {
  const ids = new Set(gs.map(g => g.id)), ev = [];
  S.wins.forEach(w => { const g = G(w.gid); if (g && ids.has(g.id) && w.date && w.date >= from && w.date <= to && !(g.secret && !V.reveal)) ev.push({ d: w.date, k: 'win', g }); });
  S.mems.forEach(m => { const g = G(m.gid); if (g && ids.has(g.id) && m.d && m.d >= from && m.d <= to && !(g.secret && !V.reveal)) { const w = winOf(g); if (!(w && w.date === m.d)) ev.push({ d: m.d, k: 'mem', g, m }); } });
  S.logs.forEach(l => { const g = G(l.gid); if (g && ids.has(g.id) && l.kind !== 'habit' && l.d >= from && l.d <= to && !(g.secret && !V.reveal)) ev.push({ d: l.d, k: 'log', g, l }); });
  return ev.sort((a, b) => a.d.localeCompare(b.d));
}
function evHTML(e) {
  const g = e.g, d = e.d.length === 7 ? '' : +e.d.slice(8, 10);
  if (e.k === 'log') return `<button class="ev sm" data-act="edit" data-id="${esc(g.id)}"><span class="d"><b>${d || '—'}</b></span><span class="ex"><b style="font-size:13px">${txt(g.title)}</b><small>${txt(e.l.t)}${e.l.n != null ? ` ${e.l.n}${esc(g.long.unit)}` : ''}${+e.l.h ? ` ${e.l.h}時間` : ''}${e.l.kind === 'try' ? '（挑戦）' : ''}</small></span></button>`;
  const ms = e.k === 'win' ? memsOf(g).filter(m => !m.d || m.d === e.d) : [e.m];
  const text = ms.map(m => m.text).filter(Boolean).join('\n'), ph = ms.flatMap(m => m.photos || []);
  return `<button class="ev" data-act="edit" data-id="${esc(g.id)}"><span class="d"><b>${d || '—'}</b><small>${d ? '日' : ''}</small></span><span class="ex"><b>${e.k === 'win' ? '' : '思い出：'}${txt(g.title)}</b>${text ? `<small>${txt(text)}</small>` : ''}${ph.length ? `<span class="eph">${ph.slice(0, 4).map(p => `<img data-pid="${esc(p)}" src="${g.cat ? catImg(g.cat) : typeImg(g.type)}" alt="">`).join('')}</span>` : ''}</span></button>`;
}
function vReview() {
  const seg = `<div class="seg">${[['year', 'この年'], ['life', 'ジャンル別'], ['journey', 'これまで']].map(([k, l]) => `<button data-act="rv" data-s="${k}" aria-pressed="${V.rv === k}">${l}</button>`).join('')}</div>`;
  return phead('ふりかえり', { year: 'この年、いつ何をしたかを日付順に', life: 'ジャンルごとに、何年分もまとめて', journey: 'これまでの合計と節目' }[V.rv] || '') + seg + (V.rv === 'life' ? vLife() : V.rv === 'journey' ? vJourney() : vYearRv());
}
function vYearRv() {
  const y = V.year, L = yGoals(y), s = yStat(y), P = L.reduce((a, g) => a + (+g.spent || 0), 0), miss = L.filter(g => g.status === 'missed').length;
  const nm = S.mems.filter(m => L.some(g => g.id === m.gid)).length;
  const done = L.filter(g => g.status === 'done'), cc = {}; done.forEach(g => { if (g.cat) cc[g.cat] = (cc[g.cat] || 0) + 1; });
  const tc = Object.entries(cc).sort((a, b) => b[1] - a[1])[0];
  const mc = {}; done.forEach(g => { const w = winOf(g); if (w && w.date) { const m = +w.date.slice(5, 7); mc[m] = (mc[m] || 0) + 1; } });
  const tm = Object.entries(mc).sort((a, b) => b[1] - a[1])[0];
  const sum = s.done ? `${yl(y)}は<b>${s.done}個</b>の新しい自分に出会いました（達成率${s.rate}%）。${tc ? `いちばん多かったのは「${esc(catName(tc[0]))}」で${tc[1]}個。` : ''}${tm ? `いちばん動いた月は<b>${tm[0]}月</b>。` : ''}${miss ? `届かなかった挑戦も${miss}つ。それも大事な記録です。` : ''}` : `${yl(y)}は、まだこれから。`;
  const sY = ys0(), from = `${y}-${String(sY).padStart(2, '0')}-01`, to = sY === 1 ? `${y}-12-31` : `${y + 1}-${String(sY - 1).padStart(2, '0')}-31`;
  const ev = tlEntries(from, to, S.goals), g2 = {}; ev.forEach(e => { const k = e.d.slice(0, 7); (g2[k] = g2[k] || []).push(e); });
  const nodate = done.filter(g => { const w = winOf(g); return !w || !w.date; }).filter(g => !(g.secret && !V.reveal));
  const sp = done.filter(g => g.special);
  return `<button class="btn wide soft" style="margin:0 0 12px" data-act="share" data-k="year">${svg(ICO.share)}${yl(y)}をシェア</button>
  <div class="kpis"><div><span>登録</span><b>${s.n}</b></div><div><span>できた</span><b>${s.done}</b></div><div><span>達成率</span><b>${s.rate}<small>%</small></b></div><div><span>挑戦</span><b>${miss}</b></div><div><span>使ったお金</span><b>${yen(P)}</b></div><div><span>思い出</span><b>${nm}</b></div></div>
  <div class="summary">${sum}</div>
  ${sp.length ? `<h3>特別なカード</h3><div class="dex">${sp.map(g => dexCard(g)).join('')}</div>` : ''}
  <h3>できたこと・記録（日付順）</h3>${ev.length || nodate.length ? `<div class="tl">${Object.keys(g2).map(k => `<h4><span class="nf">${+k.slice(5, 7)}</span>月</h4>${g2[k].map(evHTML).join('')}`).join('')}${nodate.length ? `<h4>日付なし</h4>${nodate.map(g => evHTML({ d: '----', k: 'win', g })).join('')}` : ''}</div>` : '<p class="sub">「できた」や記録をつけると、ここに日付順で並びます</p>'}`;
}
function vLife() {
  const W = S.wins.filter(w => G(w.gid)), ys = [...new Set(W.map(w => w.year))].sort();
  const cs = [...S.cats, { id: '', name: '未分類' }].map(c => ({ c, w: W.filter(w => (G(w.gid).cat || '') === c.id) })).filter(x => x.w.length).sort((a, b) => b.w.length - a.w.length);
  const mx = Math.max(1, ...cs.map(x => x.w.length));
  return `<p class="sub">これまでの経験を、カテゴリーごとに。${ys.length ? `${ys[0]}〜${ys[ys.length - 1]}` : ''}</p>
  ${cs.length ? cs.map(x => `<details class="fold panel" style="padding:8px 14px;margin-top:8px"><summary style="color:var(--ink)"><span class="rl" style="flex:1"><img src="${x.c.id ? catImg(x.c.id) : 'img/type_once.jpg'}" alt="">${esc(x.c.name)}</span><span class="nf" style="font-size:20px">${x.w.length}</span></summary>
  <div class="row" style="padding-top:0"><span class="legend" style="margin:0">年ごと</span><span class="tr"><i style="width:${x.w.length / mx * 100}%"></i></span><span class="num">${ys.filter(y => x.w.some(w => w.year === y)).map(y => `${y}年 ${x.w.filter(w => w.year === y).length}`).join('・')}</span></div>
  <div class="list" style="margin:6px 0 4px">${x.w.sort((a, b) => b.year - a.year).map(w => { const g = G(w.gid); return `<button class="ev sm" data-act="edit" data-id="${esc(g.id)}"><span class="d"><b class="nf" style="font-size:14px">${w.year}</b></span><span class="ex"><b style="font-size:13.5px">${showT(g)}</b><small>${fmtD(w.date)}</small></span></button>`; }).join('')}</div></details>`).join('') : '<div class="empty"><img src="img/unknown.jpg" alt="">まだ「できた」がありません</div>'}`;
}
function vJourney() {
  const W = S.wins.filter(w => G(w.gid)).length, hd = S.logs.filter(l => l.kind === 'habit').length;
  const miss = S.goals.filter(g => g.status === 'missed').length + S.logs.filter(l => l.kind === 'try').length;
  const ys = allYears().filter(y => y <= curY() && yGoals(y).length);
  const next = MILES.find(m => m[0] > W);
  return `<div class="kpis"><div><span>できたこと</span><b>${W}</b></div><div><span>習慣の記録</span><b>${hd}<small>日</small></b></div><div><span>挑戦</span><b>${miss}</b></div><div><span>続けた年</span><b>${ys.length}</b></div></div>
  ${next ? `<p class="note" style="margin-top:12px">次の節目「${next[1]}」まで、あと <b class="nf">${next[0] - W}</b></p>` : ''}
  <h3>節目</h3><div class="ms">${MILES.slice(0, Math.max(4, MILES.findIndex(m => m[0] > W) + 2)).map(([n, t]) => `<div class="${W >= n ? '' : 'off'}"><img src="${W >= n ? 'img/found.jpg' : 'img/unknown.jpg'}" alt=""><span><b>${t}</b><small>これまでに ${n}個できる${W >= n ? '　·　到達' : ''}</small></span></div>`).join('')}</div>
  <h3>年ごとの達成率</h3>${ys.length ? ys.map(y => { const s = yStat(y); return `<button class="row" data-act="openYear" data-y="${y}"><span class="nf">${yl(y)}</span><span class="tr"><i style="width:${s.rate}%"></i></span><span class="num">${s.done}/${s.den}（${s.rate}%）</span></button>`; }).join('') : '<p class="sub">まだありません</p>'}
  <button class="btn wide" data-act="feedback">困ったこと・ご要望を送る</button>`;
}

/* ========== 操作 ========== */
function quickAdd(title, y) {
  title = title.trim(); if (!title) return;
  const dup = findDup(title);
  if (dup) { ask(`「${plain(dup.title)}」はもう登録されています（${yl(planY(dup))}）。\n${yl(y)}に入れますか？`, `${yl(y)}に入れる`).then(ok => { if (!ok) return; snap(); setYear(dup, y); if (y != null && y <= curY()) ensureYear(y); touch(dup); persist(); render(); toast(`${yl(y)}に入れました`, undo); }); return; }
  snap();
  const g = mkGoal({ title, cat: suggestCat(title), regYear: y ?? curY() });
  if (y != null) { g.years = [{ y, st: 'in' }]; if (y <= curY()) ensureYear(y); }
  S.goals.push(g); V.flash = g.id; persist(); render(); setTimeout(() => { V.flash = null; }, 50);
  toast(y != null && y > curY() ? `${yl(y)}（${rel(y)}）に入れました` : `「${plain(title)}」を追加${g.cat ? `（${catName(g.cat)}）` : ''}`, () => openEdit(G(g.id)), 'くわしく');
}
function setStatus(g, s, opt = {}) {
  snap(); const old = g.status; g.status = s; hist(g, '状態', ST[old], ST[s]);
  if (s === 'done') { let w = winOf(g); const date = opt.date ?? today(); const yy = opt.year ?? (date ? yearOf(date) : (planY(g) ?? curY())); if (!w) { w = { id: uid(), gid: g.id, date, year: yy, u: Date.now() }; S.wins.push(w); } else Object.assign(w, { date, year: yy }), touch(w); if (g.type === 'long' && +g.long.target) g.long.current = Math.max(+g.long.current, +g.long.target); }
  if (old === 'done' && s !== 'done') { const w = winOf(g); if (w) { S.deleted[w.id] = Date.now(); S.wins = S.wins.filter(x => x !== w); } }
  if (s === 'missed') S.logs.push({ id: uid(), gid: g.id, d: today(), kind: 'try', t: '挑戦した', u: Date.now() });
  touch(g); persist(); render();
  if (s !== 'done') toast({ rest: 'おやすみにしました。いつでも再開できます', released: '手放しました。「もう一度」で戻せます', missed: '挑戦の記録として残しました', doing: '進行中にしました', ongoing: '継続中にしました', todo: '未着手にもどしました' }[s] || '変更しました', undo);
}
function moveNext(g, fromY) {
  snap(); fromY = fromY ?? planY(g) ?? curY(); const ny = fromY + 1;
  const m = memIn(g, fromY); if (m) { if (listMade(fromY) && fromY <= curY()) m.st = 'moved'; else g.years = g.years.filter(x => x !== m); }
  const n = memIn(g, ny); if (n) n.st = 'in'; else g.years.push({ y: ny, st: 'in' });
  if (EXCL.includes(g.status)) g.status = 'todo';
  hist(g, '予定の年', yl(fromY), yl(ny)); touch(g); persist(); render();
  toast(listMade(ny) ? `${yl(ny)}のリストに移しました` : `${yl(ny)}にやる予定に入れました`, undo);
}
function toggleHabit(g) {
  snap(); const t = today(), l = S.logs.find(x => x.gid === g.id && x.kind === 'habit' && x.d === t);
  if (l) { S.deleted[l.id] = Date.now(); S.logs = S.logs.filter(x => x !== l); } else { delete S.deleted['h_' + g.id + '_' + t]; S.logs.push({ id: 'h_' + g.id + '_' + t, gid: g.id, d: t, kind: 'habit', t: '', u: Date.now() }); if (g.status === 'todo') g.status = 'ongoing'; }
  touch(g); persist(); render();
  if (!l) { const h = habitStat(g); if (+g.habit.goal && h.total >= +g.habit.goal && g.status !== 'done') toast(`合計${h.total}回、目標に届きました！`, () => doneFlow(g), 'できたにする'); else toast(h.streak > 1 ? `連続${h.streak}日。いい流れ！` : '今日の分を記録しました', () => openLog(G(g.id)), '写真・ひとこと'); }
}

/* できた → 発見 */
function doneFlow(g, y) { D = clone(g); D._y = y; D.photos = []; added = []; finishDone(false); }
/* 思い出を残す（できたあとに、日付・写真・ひとこと） */
function openMemo(g) {
  D = clone(g); D.photos = []; added = []; removed = [];
  const w = winOf(g), wd = w ? w.date : '', mode = !w ? 'today' : !wd ? 'none' : wd.length === 7 ? 'month' : wd === today() ? 'today' : 'date';
  $('#box').innerHTML = `<div class="sh-h"><h2>思い出を残す</h2><button class="x" data-act="close" aria-label="閉じる">×</button></div>
  <p style="font-size:17px;font-weight:700;margin:0 0 4px">${txt(g.title)}</p><p class="legend" style="margin:0 0 6px">ぜんぶ空でもOK。あとからでも書けます</p>
  <span class="lb">いつ叶えた？</span><div class="tgs" id="dmode">${[['today', '今日'], ['date', '日付をえらぶ'], ['month', '月だけ'], ['none', '覚えてない']].map(([k, l]) => `<button type="button" class="tg" data-act="dmode" data-m="${k}" aria-pressed="${k === mode}">${l}</button>`).join('')}</div>
  <input type="date" id="d_date" class="in ${mode === 'date' ? '' : 'hide'}" style="margin-top:8px" value="${mode === 'date' ? wd : today()}"><input type="month" id="d_month" class="in ${mode === 'month' ? '' : 'hide'}" style="margin-top:8px" value="${mode === 'month' ? wd : today().slice(0, 7)}">
  <div class="f"><span>写真</span><div class="ph" id="e_ph"></div><label class="btn sm">写真を選ぶ<input type="file" accept="image/*" multiple id="e_file" hidden></label></div>
  <div class="f"><span>ひとこと</span><textarea id="d_memo" placeholder="どうだった？ だれと？"></textarea><button type="button" class="btn sm" style="margin-top:6px" data-act="hideSel" data-for="d_memo">${svg(ICO.lock)}選んだ部分を隠す</button></div>
  <label class="f"><span>使ったお金（円）</span><input type="number" inputmode="numeric" min="0" id="d_sp" value="${+g.spent || ''}"></label>
  <button class="btn big pri" data-act="memoSave">保存</button>`;
  renderPh(); openModal();
}
function saveMemo() {
  const g = G(D.id); if (!g) return; snap();
  const m = ($('#dmode [aria-pressed=true]') || {}).dataset?.m || 'today';
  const date = m === 'date' ? ($('#d_date').value || today()) : m === 'month' ? ($('#d_month').value || '') : m === 'none' ? '' : today();
  let w = winOf(g); if (!w && g.status !== 'done') { setStatus(g, 'done', { date }); w = winOf(g); }
  if (w && w.date !== date) { w.date = date; if (date) w.year = yearOf(date.length === 7 ? date + '-01' : date); touch(w); }
  const t = $('#d_memo').value.trim(), sp = +$('#d_sp').value || 0;
  if (t || D.photos.length) S.mems.push({ id: uid(), gid: g.id, d: date, text: t, photos: D.photos.slice(), u: Date.now() });
  if (sp !== (+g.spent || 0)) g.spent = sp;
  touch(g); added = []; persist(); closeModal(); render(); toast('思い出を残しました', undo);
}
function finishDone(rec) {
  const g = G(D.id); if (!g) return;
  let date = today();
  if (rec) { const m = ($('#dmode [aria-pressed=true]') || {}).dataset?.m || 'today'; date = m === 'date' ? ($('#d_date').value || today()) : m === 'month' ? ($('#d_month').value || '') : m === 'none' ? '' : today(); }
  const yy = date ? yearOf(date.length === 7 ? date + '-01' : date) : (D._y || planY(g) || curY());
  setStatus(g, 'done', { date, year: yy });
  if (rec) { const t = $('#d_memo').value.trim(), sp = +$('#d_sp').value || 0; if (t || D.photos.length) S.mems.push({ id: uid(), gid: g.id, d: date, text: t, photos: D.photos.slice(), u: Date.now() }); if (sp) g.spent = sp; touch(g); }
  if (planY(g) == null || planY(g) > yy) { setYear(g, yy); ensureYear(yy); }
  added = []; persist(); showFound(g);
}
function showFound(g) {
  const L = yGoals(planY(g) ?? curY()).filter(x => !EXCL.includes(x.status)).sort((a, b) => a.c - b.c), no = L.findIndex(x => x.id === g.id) + 1;
  const W = S.wins.length, mile = MILES.find(m => m[0] === W), w = winOf(g);
  const line = w && w.year > g.regYear ? `${yl(g.regYear)}に書いて、${yl(w.year)}に叶った` : w ? fmtD(w.date) : '';
  $('#box').innerHTML = `<div class="found"><img src="img/found.jpg" alt=""><div class="in2"><p class="k">DISCOVERED${no ? '　No.' + String(no).padStart(3, '0') : ''}</p><h2>新しい自分に、出会った。</h2></div>
  <div class="fcard"><div><img src="${g.cat ? catImg(g.cat) : typeImg(g.type)}" ${coverOf(g) ? `data-pid="${esc(coverOf(g))}"` : ''} alt=""><div class="t"><small>${esc(catName(g.cat))}　·　${TYPES[g.type][0]}</small><b>${txt(g.title)}</b><small>${esc(line)}</small></div></div></div></div>
  ${mile ? `<p class="note" style="text-align:center;margin-top:16px">これまでに${mile[0]}個できました。節目「<b>${mile[1]}</b>」に届きました</p>` : ''}
  <p class="note" style="text-align:center;margin:14px 0 0">「できたこと」に入りました　<button class="lnk" style="min-height:0;padding:0;font-size:inherit" data-act="foundUndo">取り消す</button></p>
  <button class="btn big" style="margin-top:14px" data-act="memAdd" data-id="${esc(g.id)}">${svg(ICO.plus)}写真・ひとことを残す（あとでもOK）</button>
  <button class="btn big pri" data-act="close">とじる</button>
  <p style="text-align:center;margin:8px 0 0"><button class="lnk" data-act="special" data-id="${esc(g.id)}" aria-pressed="${g.special}">${g.special ? '★ 特別なカードにしました' : '☆ 特別なカードにする'}</button></p>`;
  openModal(); fillImgs($('#box'));
}

/* 記録（資格・長期・ふつうのメモ） */
function openLog(g) {
  D = clone(g);
  const isL = g.type === 'long', isC = g.type === 'cert', isH = g.type === 'habit'; D.photos = []; added = [];
  $('#box').innerHTML = `<div class="sh-h"><h2>記録をつける</h2><button class="x" data-act="close" aria-label="閉じる">×</button></div><p style="font-weight:700;margin:2px 0">${txt(g.title)}</p>
  ${isL ? `<div class="f"><span>いまどこまで？</span><div class="g3"><button type="button" class="btn" data-act="lstep" data-n="-1" aria-label="へらす">−</button><input id="l_n" class="in nf" style="text-align:center;font-size:22px" type="number" inputmode="numeric" value="${+g.long.current || 0}"><span style="white-space:nowrap;color:var(--mut)">${+g.long.target ? '/ ' + g.long.target : ''}${esc(g.long.unit)}</span><button type="button" class="btn" data-act="lstep" data-n="1" aria-label="ふやす">＋</button></div></div>` : ''}
  ${isC ? `<label class="f"><span>勉強した時間（時間）</span><input id="l_h" type="number" inputmode="decimal" step="0.5" min="0" placeholder="例：1.5"></label>` : ''}
  <label class="f"><span>${isH ? 'ひとこと（任意）' : 'なにをした？（任意）'}</span><input id="l_t" placeholder="${isC ? '例：模試1回分' : isL ? '例：全巻そろえた' : isH ? '例：20分できた' : '例：予約した'}"></label>
  <label class="f"><span>日にち</span><input type="date" id="l_d" value="${today()}"></label>
  ${isH ? '<p class="legend" style="margin:6px 0 0">この日を「やった日」にもします</p>' : ''}
  <div class="f"><span>写真（任意）</span><div class="ph" id="e_ph"></div><label class="btn sm">写真を選ぶ<input type="file" accept="image/*" multiple id="e_file" hidden></label></div>
  <button class="btn big pri" data-act="saveLog">記録する</button>
  ${isC ? `<div class="g2" style="margin-top:8px"><button class="btn" data-act="certPass">合格した！</button><button class="btn" data-act="certMiss">今回は届かなかった</button></div>` : ''}
  ${logsOf(g).length ? `<h3>これまでの記録</h3>${logList(g, false)}` : ''}`;
  renderPh(); openModal();
}
function logList(g, del) { return `<div class="logs">${logsOf(g).map(l => `<div class="lg"><span class="nf">${l.d ? `${+l.d.slice(5, 7)}/${+l.d.slice(8, 10)}` : '—'}</span><span>${l.kind === 'try' ? '挑戦：' : ''}${txt(l.t)}${l.n != null ? ` <b class="nf">${l.n}${esc(g.long.unit)}</b>` : ''}${+l.h ? ` <b class="nf">${l.h}h</b>` : ''}</span>${del ? `<button type="button" class="x sm" data-act="rmLog" data-l="${esc(l.id)}" aria-label="消す">×</button>` : ''}</div>`).join('')}</div>`; }
function saveLog() {
  const g = G(D.id); if (!g) return;
  const t = $('#l_t').value.trim(), d = $('#l_d').value || today(), nEl = $('#l_n'), hEl = $('#l_h');
  const n = nEl ? Math.max(0, +nEl.value || 0) : null, h = hEl ? Math.max(0, +hEl.value || 0) : 0;
  const ph = D.photos.slice(), isH = g.type === 'habit';
  if (!isH && !t && !h && !ph.length && (n == null || n === +g.long.current)) { toast('なにか書くか、数を変えてね'); return; }
  snap();
  if (isH && !S.logs.some(l => l.gid === g.id && l.kind === 'habit' && l.d === d)) { const id = 'h_' + g.id + '_' + d; delete S.deleted[id]; S.logs.push({ id, gid: g.id, d, kind: 'habit', t: '', u: Date.now() }); if (g.status === 'todo') g.status = 'ongoing'; }
  if (ph.length) S.mems.push({ id: uid(), gid: g.id, d, text: (h || (nEl && n !== +g.long.current)) ? '' : t, photos: ph, u: Date.now() });
  if ((t && !ph.length) || h || (nEl && n !== +g.long.current)) S.logs.push({ id: uid(), gid: g.id, d, kind: 'note', t, n: nEl && n !== +g.long.current ? n : null, h: h || 0, u: Date.now() });
  added = [];
  if (nEl) g.long.current = n; if (g.status === 'todo') g.status = isH ? 'ongoing' : 'doing';
  touch(g); closeModal(); persist(); render();
  if (g.type === 'long' && +g.long.target && n >= +g.long.target) toast('目標に届きました！', () => doneFlow(g), 'できたにする'); else toast('記録しました', undo);
}

/* ⋯ メニュー */
function openMenu(g, y) {
  const s = g.status, A = [];
  if (s !== 'done') A.push(['done', 'できた', '達成として記録', 'ink']);
  A.push(['next', '来年へ', `${yl((y ?? planY(g) ?? curY()) + 1)}のリストへ`, 'lav']);
  const full = !SIMPLE();
  if (full && !['doing', 'ongoing'].includes(s)) A.push(['st:' + (g.type === 'habit' ? 'ongoing' : 'doing'), g.type === 'habit' ? '継続中にする' : '進行中にする', '', 'blue']);
  if (s !== 'rest') A.push(['st:rest', 'おやすみ', 'また再開するつもり', '']);
  if (full && s !== 'missed' && g.type !== 'habit') A.push(['st:missed', '今回は届かなかった', '挑戦の記録として残す', '']);
  if (s !== 'released') A.push(['st:released', '手放す', '自分で選んでやめる', '']);
  if (s !== 'todo') A.push(['st:todo', s === 'done' ? '「できた」を取り消す' : '未着手にもどす', '', '']);
  A.push(['mv', 'ほかの年に入れ直す', 'まちがえた年に入れたときなど。元の年には残りません', 'blue']);
  A.push(['someday', '「いつか」に移す', '年を決めずにためておく', '']);
  if (full) A.push(['swap', '別の目標と入れ替える', 'この目標は「手放した」に', '']);
  if (full || g.type !== 'once') A.push(['log', '記録をつける', g.type === 'habit' ? 'ほかの日の分・写真・ひとこと' : '写真・ひとことも残せる', '']);
  A.push(['edit', 'くわしく見る・編集', '', '']);
  $('#box').innerHTML = `<div class="sh-h"><h2 style="font-size:17px">${showT(g)}</h2><button class="x" data-act="close" aria-label="閉じる">×</button></div><p class="legend" style="margin:0 0 12px">いまの状態：${ST[s]}</p>
  <div class="acts" data-id="${esc(g.id)}" data-y="${y ?? ''}">${A.map(([k, l, d, c]) => `<button data-act="mact" data-k="${k}"><i class="${c}"></i><span>${l}${d ? `<small>${d}</small>` : ''}</span></button>`).join('')}</div>`;
  openModal();
}

/* 追加・編集 */
function openEdit(g, def = {}) {
  const isNew = !g; added = []; removed = [];
  D = g ? clone(g) : mkGoal(Object.assign({ cat: V.cat || '' }, def));
  if (isNew && def.year !== undefined) D.years = def.year != null ? [{ y: def.year, st: 'in' }] : [];
  else if (isNew) D.years = [{ y: V.view === 'list' ? V.year : curY(), st: 'in' }];
  D._new = isNew; D._mems = clone(memsOf(D)); D.photos = []; D._hd = new Set(S.logs.filter(l => l.gid === D.id && l.kind === 'habit').map(l => l.d));
  const c = curY(), py = planY(D), yrs = [...new Set([...allYears().filter(y => y < c), ...Array.from({ length: 11 }, (_, i) => c + i), ...(py != null ? [py] : [])])].sort((a, b) => a - b);
  const w = winOf(D);
  const hasAdv = !isNew && (D.type !== 'once' || D.date || +D.budget || +D.spent || D.who.length || D.months.length || D.season || D.cover || logsOf(D).length);
  $('#box').innerHTML = `<div class="sh-h"><h2>${isNew ? 'やりたいことを追加' : 'くわしく'}</h2><button class="x" data-act="close" aria-label="閉じる">×</button></div>
  <div class="f"><span>やりたいこと</span><input id="e_t" value="${esc(D.title)}" placeholder="例：TOEICで800点を取る" autocomplete="off"><button type="button" class="btn sm" style="margin-top:6px" data-act="hideSel" data-for="e_t">${svg(ICO.lock)}選んだ部分を隠す</button><p class="legend" id="e_prev" style="margin:6px 0 0">${/\|\|/.test(D.title) ? 'シェアでの見え方：' + esc(mask(D.title)) : ''}</p></div>
  <div class="f"><span>カテゴリー <small id="e_sg" style="color:var(--lav2)"></small></span><div class="cgrid" id="e_c">${S.cats.map(x => `<button type="button" data-act="cat" data-c="${esc(x.id)}" aria-pressed="${D.cat === x.id}"><img src="${catImg(x.id)}" alt="">${esc(x.name)}</button>`).join('')}<button type="button" data-act="cat" data-c="" aria-pressed="${!D.cat}"><span class="ph">—</span>なし</button><button type="button" data-act="newCat"><span class="ph">＋</span>つくる</button></div></div>
  
  <label class="f"><span>どの年のリスト？</span><select id="e_y">${yrs.map(y => `<option value="${y}" ${py === y ? 'selected' : ''}>${yl(y)}${y === c ? '（今年）' : y > c ? '（' + rel(y) + '）' : ''}${!listMade(y) && y > c ? '・やる予定' : ''}</option>`).join('')}<option value="" ${py == null ? 'selected' : ''}>いつか（未定）</option></select></label>
  <details class="fold" ${D.status === 'done' || D._mems.length ? 'open' : ''}><summary>達成と思い出</summary>
  <label class="f"><span>叶えた日（わかれば。月だけ・空でもOK）</span><input id="e_wd" value="${esc(w ? w.date : '')}" placeholder="2026-06-14 / 2026-06 / 空"></label>
  <div id="e_mems">${memList()}</div>
  <div class="f"><span>思い出を足す（ひとこと）</span><textarea id="e_memo" placeholder="どうだった？"></textarea><button type="button" class="btn sm" style="margin-top:6px" data-act="hideSel" data-for="e_memo">${svg(ICO.lock)}選んだ部分を隠す</button></div>
  <div class="f"><span>写真</span><div class="ph" id="e_ph"></div><label class="btn sm">写真を選ぶ<input type="file" accept="image/*" multiple id="e_file" hidden></label></div></details>
    <details class="fold adv" ${!SIMPLE() || hasAdv ? 'open' : ''}><summary>もっとくわしく（タイプ・やる日・予算・だれと・カードの絵 など）</summary>
  <div class="f"><span>どんな目標？</span><div class="tiles" id="e_ty">${Object.entries(TYPES).map(([k, [l]]) => `<button type="button" data-act="ty" data-t="${k}" aria-pressed="${D.type === k}"><img src="${typeImg(k)}" alt="">${l}</button>`).join('')}</div><p class="legend" id="e_tyd" style="margin:6px 0 0">${TYPES[D.type][1]}</p></div>
  <div id="e_tf"></div>
  <label class="f"><span>やる日（決まっていれば）</span><input type="date" id="e_dt" value="${esc(D.date)}"></label>
  <button type="button" class="btn sm" data-act="ics" style="margin-top:6px">${svg(ICO.cal)}スマホのカレンダーに入れる</button>
  <div class="f"><span>いまの状態</span><div class="tgs" id="e_s">${Object.entries(ST).map(([k, l]) => `<button type="button" class="tg" data-act="pickSt" data-s="${k}" aria-pressed="${D.status === k}">${l}</button>`).join('')}</div></div>
  <div class="g2"><label class="f"><span>予定の支出（円）</span><input id="e_b" type="number" inputmode="numeric" min="0" value="${+D.budget || ''}"></label><label class="f"><span>使った（円）</span><input id="e_sp" type="number" inputmode="numeric" min="0" value="${+D.spent || ''}"></label></div>
  <div class="f"><span>だれと</span><div class="tgs" id="e_w">${S.who.map(x => `<button type="button" class="tg" data-act="tog" data-w="${esc(x)}" aria-pressed="${D.who.includes(x)}">${esc(x)}</button>`).join('')}</div><div class="g3" style="margin-top:6px"><input id="e_nw" class="in" placeholder="ほかの人を追加"><button type="button" class="btn sm" data-act="addWho">追加</button></div></div>
  <details class="fold" ${D.months.length || D.season ? 'open' : ''}><summary>やる月・季節</summary><div class="months" id="e_m">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(m => `<button type="button" class="tg" data-act="tog" data-m="${m}" aria-pressed="${D.months.includes(m)}">${m}月</button>`).join('')}</div>
  <label class="f"><span>季節</span><select id="e_se"><option value="">なし</option>${Object.keys(SEASONS).map(x => `<option ${D.season === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label></details>
  <details class="fold" ${logsOf(D).length ? 'open' : ''}><summary>日々の記録（${logsOf(D).length}）</summary><div id="e_logs">${logList(D, true)}</div>
  <div class="g2"><input type="date" id="la_d" class="in" value="${today()}" aria-label="日にち"><input id="la_t" class="in" placeholder="なにをした？" aria-label="記録"></div><button type="button" class="btn sm" style="margin-top:6px" data-act="addLog">記録を追加</button></details>
  <div class="f"><span>カードの絵（自分の写真にも変えられる）</span><div class="cov" id="e_cov"></div></div>
  </details>
  <div class="sbox"><label class="chkl"><input type="checkbox" id="e_spc" ${D.special ? 'checked' : ''}> 特別なカードにする</label><label class="chkl"><input type="checkbox" id="e_sec" ${D.secret ? 'checked' : ''}> ひみつにする（一覧ではぼかし、シェアに出さない）</label></div>
  ${!isNew && D.hist.length ? `<details class="fold"><summary>変更の履歴</summary><div class="hist">${D.hist.slice().reverse().map(h => `${new Date(h.at).toLocaleDateString('ja-JP')}　${esc(h.what)}：${esc(h.from) || '—'} → ${esc(h.to) || '—'}`).join('<br>')}</div></details>` : ''}
  <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:18px"><button class="btn pri" style="flex:1 1 100%;min-height:52px" data-act="save">保存</button>${isNew ? '' : `${D.status === 'done' ? `<button class="btn" data-act="share" data-k="item">${svg(ICO.share)}シェア</button>` : D.type === 'habit' ? `<button class="btn" data-act="share" data-k="habit1">${svg(ICO.share)}シェア</button>` : ''}<button class="btn" data-act="emenu">状態を変える</button><button class="btn" style="color:#8b8a96" data-act="del">削除</button>`}</div>`;
  renderTF(); renderPh(); renderCov(); openModal(); fillImgs($('#box')); D._edit = true; D._sig = formSig();
  if (isNew) setTimeout(() => { const t = $('#e_t'); if (t && matchMedia('(min-width:700px)').matches) t.focus(); }, 60);
}
function memList() { return D._mems.length ? `<div class="logs">${D._mems.map(m => `<div class="lg"><span class="nf">${m.d ? fmtD(m.d) : '—'}</span><span>${txt(m.text) || ''}${(m.photos || []).length ? `<span class="tag" style="margin-left:4px">写真${m.photos.length}</span>` : ''}</span><button type="button" class="x sm" data-act="rmMem" data-m="${esc(m.id)}" aria-label="消す">×</button></div>`).join('')}</div>` : ''; }
function renderTF() {
  const t = D.type, el = $('#e_tf'); if (!el) return;
  const hf = D.habit.freq || 'week';
  el.innerHTML = t === 'habit' ? `<label class="f"><span>ペース</span><select id="h_f">${Object.entries(FREQ).map(([k, l]) => `<option value="${k}" ${hf === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    ${hf === 'week' || hf === 'month' ? `<label class="f"><span>${hf === 'week' ? '1週間' : '1か月'}に何回？</span><input id="h_p" type="number" inputmode="numeric" min="0" value="${+D.habit.per || ''}" placeholder="例：3"></label>` : ''}
    ${hf === 'dows' ? `<div class="f"><span>やる曜日（ほかの日にやっても「振替」として数えます）</span><div class="dows">${[1, 2, 3, 4, 5, 6, 0].map(i => `<button type="button" class="tg" data-act="dw" data-i="${i}" aria-pressed="${(D.habit.dows || []).includes(i)}">${'日月火水木金土'[i]}</button>`).join('')}</div></div>` : ''}
    ${hf === 'every' ? `<label class="f"><span>何日おき？（遅れたら、やった日から数え直します）</span><input id="h_n" type="number" inputmode="numeric" min="1" value="${+D.habit.n || 2}"></label>` : ''}
    <label class="f"><span>合計の目標日数（あれば）</span><input id="h_g" type="number" inputmode="numeric" min="0" value="${+D.habit.goal || ''}" placeholder="例：50"></label>${habitStats()}${habitCal()}`
    : t === 'cert' ? `<div class="g2"><label class="f"><span>試験日</span><input id="c_e" type="date" value="${esc(D.cert.exam)}"></label><label class="f"><span>期限</span><input id="c_d" type="date" value="${esc(D.cert.deadline)}"></label></div>`
    : t === 'long' ? `<div class="g2"><label class="f"><span>はじめる年</span><input id="o_s" type="number" inputmode="numeric" value="${D.long.start ?? ''}"></label><label class="f"><span>達成したい年</span><input id="o_e" type="number" inputmode="numeric" value="${D.long.end ?? ''}"></label></div>
      <div class="f"><span>進み具合（例：500 万円 / 105 巻）</span><div class="g3"><input id="o_c" class="in" type="number" inputmode="decimal" value="${+D.long.current || 0}" aria-label="いま"><span>/</span><input id="o_t" class="in" type="number" inputmode="decimal" value="${+D.long.target || ''}" placeholder="目標" aria-label="目標"><input id="o_u" class="in" style="max-width:80px" value="${esc(D.long.unit)}" placeholder="単位" aria-label="単位"></div></div>
      <div class="f"><span>中間目標</span><div id="o_st">${D.long.steps.map(s => `<label class="chkl"><input type="checkbox" data-step="${esc(s.id)}" ${s.done ? 'checked' : ''}> ${esc(s.t)} <button type="button" class="x sm" style="margin-left:auto" data-act="rmStep" data-s="${esc(s.id)}" aria-label="消す">×</button></label>`).join('')}</div><div class="g3"><input id="o_ns" class="in" placeholder="例：2027年までに半分"><button type="button" class="btn sm" data-act="addStep">追加</button></div></div>` : '';
  $('#e_tyd').textContent = TYPES[t][1];
}
function habitStats() {
  if (D._new) return '';
  const g = Object.assign({}, G(D.id) || D, { habit: D.habit }), h = habitStat(g), y = curY(), yd = h.days.filter(d => yearOf(d) === y).length;
  return `<div class="kpis" style="margin:6px 0 10px"><div><span>合計</span><b>${h.total}<small>日</small></b></div><div><span>いまの連続</span><b>${h.streak}<small>日</small></b></div><div><span>最長の連続</span><b>${h.best}<small>日</small></b></div><div><span>今月</span><b>${h.mo}<small>日</small></b></div><div><span>${yl(y)}</span><b>${yd}<small>日</small></b></div><div><span>週の目標</span><b>${h.wstreak}<small>週連続</small></b></div></div>`;
}
function habitCal() {
  const t = today(), days = [];
  let d = addDays(t, -(27 + ((new Date(t + 'T00:00:00').getDay() + 6) % 7))); while (d <= t) { days.push(d); d = addDays(d, 1); }
  return `<div class="f"><span>やった日（タップでつける・外す。保存で反映）　合計 <b class="nf">${D._hd.size}</b>日</span><div class="hcal">${'月火水木金土日'.split('').map(w => `<i>${w}</i>`).join('')}${days.map(x => `<button type="button" data-act="hd" data-d="${x}" aria-pressed="${D._hd.has(x)}" class="${x === t ? 'td' : ''}">${+x.slice(8, 10)}</button>`).join('')}</div></div>`;
}
function readTF() {
  if (D.type === 'habit' && $('#h_f')) { D.habit.freq = $('#h_f').value; if ($('#h_p')) D.habit.per = +$('#h_p').value || 0; if ($('#h_n')) D.habit.n = Math.max(1, +$('#h_n').value || 2); D.habit.goal = +$('#h_g').value || 0; }
  if (D.type === 'cert' && $('#c_e')) D.cert = { exam: $('#c_e').value, deadline: $('#c_d').value };
  if (D.type === 'long' && $('#o_s')) { D.long.start = +$('#o_s').value || null; D.long.end = +$('#o_e').value || null; D.long.current = +$('#o_c').value || 0; D.long.target = +$('#o_t').value || 0; D.long.unit = $('#o_u').value.trim(); document.querySelectorAll('[data-step]').forEach(cb => { const s = D.long.steps.find(x => x.id === cb.dataset.step); if (s) s.done = cb.checked; }); }
}
function renderCov() { const el = $('#e_cov'); if (!el) return; const src = D.cat ? catImg(D.cat) : typeImg(D.type); const cur = D.cover || (D._mems || []).flatMap(m => m.photos || [])[0];
  el.innerHTML = `<span class="gth" style="width:64px;height:64px"><img src="${src}" ${cur ? `data-pid="${esc(cur)}"` : ''} alt=""></span><label class="btn sm">写真にする<input type="file" accept="image/*" id="e_cvf" hidden></label>${D.cover ? '<button type="button" class="btn sm" data-act="rmCov">元の絵にもどす</button>' : ''}<small class="legend" style="margin:0;flex-basis:100%">${D.cover ? '選んだ写真を使っています' : cur ? '思い出の写真を使っています' : 'カテゴリーの絵を使っています'}</small>`; fillImgs(el); }
function renderPh() { const el = $('#e_ph'); if (!el) return; el.innerHTML = D.photos.map(p => `<div class="th"><img data-pid="${esc(p)}" alt=""><button type="button" data-act="rmPh" data-pid="${esc(p)}" aria-label="外す">×</button></div>`).join(''); fillImgs(el); }
function compress(file) { return new Promise(res => { const fr = new FileReader(); fr.onload = () => { const im = new Image(); im.onload = () => { const k = Math.min(1, 1400 / Math.max(im.width, im.height)); const c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', .8)); }; im.onerror = () => res(null); im.src = fr.result; }; fr.onerror = () => res(null); fr.readAsDataURL(file); }); }
async function addPhotos(files) { toast('写真を読み込み中…'); for (const f of files) { const u = await compress(f); if (!u) continue; const id = 'p' + uid(); await phSet(id, u); D.photos.push(id); added.push(id); } renderPh(); toast('写真を追加しました'); }
async function commit() {
  const t = $('#e_t').value.trim(); if (!t) { toast('やりたいことを書いてね'); $('#e_t').focus(); return false; }
  readTF();
  const isNew = D._new, old = isNew ? null : G(D.id);
  if (isNew) { const dup = findDup(t); if (dup && !(await ask(`「${plain(dup.title)}」がすでにあります（${yl(planY(dup))}）。\nそれでも別の目標として追加しますか？`, '別に追加する'))) return false; }
  snap();
  const yv = $('#e_y').value, ny = yv === '' ? null : +yv;
  const g = old || mkGoal({ id: D.id, c: D.c, regYear: ny ?? curY() });
  if (old && old.title !== t) hist(g, '内容', plain(old.title), plain(t));
  if (old && old.date !== $('#e_dt').value) hist(g, '予定日', old.date, $('#e_dt').value);
  if (old && D.type === 'cert' && (old.cert.exam !== D.cert.exam || old.cert.deadline !== D.cert.deadline)) hist(g, '期限', old.cert.exam || old.cert.deadline, D.cert.exam || D.cert.deadline);
  Object.assign(g, { cover: D.cover || '', title: t, type: D.type, cat: D.cat, date: $('#e_dt').value, budget: +$('#e_b').value || 0, spent: +$('#e_sp').value || 0, who: [...document.querySelectorAll('#e_w [aria-pressed=true]')].map(b => b.dataset.w), months: [...document.querySelectorAll('#e_m [aria-pressed=true]')].map(b => +b.dataset.m), season: $('#e_se').value, special: $('#e_spc').checked, secret: $('#e_sec').checked, habit: D.habit, cert: D.cert, long: D.long });
  if (isNew) { g.years = []; S.goals.push(g); }
  if (isNew || planY(g) !== ny) setYear(g, ny);
  if (ny != null && ny <= curY()) ensureYear(ny);
  for (const l of D._rmLogs || []) { S.deleted[l] = Date.now(); S.logs = S.logs.filter(x => x.id !== l); }
  for (const l of D._addLogs || []) S.logs.push(l);
  if (D._hd) { const cur = S.logs.filter(l => l.gid === g.id && l.kind === 'habit'); cur.forEach(l => { if (!D._hd.has(l.d)) { S.deleted[l.id] = Date.now(); S.logs = S.logs.filter(x => x !== l); } }); for (const d of D._hd) if (!cur.some(l => l.d === d)) { const id = 'h_' + g.id + '_' + d; delete S.deleted[id]; S.logs.push({ id, gid: g.id, d, kind: 'habit', t: '', u: Date.now() }); } }
  const keep = new Set(D._mems.map(m => m.id)); S.mems.filter(m => m.gid === g.id && !keep.has(m.id)).forEach(m => { S.deleted[m.id] = Date.now(); }); S.mems = S.mems.filter(m => m.gid !== g.id || keep.has(m.id));
  const newSt = ($('#e_s [aria-pressed=true]') || {}).dataset?.s || g.status, wd = $('#e_wd') ? $('#e_wd').value.trim() : '';
  const memo = $('#e_memo') ? $('#e_memo').value.trim() : '';
  if (memo || D.photos.length) S.mems.push({ id: uid(), gid: g.id, d: wd || (newSt === 'done' ? (winOf(g) || {}).date || today() : today()), text: memo, photos: D.photos.slice(), u: Date.now() });
  if (newSt !== g.status) {
    const was = g.status; g.status = newSt; hist(g, '状態', ST[was], ST[newSt]);
    if (newSt === 'done' && !winOf(g)) S.wins.push({ id: uid(), gid: g.id, date: wd || today(), year: wd ? yearOf(wd.length === 7 ? wd + '-01' : wd) : (ny ?? curY()), u: Date.now() });
    if (was === 'done' && newSt !== 'done') { const w = winOf(g); if (w) { S.deleted[w.id] = Date.now(); S.wins = S.wins.filter(x => x !== w); } }
  } else if (g.status === 'done') { const w = winOf(g); if (w && w.date !== wd) { w.date = wd; if (wd) w.year = yearOf(wd.length === 7 ? wd + '-01' : wd); touch(w); } }
  touch(g); added = []; removed = [];
  if (V.swapFrom && isNew) { const o = G(V.swapFrom); if (o) { const w = o.status; o.status = 'released'; hist(o, '入れ替え', ST[w], `手放した（→「${plain(t)}」）`); touch(o); } V.swapFrom = null; }
  persist(); closeModal(); render();
  toast(isNew ? (ny != null && ny > curY() ? `${yl(ny)}に入れました` : '追加しました') : '保存しました', undo);
  return true;
}

/* 年のリストを作る */
function openNewYear(y) {
  if (y == null) {
    $('#box').innerHTML = `<div class="sh-h"><h2>年のリストを作る</h2><button class="x" data-act="close" aria-label="閉じる">×</button></div><p class="note">昔の年も、未来の年も、いくつでも作れます。</p>
    <div class="tgs">${[curY() - 1, curY() + 1, curY() + 2, curY() + 3].filter(v => !listMade(v)).map(v => `<button type="button" class="tg" data-act="nyPick" data-y="${v}">${yl(v)}（${rel(v)}）</button>`).join('')}</div>
    <label class="f"><span>年</span><input id="ny" type="number" inputmode="numeric" value="${curY() + 1}"></label><button class="btn big pri" data-act="nyGo">つぎへ</button>`;
    openModal(); return;
  }
  const pend = yGoals(y).filter(g => isActive(g) || g.status === 'done'), sd = someday(), prev = listMade(y - 1) ? yGoals(y - 1).filter(isActive) : [];
  const row = (g, on, grp) => `<label class="chkl" style="min-height:44px"><input type="checkbox" data-ny="${grp}" value="${esc(g.id)}" ${on ? 'checked' : ''}> ${showT(g)}</label>`;
  $('#box').innerHTML = `<div class="sh-h"><h2>${yl(y)}の100をつくる</h2><button class="x" data-act="close" aria-label="閉じる">×</button></div>
  <p class="note">選ぶだけで始められます。あとからいつでも追加・入れ替えできます。</p>
  ${pend.length ? `<h3>この年にやる予定にしていたもの（${pend.length}）</h3><p class="legend">チェックを外すと「いつか」に戻ります</p>${pend.map(g => row(g, true, 'p')).join('')}` : ''}
  ${prev.length && y <= curY() + 1 ? `<h3>${yl(y - 1)}のまだのもの（${prev.length}）</h3>${prev.map(g => row(g, false, 'v')).join('')}` : ''}
  ${sd.length ? `<h3>いつかやりたいこと（${sd.length}）</h3>${sd.map(g => row(g, false, 's')).join('')}` : ''}
  ${!pend.length && !prev.length && !sd.length ? '<p class="sub">候補はまだありません。作ってから書いていこう</p>' : ''}
  <button class="btn big pri" data-act="nyMake" data-y="${y}">${yl(y)}のリストを作る</button><p class="legend" style="text-align:center;margin-top:8px">作ったあと、アイデア集や質問からも足せます</p>`;
  openModal();
}
function makeYear(y) {
  snap(); ensureYear(y);
  document.querySelectorAll('[data-ny]').forEach(cb => { const g = G(cb.value); if (!g) return; const grp = cb.dataset.ny;
    if (grp === 'p' && !cb.checked) { g.years = g.years.filter(m => m.y !== y); hist(g, '予定の年', yl(y), 'いつか'); touch(g); }
    if (grp === 's' && cb.checked) { setYear(g, y); touch(g); }
    if (grp === 'v' && cb.checked) { const m = memIn(g, y - 1); if (m) m.st = 'moved'; if (!memIn(g, y)) g.years.push({ y, st: 'in' }); hist(g, '予定の年', yl(y - 1), yl(y)); touch(g); } });
  persist(); closeModal(); V.view = 'list'; V.sub = 'list'; V.year = y; render(); scrollTo(0, 0); const nn = yGoals(y).length; if (nn < 100) toast(`${yl(y)}のリストができました（いま${nn}個）`, () => openIdeas(y), 'アイデアを見る'); else toast(`${yl(y)}のリストができました`, undo);
}

/* まとめて貼り付け */
function openPaste() {
  const c = curY(), yrs = [...new Set([...allYears(), c, c - 1, c - 2, c - 3, c + 1])].sort((a, b) => b - a);
  $('#box').innerHTML = `<div class="sh-h"><h2>まとめて貼り付けて登録</h2><button class="x" data-act="close" aria-label="閉じる">×</button></div>
  <p class="note">紙やメモの昔のリストも、1行に1つずつ貼り付けるだけ。番号や「・」は自動で取ります。</p>
  <label class="f"><span>どの年のリスト？</span><select id="pa_y">${yrs.map(y => `<option value="${y}" ${y === V.year ? 'selected' : ''}>${yl(y)}</option>`).join('')}</select></label>
  <label class="f"><span>やりたいこと（1行に1つ）</span><textarea id="pa_t" rows="8" placeholder="富士山に登る\n沖縄旅行\nピアノを再開する"></textarea></label>
  <label class="chkl"><input type="checkbox" id="pa_c" checked> カテゴリーを自動でつける</label>
  <label class="chkl"><input type="checkbox" id="pa_d"> ぜんぶ「できた」にする（あとで1つずつ直せます）</label>
  <button class="btn big pri" data-act="pasteGo">登録する</button>`;
  openModal();
}
function pasteGo() {
  const y = +$('#pa_y').value, auto = $('#pa_c').checked, allDone = $('#pa_d').checked;
  const lines = $('#pa_t').value.split(/\n/).map(s => s.replace(/^\s*(\d+[.)．、]?|[・\-*●○■□✓✔☐☑]\s*)\s*/, '').trim()).filter(Boolean);
  if (!lines.length) { toast('1行以上書いてね'); return; }
  snap(); ensureYear(y); let n = 0, sk = 0;
  for (const t of lines) {
    const dup = findDup(t); if (dup && memIn(dup, y)) { sk++; continue; }
    if (dup) { setYear(dup, y); touch(dup); n++; continue; }
    const g = mkGoal({ title: t, cat: auto ? suggestCat(t) : '', regYear: y, status: allDone ? 'done' : 'todo' }); g.years = [{ y, st: 'in' }]; S.goals.push(g);
    if (allDone) S.wins.push({ id: uid(), gid: g.id, date: '', year: y, u: Date.now() }); n++;
  }
  persist(); closeModal(); V.view = 'list'; V.sub = 'list'; V.year = y; render(); toast(`${n}件を${yl(y)}に登録しました${sk ? `（同じもの${sk}件はとばしました）` : ''}`, undo);
}

/* はじめての紹介（チュートリアル）と、できること一覧 */
const TOUR = [
  { img: 'img/hero.jpg', t: '「やりたいこと100」ってなに？', d: '1年でやりたいことを100個書き出して、少しずつ叶えていく習慣です。<br>「海外旅行」みたいな大きな夢も、「朝日を見る」みたいな小さなことも、どちらもOK。100個に届かなくても大丈夫です。' },
  { img: 'img/type_once.jpg', t: '思いついたら、書いておく', d: '右下の「追加」から書くだけ。思いつかないときは<b>アイデア集</b>や<b>質問</b>から選べます。<br>今年だけでなく、来年・3年後・「いつか」にもためておけます。' },
  { types: true, t: '4つのタイプ', d: '一度やればOKなものから、毎日続けたいことまで。タイプに合わせて記録のしかたが変わります。' },
  { img: 'img/found.jpg', t: '叶ったら「できた」', d: '押すとカードになって<b>「できたこと」</b>に集まります。写真やひとことも残せます。<br>「来年へ」「おやすみ」「手放す」も選べます。できなかったことを責める表示はありません。' },
  { img: 'img/complete.jpg', t: 'ふりかえる・シェアする', d: '1年分を日付順に、ジャンル別に、何年分でも見返せます。<br>途中経過や結果は画像にしてシェアできます。名前や一部の言葉を隠すこともできます。' }
];
let TI = 0, TF = false;
function openTour(fromWelcome) { TI = 0; TF = !!fromWelcome; renderTour(); openModal(); $('#box').classList.add('tourbox'); }
function renderTour() {
  const s = TOUR[TI], last = TI === TOUR.length - 1;
  const media = s.types ? `<div class="ttypes">${Object.entries(TYPES).map(([k, [l, d]]) => `<div><img src="${typeImg(k)}" alt="">${l}<br><small style="font-weight:400;color:var(--mut)">${d}</small></div>`).join('')}</div>` : `<img class="timg" src="${s.img}" alt="">`;
  $('#box').innerHTML = `<div class="tour"><div class="tbar"><span class="tdots">${TOUR.map((_, i) => `<i class="${i === TI ? 'on' : ''}"></i>`).join('')}</span><button class="lnk" data-act="tourEnd">${last ? '' : 'スキップ'}</button></div>
  <div class="tbody">${media}<h2>${s.t}</h2><p>${s.d}</p></div>
  <div class="tnav"><button class="btn" data-act="tourPrev" ${TI ? '' : 'disabled style="opacity:.35"'}>もどる</button><button class="btn pri big" style="margin:0" data-act="${last ? 'tourEnd' : 'tourNext'}">${last ? (TF ? 'さっそくはじめる' : 'とじる') : '次へ'}</button></div></div>`;
}
function endTour() { M.toured = 1; saveMeta(); $('#box').classList.remove('tourbox'); closeModal(); if (TF && fresh) { W.step = 'store'; render(); scrollTo(0, 0); } }
function openHelp() {
  const Q = [
    ['今年やりたいことを書きたい', '右下の「追加」→ 書いて「追加」。続けて何個でも書けます。リストの上の欄に書いても同じです'],
    ['100個も思いつかない', '「追加」→「アイデア集・質問から選ぶ」。タップするだけで追加できます。質問に答える形でも考えられます'],
    ['昔の年のリストを入れたい', '「追加」→「まとめて貼り付け」で年を選び、1行に1つ貼るだけ。「ぜんぶできたにする」も選べます。年の並びの「＋年のリスト」からも作れます'],
    ['来年・何年後・いつかのことを書いておきたい', 'リストの年の並びの「来年から・いつか」で書く時期を選んで追加。その年のリストを作るときに、最初から入ります'],
    ['叶ったことを記録したい', 'カードの「できた」を押すだけ。日付を「覚えてない」「月だけ」にもできます。写真・ひとこと・使ったお金も残せます'],
    ['毎日・毎週続けたいことを記録したい', '追加するときタイプを「習慣」に。毎日・週◯回・曜日・◯日おきが選べて、カードの「今日やった」を押すだけ。忘れた日はカードを開いてカレンダーでつけられます'],
    ['試験や資格の勉強を管理したい', 'タイプを「資格・期限」にして試験日を入れると、あと何日かが出ます。「＋記録」で勉強した時間をためられます'],
    ['何年もかかる目標を進めたい', 'タイプを「長期」に。「50冊中33冊」のような進み具合と、途中の目標を書けます'],
    ['やる日を決めたい・予定を見たい', 'カードを開いて「やる日」を入れる。リストのいちばん下の「予定」で月ごとに見られます。スマホのカレンダーにも入れられます'],
    ['予算やかかったお金を見たい', 'カードを開いて予算と使ったお金を入れる。リストのいちばん下の「お金」で合計が見られます'],
    ['まちがえた年に入れた・別の年に入れ直したい', 'カードを長押しして、出てきた年に動かすだけ。カードの「⋯」→「ほかの年に入れ直す」でもできます。カードを開いて「どの年のリスト？」を変えても同じです'],
    ['今年はやめたい・来年に回したい', 'カードの「⋯」→「来年へ」「おやすみ」「手放す」「今回は届かなかった」。どれも責めない表示で、達成率にも入りません'],
    ['まちがえて押した', 'すぐ下に出る「元に戻す」を押す。何回分でもさかのぼれます。「できた」はカードの「⋯」から「未着手にもどす」でも戻せます'],
    ['1年をふりかえりたい', '下の「ふりかえり」。「この年」は日付順の日記のように、「ジャンル別」は何年分もまとめて、「これまで」は節目が見られます'],
    ['叶えたことを一覧で見たい', '下の「できたこと」。年ごとにも、これまでぜんぶでも見られます'],
    ['友達やSNSに共有したい', 'リストの下の「シェア」。途中経過・結果発表・宣言などの画像を作って、そのまま投稿できます。Xの投稿画面も開けます'],
    ['名前や内容を隠したい', 'カードを開いて「ひみつにする」でまるごと隠す。一部だけなら、文字を選んで「選んだ部分を隠す」→「友達」などに置きかえられます'],
    ['スマホを変えても消えないようにしたい', '設定 →「Googleでログインして保存」。新しいスマホでは「前に使っていた人はこちら」→ 同じGoogleでログイン'],
    ['迷ったときに、やることを決めてほしい', 'ホームの「今日やることを引いてみる」。予算やだれとで絞ってランダムに1つ選びます']
  ];
  $('#box').innerHTML = `<div class="sh-h"><h2>こんなときは</h2><button class="x" data-act="close" aria-label="閉じる">×</button></div>
  <div class="help"><button class="btn wide soft" style="margin:0 0 10px" data-act="tour">1分でわかる紹介をもう一度見る</button>${SIMPLE() ? '<p class="note" style="margin:0 0 6px">いまは「シンプル」表示です。習慣・資格のタイプ、予定、お金、まとめて貼り付けなどは、設定の「表示」で「ぜんぶの機能」にすると使えます。</p>' : ''}
  ${Q.map(([q, a]) => `<details class="fold qa2"><summary>${q}</summary><p>${a}</p></details>`).join('')}
  <p class="note" style="margin-top:16px">わからないことや、ほしい機能は ${FEEDBACK_URL ? '<button class="lnk" style="min-height:0;padding:0;font-size:inherit" data-act="feedback">こちらから送ってね</button>' : '設定から送れます'}</p></div>`;
  openModal();
}

/* 年をえらぶ */
function openYearPick() {
  const c = curY(), ys = [...new Set([...allYears(), c - 1, c, c + 1])].sort((a, b) => b - a), lv = V.view === 'list' || V.view === 'future';
  const row = y => { const st = yStat(y); return `<button class="yrow ${y === V.year && V.view !== 'future' ? 'on' : ''} ${y === c ? 'now' : ''}" data-act="yGo" data-y="${y}"><b>${yl(y)}</b><small>${rel(y)}</small><span>${st.n ? `${st.n}個・できた${st.done}` : listMade(y) ? '0個' : 'まだ作っていない'}</span></button>`; };
  $('#box').innerHTML = `<div class="sh-h"><h2>どの年を見る？</h2><button class="x" data-act="close" aria-label="閉じる">×</button></div>
  <p class="sub" style="margin:0 0 8px">上が昔、下が未来の順です</p>
  <div class="ylist">${ys.sort((a, b) => a - b).map(row).join('')}${lv ? `<button class="yrow ${V.view === 'future' ? 'on' : ''}" data-act="futureView"><b>いつか</b><small>年を決めていないもの</small><span>${someday().length}個</span></button>` : ''}</div>
  <button class="btn wide" data-act="newYearAsk">＋ ほかの年のリストを作る（昔の年も）</button>`;
  openModal();
}

/* 長押しでほかの年へ動かす */
const LP = { t: null, x: 0, y: 0, id: null, drag: false, ghost: null, block: false };
function lpStart(e, el) {
  if (e.target.closest('button:not(.gb), input, a, label, .gsub')) return;
  LP.id = el.dataset.id; LP.x = e.clientX; LP.y = e.clientY; clearTimeout(LP.t);
  LP.t = setTimeout(() => lpBegin(el), 450);
}
function lpBegin(el) {
  const g = G(LP.id); if (!g) return; LP.drag = true; LP.block = true;
  try { navigator.vibrate && navigator.vibrate(15); } catch (err) { }
  const r = el.getBoundingClientRect(); const gh = el.cloneNode(true); gh.className = 'gc lpghost'; gh.style.width = r.width + 'px'; gh.style.left = r.left + 'px'; gh.style.top = r.top + 'px'; document.body.appendChild(gh); LP.ghost = gh; LP.dx = LP.x - r.left; LP.dy = LP.y - r.top;
  el.classList.add('lpsrc');
  const c = curY(), py = planY(g), zones = [[c - 1, '去年'], [c, '今年'], [c + 1, '来年'], [c + 2, '再来年'], ['', 'いつか']];
  const bar = document.createElement('div'); bar.id = 'dropbar'; bar.innerHTML = `<p>ここに動かす（指をはなす）</p><div>${zones.map(([y, l]) => `<button class="dz ${String(y) === String(py ?? '') ? 'cur' : ''}" data-act="dzGo" data-y="${y}"><b>${l}</b><small>${y === '' ? '年は未定' : yl(y)}</small></button>`).join('')}</div><button class="lnk" data-act="dzCancel">やめる</button>`;
  document.body.appendChild(bar); document.body.classList.add('lpon');
}
function lpMove(e) {
  if (!LP.drag) { if (LP.t && (Math.abs(e.clientX - LP.x) > 8 || Math.abs(e.clientY - LP.y) > 8)) { clearTimeout(LP.t); LP.t = null; } return; }
  if (LP.ghost) { LP.ghost.style.left = (e.clientX - LP.dx) + 'px'; LP.ghost.style.top = (e.clientY - LP.dy) + 'px'; LP.ghost.style.display = 'none'; const z = document.elementFromPoint(e.clientX, e.clientY); LP.ghost.style.display = ''; document.querySelectorAll('.dz').forEach(d => d.classList.toggle('hov', !!z && d.contains(z))); }
}
function lpEnd(e) {
  clearTimeout(LP.t); LP.t = null; if (!LP.drag) return; LP.endAt = Date.now();
  let z = null; if (LP.ghost) { LP.ghost.style.display = 'none'; z = document.elementFromPoint(e.clientX, e.clientY); LP.ghost.remove(); LP.ghost = null; }
  document.querySelectorAll('.lpsrc').forEach(x => x.classList.remove('lpsrc'));
  const dz = z && z.closest('.dz'); LP.drag = false;
  if (dz) { lpMoveTo(dz.dataset.y); return; }
  const bar = $('#dropbar'); if (bar) bar.querySelector('p').textContent = '動かす先をタップ';
}
function lpClose() { const bar = $('#dropbar'); if (bar) bar.remove(); document.body.classList.remove('lpon'); document.querySelectorAll('.lpsrc').forEach(x => x.classList.remove('lpsrc')); setTimeout(() => { LP.block = false; }, 50); }
function lpMoveTo(v) {
  const g = G(LP.id); lpClose(); if (!g) return;
  const ny = v === '' ? null : +v, oy = planY(g); if (ny === oy) return;
  snap(); g.years = g.years.filter(m => m.st !== 'in'); if (ny != null) { const m = memIn(g, ny); if (m) m.st = 'in'; else g.years.push({ y: ny, st: 'in' }); if (ny <= curY()) ensureYear(ny); }
  hist(g, '予定の年', yl(oy), yl(ny)); touch(g); persist(); render(); toast(`「${plain(g.title)}」を${yl(ny)}に動かしました`, undo);
}
document.addEventListener('pointerdown', e => { const el = e.target.closest('#main .gc[data-id]'); if (el && e.button === 0) lpStart(e, el); });
document.addEventListener('pointermove', lpMove);
document.addEventListener('pointerup', lpEnd);
document.addEventListener('pointercancel', e => { if (LP.drag) lpEnd(e); else { clearTimeout(LP.t); LP.t = null; } });
document.addEventListener('touchmove', e => { if (LP.drag) e.preventDefault(); }, { passive: false });
document.addEventListener('contextmenu', e => { if (e.target.closest('#main .gc')) e.preventDefault(); });

/* ほかの年に入れ直す */
function openMoveYear(g) {
  const c = curY(), py = planY(g), ys = [...new Set([c - 2, c - 1, c, c + 1, c + 2, c + 3, ...allYears()])].filter(y => y >= c - 5).sort((a, b) => a - b);
  $('#box').innerHTML = `<div class="sh-h"><h2>ほかの年に入れ直す</h2><button class="x" data-act="close" aria-label="閉じる">×</button></div>
  <p style="font-weight:700;margin:0 0 4px">${showT(g)}</p><p class="legend" style="margin:0 0 12px">いまは「${yl(py)}」に入っています。選んだ年に移します（元の年には残りません）</p>
  <div class="tgs" data-id="${esc(g.id)}">${ys.map(y => `<button type="button" class="tg" style="min-height:44px" data-act="mvTo" data-y="${y}" aria-pressed="${y === py}">${yl(y)}${y === c ? '（今年）' : y === c + 1 ? '（来年）' : ''}</button>`).join('')}<button type="button" class="tg" style="min-height:44px" data-act="mvTo" data-y="" aria-pressed="${py == null}">いつか</button></div>
  <p class="note" style="margin-top:14px">今年やりきれなかったものを来年に回すときは、「⋯」の「来年へ」を使うと、今年のリストにも「来年へ回した」と残ります。</p>`;
  openModal();
}

/* 追加の入口（ひとつにまとめる） */
const ADDY = {};
function openAdd(yy, first) {
  const y = yy !== undefined ? yy : V.view === 'future' ? (V.fwhen === 'some' ? null : curY() + (+V.fwhen)) : V.view === 'list' ? V.year : curY(); ADDY.y = y; ADDY.first = !!first; ADDY.list = [];
  ADDY.chips = []; ADDY.seen = new Set(); ADDY.cat = '';
  $('#box').innerHTML = `<div class="sh-h"><h2>${first ? `${yl(y)}の100を書こう` : 'やりたいことを書く'}</h2><button class="x" data-act="close" aria-label="閉じる">×</button></div>
  <div class="wcount"><b class="nf" id="addCnt">${y == null ? someday().length : yGoals(y).length}</b><span>${y == null ? '「いつか」に' : `/ 100　${yl(y)}`}</span></div>
  ${first ? '<p class="note" style="margin:0 0 8px">思いつくまま、1つずつ。まずは10個書けたら上出来です。あとからいつでも足せます。</p>' : ''}
  <form class="qa" id="addQ"><input id="addQT" placeholder="例：一人で海外旅行" autocomplete="off" aria-label="やりたいこと"><button>追加</button></form>
  <div class="wlist" id="addL"></div>
  ${y != null ? '<div id="addB"></div>' : ''}
  <p class="lb" style="margin-top:14px" id="addIL">思いつかないときは、タップで追加</p><div class="ichips" id="addI"></div>
  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button class="btn sm" data-act="addMoreIdeas">ほかのアイデア</button><button class="btn sm" data-act="ideas">アイデア集・質問をぜんぶ見る</button></div>
  <button class="btn big pri" style="margin-top:18px" data-act="close">${first ? 'ここまでにして、リストを見る' : 'おわる'}</button>
  <p style="text-align:center;margin:6px 0 0"><button class="lnk" data-act="addDetail">日にちや予算も決めて追加する</button>${SIMPLE() ? '' : '　<button class="lnk" data-act="paste">まとめて貼り付け</button>'}</p>`;
  addChips(); addSync(); openModal(); setTimeout(() => { const t = $('#addQT'); if (t) t.focus(); }, 80);
}
function addSync() {
  const y = ADDY.y, L = y == null ? someday() : yGoals(y), el = $('#addL');
  const items = L.slice().sort((a, b) => b.c - a.c);
  if (el) el.innerHTML = items.length ? `<details class="fold wall" ${items.length <= 8 ? 'open' : ''}><summary>${y == null ? '「いつか」' : yl(y)}に書いたもの（${items.length}個）</summary><div class="wscroll">${items.map(g => `<div class="${g.id === V.flash ? 'new' : ''}">${g.status === 'done' ? CHECK : '<i></i>'}<span>${showT(g)}</span>${g.cat ? `<em>${esc(catName(g.cat))}</em>` : ''}</div>`).join('')}</div></details>` : '<p class="legend" style="margin:4px 0 0">まだ0個。1つ目を書いてみよう</p>';
  const c = $('#addCnt'); if (c) c.textContent = L.length;
  const B = $('#addB'); if (!B) return;
  if (L.length < 3) { B.innerHTML = ''; return; }
  const cnt = S.cats.filter(x => x.base).map(x => [x, L.filter(g => g.cat === x.id).length]);
  const low = cnt.filter(([, n]) => n === 0).map(([x]) => x).slice(0, 6);
  B.innerHTML = `<div class="bal"><p class="lb" style="margin:14px 0 6px">カテゴリーのかたより</p><div class="balrow">${cnt.filter(([, n]) => n).sort((a, b) => b[1] - a[1]).map(([x, n]) => `<span><img src="${catImg(x.id)}" alt="">${esc(x.name)} <b class="nf">${n}</b></span>`).join('')}</div>
  ${low.length ? `<p class="legend" style="margin:8px 0 6px">まだ0個のジャンル。タップすると、そのアイデアが出ます</p><div class="ichips">${low.map(x => `<button type="button" class="ichip ${ADDY.cat === x.id ? 'on' : ''}" data-act="addCat" data-c="${esc(x.id)}"><img src="${catImg(x.id)}" alt="">${esc(x.name)}</button>`).join('')}</div>` : ''}</div>`;
}

function addChips() {
  const have = new Set(S.goals.map(g => norm(g.title))); let pool = Object.entries(IDEAS).filter(([c]) => !ADDY.cat || c === ADDY.cat).flatMap(([c, a]) => a.map(t => [c, t])).filter(([c, t]) => !have.has(norm(t)) && !ADDY.seen.has(t)); if (pool.length < 3) { ADDY.seen.clear(); pool = Object.entries(IDEAS).filter(([c]) => !ADDY.cat || c === ADDY.cat).flatMap(([c, a]) => a.map(t => [c, t])).filter(([, t]) => !have.has(norm(t))); }
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  ADDY.chips = pool.slice(0, 6); ADDY.chips.forEach(([, t]) => ADDY.seen.add(t));
  const lb = $('#addIL'); if (lb) lb.textContent = ADDY.cat ? `「${catName(ADDY.cat)}」のアイデア（タップで追加）` : '思いつかないときは、タップで追加';
  const el = $('#addI'); if (el) el.innerHTML = ADDY.chips.map(([c, t], i) => `<button type="button" class="ichip" data-act="addChip" data-i="${i}"><img src="${catImg(c)}" alt="">${esc(t)}</button>`).join('');
}
function addOne(t, cat) {
  const y = ADDY.y, dup = findDup(t); if (dup) { toast(`「${plain(dup.title)}」はもう入っています`); return; }
  const g = mkGoal({ title: t, cat: cat || suggestCat(t), regYear: y ?? curY() }); if (y != null) { g.years = [{ y, st: 'in' }]; if (y <= curY()) ensureYear(y); }
  S.goals.push(g); V.flash = g.id; persist(); render(); setTimeout(() => { V.flash = null; }, 50);
  ADDY.list.unshift(t); addSync();
}
/* はじめに、なにから始める？ */
function openStartChoice() {
  const c = curY(), late = new Date().getMonth() >= 9;
  const next = `<button class="opt ${late ? 'rec' : ''}" data-act="stYear" data-y="${c + 1}">${late ? '<span class="badge">いまの時期におすすめ</span>' : ''}<b>${yl(c + 1)}（来年）の100を書く</b><span>来年やりたいことを、今のうちに書いておく</span></button>`;
  const cur = `<button class="opt ${late ? '' : 'rec'}" data-act="stYear" data-y="${c}">${late ? '' : '<span class="badge">おすすめ</span>'}<b>${yl(c)}（今年）の100を書く</b><span>${late ? '今年の残りでやりたいことや、もうできたことを書く' : '今年やりたいことを書く'}</span></button>`;
  $('#box').innerHTML = `<div class="sh-h"><h2>なにから始める？</h2><button class="x" data-act="close" aria-label="閉じる">×</button></div>
  <p class="note" style="margin-top:0">あとから、ほかのこともぜんぶできます</p>
  ${late ? next + cur : cur + next}
  <button class="opt" data-act="stPast"><b>昔のリストを入れる</b><span>紙やメモに書いていた過去の年の100を、まとめて貼り付け</span></button>
  <button class="opt" data-act="stRestore"><b>前にこのアプリを使っていた</b><span>Googleでログインして、または保存したファイルからデータを戻す</span></button>
  <p style="text-align:center;margin:12px 0 0"><button class="lnk" data-act="close">あとで決める（リストを見る）</button></p>`;
  openModal();
}

/* アイデア・質問（100個思いつかないとき） */
const IX = { y: null, cat: '', mode: 'idea', seen: new Set(), list: [], q: 0, added: 0 };
function ideaPool() { const have = new Set(S.goals.map(g => norm(g.title))); const a = []; for (const [c, arr] of Object.entries(IDEAS)) if (!IX.cat || IX.cat === c) arr.forEach(t => { if (!have.has(norm(t))) a.push([c, t]); }); return a; }
function drawIdeas() { let p = ideaPool().filter(x => !IX.seen.has(x[1])); if (p.length < 6) { IX.seen.clear(); p = ideaPool(); } for (let i = p.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } IX.list = p.slice(0, 8); IX.list.forEach(x => IX.seen.add(x[1])); }
function openIdeas(y) { IX.y = y ?? (V.view === 'list' ? V.year : curY()); IX.added = 0; IX.q = Math.floor(Math.random() * Math.max(1, QS.length)); drawIdeas(); renderIdeas(); openModal(); }
function renderIdeas() {
  const n = yGoals(IX.y).length, cats = S.cats.filter(c => IDEAS[c.id]);
  const head = `<div class="sh-h"><h2>アイデアをさがす</h2><button class="x" data-act="close" aria-label="閉じる">×</button></div>
  <p class="note" style="margin-top:0">${yl(IX.y)}のリスト　いま <b class="nf">${n}</b>/100${IX.added ? `　·　ここで${IX.added}個追加` : ''}</p>
  <div class="seg"><button data-act="ixMode" data-m="idea" aria-pressed="${IX.mode === 'idea'}">アイデア集から</button><button data-act="ixMode" data-m="q" aria-pressed="${IX.mode === 'q'}">質問に答える</button></div>`;
  if (IX.mode === 'q') {
    $('#box').innerHTML = head + `<div class="panel" style="padding:22px 18px;margin-top:4px"><p class="legend" style="margin:0 0 8px">しつもん ${IX.q % QS.length + 1}/${QS.length}</p><p style="font-size:19px;font-weight:700;line-height:1.5;margin:0">${esc(QS[IX.q % QS.length])}</p></div>
    <form class="qa" id="ixQ" style="margin-top:14px"><input id="ixQT" placeholder="思いついたことを書く" autocomplete="off" aria-label="こたえ"><button>追加</button></form>
    <p class="legend">いくつ書いてもOK。思いつかなければ次の質問へ</p><button class="btn wide" data-act="ixNext">次の質問</button>`;
    return;
  }
  $('#box').innerHTML = head + `<div class="chips" style="margin-top:2px"><button data-act="ixCat" data-c="" aria-pressed="${!IX.cat}">ぜんぶ</button>${cats.map(c => `<button class="ic" data-act="ixCat" data-c="${esc(c.id)}" aria-pressed="${IX.cat === c.id}"><img src="${catImg(c.id)}" alt="">${esc(c.name)}</button>`).join('')}</div>
  ${IX.list.length ? `<div class="list">${IX.list.map(([c, t]) => `<div class="gc"><span class="gb" style="cursor:default"><span class="gth"><img src="${catImg(c)}" alt=""></span><span class="gtx"><span class="gt">${esc(t)}</span><span class="meta"><span class="tag">${esc(catName(c))}</span></span></span></span><span class="ga"><button class="b2" data-act="ixAdd" data-c="${esc(c)}" data-t="${esc(t)}">追加</button></span></div>`).join('')}</div>` : '<div class="empty">このカテゴリーのアイデアは、ぜんぶ登録ずみです</div>'}
  <p class="legend" style="margin-top:8px">「〇」のところは、追加したあとに自分の数字に直せます</p>
  <button class="btn wide" data-act="ixMore">ほかのアイデア</button>`;
}
function ixAddGoal(title, cat) {
  const g = mkGoal({ title, cat: cat || suggestCat(title), regYear: IX.y }); g.years = [{ y: IX.y, st: 'in' }]; if (IX.y <= curY()) ensureYear(IX.y);
  S.goals.push(g); IX.added++; persist(); render(); return g;
}
/* 匿名でアイデアに協力（設定にフォームがあるときだけ） */
function openContribute() {
  const L = S.goals.filter(g => !g.secret && !g.sample && !/\|\|/.test(g.title)).sort((a, b) => b.c - a.c);
  $('#box').innerHTML = `<div class="sh-h"><h2>みんなのアイデアに協力</h2><button class="x" data-act="close" aria-label="閉じる">×</button></div>
  <p class="note">選んだやりたいことの<b>文章とカテゴリーだけ</b>を、名前などはつけずに運営者に送ります。アイデア集をよくするために使います。<br>ひみつの目標と、隠した部分があるものは出てきません。送ったあとは取り消せないので、人の名前などが入っていないか確かめてね。</p>
  ${L.length ? L.map(g => `<label class="chkl" style="min-height:44px"><input type="checkbox" data-ctb value="${esc(g.id)}" ${M.sentIdeas.includes(g.id) ? 'disabled' : ''}> ${esc(g.title)}${M.sentIdeas.includes(g.id) ? ' <span class="tag">送信ずみ</span>' : ''}</label>`).join('') : '<p class="sub">送れるものがありません</p>'}
  <button class="btn big pri" data-act="ctbSend">選んだものを送る</button>`;
  openModal();
}
async function ctbSend() {
  const ids = [...document.querySelectorAll('[data-ctb]:checked')].map(c => c.value); if (!ids.length) { toast('送るものを選んでね'); return; }
  if (!(await ask(`${ids.length}件を、名前なしで送ります。よろしいですか？`, '送る'))) return;
  let ok = 0;
  for (const id of ids) { const g = G(id); if (!g) continue; const fd = new FormData(); fd.append(IDEA_ENTRY, plain(g.title).slice(0, 100)); if (IDEA_CAT_ENTRY) fd.append(IDEA_CAT_ENTRY, g.cat ? catName(g.cat) : ''); try { await fetch(IDEA_URL, { method: 'POST', mode: 'no-cors', body: fd }); M.sentIdeas.push(id); ok++; } catch (e) { } }
  saveMeta(); closeModal(); toast(ok ? `${ok}件を送りました。ありがとう！` : '送れませんでした。電波を確かめてね');
}

/* カテゴリーの絵を変える */
function openCatPick(cid) {
  const c = S.cats.find(x => x.id === cid); if (!c) return;
  $('#box').innerHTML = `<div class="sh-h"><h2>「${esc(c.name)}」の絵</h2><button class="x" data-act="close" aria-label="閉じる">×</button></div>
  <p class="note" style="margin-top:0">このカテゴリーのカードぜんぶに使われます（1つずつ写真にしたカードは、そのまま）</p>
  <label class="btn big pri">自分の写真にする<input type="file" accept="image/*" id="cp_file" data-c="${esc(c.id)}" hidden></label>
  <h3>用意してある絵から選ぶ</h3><div class="cpick">${PICKS.map(([k, src]) => `<button type="button" data-act="catSet" data-c="${esc(c.id)}" data-k="${k}" aria-pressed="${!c.pid && (c.img === k || (!c.img && k === 'cat_' + (BASE_IDS.includes(c.id) ? c.id : 'other')))}"><img src="${src}" alt=""></button>`).join('')}</div>
  ${c.img || c.pid ? `<button class="btn wide" data-act="catSet" data-c="${esc(c.id)}" data-k="">はじめの絵にもどす</button>` : ''}`;
  openModal();
}
function setCatImg(cid, k, pid) { const c = S.cats.find(x => x.id === cid); if (!c) return; snap(); c.img = k || ''; c.pid = pid || ''; if (!pid) delete CATURL[cid]; touch(c); persist(); loadCatImgs(); render(); openSettings(); toast('カテゴリーの絵を変えました', undo); }

/* カレンダー（.ics） */
function icsFor() {
  const t = $('#e_t').value.trim() || D.title, d = $('#e_dt').value || ($('#c_e') && $('#c_e').value) || ($('#c_d') && $('#c_d').value);
  if (!d) { toast('先に「やる日」か試験日を入れてね'); return; }
  const a = d.replace(/-/g, ''), b = addDays(d, 1).replace(/-/g, ''), st = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const e = s => plain(s).replace(/[\\,;]/g, m => '\\' + m).replace(/\n/g, '\\n');
  const body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//My100//JA', 'BEGIN:VEVENT', `UID:${D.id}-${a}@my100`, `DTSTAMP:${st}`, `DTSTART;VALUE=DATE:${a}`, `DTEND;VALUE=DATE:${b}`, `SUMMARY:${e(t)}`, 'DESCRIPTION:My100 のやりたいこと', 'BEGIN:VALARM', 'TRIGGER:-PT15H', 'ACTION:DISPLAY', `DESCRIPTION:${e(t)}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const u = URL.createObjectURL(new Blob([body], { type: 'text/calendar' })), l = document.createElement('a'); l.href = u; l.download = 'my100-' + a + '.ics'; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
  toast('カレンダーのファイルを作りました。開くと予定に追加できます（前日の夜9時にお知らせ）');
}

/* 今日なにする？ */
function openRand() {
  $('#box').innerHTML = `<div class="sh-h"><h2>今日なにする？</h2><button class="x" data-act="close" aria-label="閉じる">×</button></div><p class="note">今年まだのものから、条件に合うものをランダムで選びます。</p>
  <div class="g2"><label class="f"><span>予算の上限</span><select id="r_b"><option value="">気にしない</option><option value="0">0円</option><option value="3000">3,000円まで</option><option value="10000">1万円まで</option><option value="30000">3万円まで</option></select></label><label class="f"><span>だれと</span><select id="r_w"><option value="">だれでも</option>${S.who.map(w => `<option>${esc(w)}</option>`).join('')}</select></label></div>
  <label class="chkl"><input type="checkbox" id="r_p" checked> 進行中のもの・長期の中間目標を優先</label><label class="chkl"><input type="checkbox" id="r_d"> 「いつか」からも選ぶ</label>
  <button class="btn big pri" data-act="pick">引いてみる</button><div id="r_res"></div>`; openModal();
}
function pick() {
  const b = $('#r_b').value, w = $('#r_w').value, pr = $('#r_p').checked, sd = $('#r_d').checked;
  let p = [...yGoals(curY()).filter(isActive), ...(sd ? someday() : [])].filter(g => g.type !== 'habit' || !habitStat(g).today);
  if (b !== '') p = p.filter(g => (+g.budget || 0) <= +b); if (w) p = p.filter(g => g.who.includes(w));
  if (pr) { const q = p.filter(g => ['doing', 'ongoing'].includes(g.status) || g.type === 'long'); if (q.length) p = q; }
  const r = $('#r_res'); if (!p.length) { r.innerHTML = '<div class="empty">条件に合うものがありませんでした</div>'; return; }
  const g = p[Math.floor(Math.random() * p.length)], step = g.type === 'long' ? g.long.steps.find(s => !s.done) : null;
  r.innerHTML = `<div class="fcard" style="margin-top:16px"><div><img src="${g.cat ? catImg(g.cat) : typeImg(g.type)}" alt=""><div class="t"><small>${p.length}個の中から</small><b>${showT(g)}</b>${step ? `<small>次の一歩：${esc(step.t)}</small>` : ''}</div></div></div><div class="g2" style="margin-top:12px" data-id="${esc(g.id)}"><button class="btn pri" data-act="doIt">これやる！</button><button class="btn" data-act="pick">もう一回</button></div>`;
}

/* ========== シェア画像 ========== */
let shareURL = null, shareFile = null, SHK = null;
const SN = () => { const e = $('#sh_name'); return e && e.checked && S.name ? S.name : ''; }, SNo = () => SN() ? SN() + 'の' : '';
const shOpt = id => { const e = $('#' + id); return e ? e.checked : false; };
const TPLS = [['grid-m', '途中経過', 'いまどこまでできたか（今日の日付つき）'], ['grid-r', '結果発表', '100マスで、できたものがわかる'], ['grid-p', '宣言', '「この100をやる」'], ['hl', 'ハイライト', '数字と最近の発見（横長）'], ['habit', '続けていること', '習慣だけ。やった日のカレンダーつき']];
function openShare(kind, id) {
  const hasH = yGoals(V.year).some(g => g.type === 'habit' && !g.secret);
  const def = V.year > curY() ? 'grid-p' : V.year === curY() ? 'grid-m' : 'grid-r';
  $('#box').innerHTML = `<div class="sh-h"><h2>シェアする</h2><button class="x" data-act="close" aria-label="閉じる">×</button></div><p class="note">ひみつの目標と、隠した部分（●●●）は出ません。</p>
  ${kind === 'year' ? `<div class="tpls">${TPLS.filter(t => t[0] !== 'habit' || hasH).map(([k, l, d]) => `<label class="tpl"><input type="radio" name="tpl" value="${k}" ${k === def ? 'checked' : ''}><b>${l}</b><small>${d}</small></label>`).join('')}</div>` : ''}
  <label class="chkl"><input type="checkbox" id="sh_name" ${S.name ? 'checked' : 'disabled'}> 名前をのせる${S.name ? `（${esc(S.name)}）` : '（設定でニックネームを入れると使えます）'}</label>
  ${kind === 'item' ? `<label class="chkl"><input type="checkbox" id="sh_memo" checked> ひとことをのせる</label><label class="chkl"><input type="checkbox" id="sh_photo" checked> 写真をのせる</label>` : ''}
  <label class="chkl"><input type="checkbox" id="sh_url" ${APP_URL ? 'checked' : 'disabled'}> アプリのURLをのせる</label>
  <label class="f"><span>ハッシュタグ（おすすめ：${esc(DEF_TAGS)}）</span><input id="sh_tags" value="${esc(S.tags ?? DEF_TAGS)}" placeholder="${esc(DEF_TAGS)}"></label>
  <div class="g2" style="margin-top:10px"><button class="btn pri" data-act="mkImg" data-k="${kind}" data-id="${esc(id || '')}">画像を作る</button><button class="btn" data-act="mkTxt" data-k="${kind}" data-id="${esc(id || '')}">リストをテキストでコピー</button></div><div id="sh_out"></div>`;
  openModal();
}
const tags = () => { const e = $('#sh_tags'); const v = e ? e.value.trim() : (S.tags ?? DEF_TAGS); if (e && v !== (S.tags ?? DEF_TAGS)) { S.tags = v; persist(); } return v; };
const urlOn = () => APP_URL && shOpt('sh_url');
function postText(kind, id) {
  let t;
  if (kind === 'item') { const g = G(id), w = winOf(g); t = `「${mask(g.title)}」${w && w.date ? fmtD(w.date) + 'に' : ''}できた！`; }
  else if (kind === 'habit1') { const g = G(id), h = habitStat(g); t = `「${mask(g.title)}」合計${h.total}日、続いてます（${runTxt(g, h)}）`; }
  else { const y = V.year, st = yStat(y), tpl = (document.querySelector('input[name=tpl]:checked') || {}).value;
    t = tpl === 'grid-p' ? `${SN() ? SN() + 'は' : ''}${yl(y)}、この${st.n}個をやる。` : tpl === 'grid-m' ? `${SNo()}${yl(y)}のMy100、いま${st.done}個できた（${st.n}個中・${+today().slice(5, 7)}月${+today().slice(8, 10)}日時点）` : tpl === 'habit' ? `${SNo()}${yl(y)}、続けていること` : `${SNo()}${yl(y)}のMy100、${st.n}個中${st.done}個できた！`; }
  return [t, tags(), urlOn() ? APP_URL : ''].filter(Boolean).join('\n');
}
function shareText(kind, id) {
  if (kind !== 'year') return postText(kind, id);
  const y = V.year, L = yGoals(y).filter(g => !g.secret).sort((a, b) => a.c - b.c), st = yStat(y);
  return `${SNo()}${yl(y)}のMy100（${st.done}/${st.n} できた）\n\n` + L.map(g => `${g.status === 'done' ? '✓' : '・'} ${mask(g.title)}`).join('\n') + `\n\n${tags()}${urlOn() ? '\n' + APP_URL : ''}`;
}
function wrapT(ctx, s, w) { const out = []; let cur = ''; for (const ch of s) { if (ch === '\n') { out.push(cur); cur = ''; continue; } if (ctx.measureText(cur + ch).width > w && cur) { out.push(cur); cur = ch; } else cur += ch; } if (cur) out.push(cur); return out; }
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function fit(ctx, t, w) { if (ctx.measureText(t).width <= w) return t; while (t.length > 1 && ctx.measureText(t + '…').width > w) t = t.slice(0, -1); return t + '…'; }
const loadImg = src => new Promise(r => { const im = new Image(); im.onload = () => r(im); im.onerror = () => r(null); im.src = src; });
function cover(ctx, im, x, y, w, h, r) { ctx.save(); rr(ctx, x, y, w, h, r); ctx.clip(); const k = Math.max(w / im.width, h / im.height); ctx.drawImage(im, x + (w - im.width * k) / 2, y + (h - im.height * k) / 2, im.width * k, im.height * k); ctx.restore(); }
function badge(ctx, F, main, kind, x, y, center) {
  ctx.font = `700 28px ${F}`; const w1 = ctx.measureText(main).width + 44; ctx.font = `700 28px ${F}`; const w2 = ctx.measureText(kind).width + 44, h = 56;
  if (center) x = x - (w1 + w2) / 2;
  ctx.save(); ctx.shadowColor = 'rgba(90,80,170,.18)'; ctx.shadowBlur = 24; ctx.fillStyle = '#fff'; rr(ctx, x, y, w1 + w2, h, h / 2); ctx.fill(); ctx.restore();
  ctx.fillStyle = '#2b2a33'; rr(ctx, x, y, w1, h, h / 2); ctx.fill();
  const ta = ctx.textAlign; ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.font = `700 28px ${F}`; ctx.fillText(main, x + 22, y + 38); ctx.fillStyle = '#5d51c9'; ctx.fillText(kind, x + w1 + 22, y + 38); ctx.textAlign = ta;
}
function heat(ctx, g, x, y, w, y0, y1, cell) {
  const set = new Set(hDays(g)); let d = weekStart(y0), col = 0; const cs = cell || Math.min(18, (w - 10) / 53 - 3), gap = cs * .22;
  while (d <= y1) { for (let r = 0; r < 7; r++) { const dd = addDays(d, r); if (dd < y0 || dd > y1) continue; const on = set.has(dd);
      ctx.fillStyle = on ? (dd.slice(5, 7) % 2 ? '#8f86ea' : '#7fa7f5') : dd > today() ? '#f3f2f7' : '#e8e6f1'; rr(ctx, x + col * (cs + gap), y + r * (cs + gap), cs, cs, cs * .28); ctx.fill(); }
    d = addDays(d, 7); col++; }
  return 7 * (cs + gap);
}
async function makeImage(kind, id) {
  try { await document.fonts.load('700 40px "Zen Kaku Gothic New"'); await document.fonts.load('300 40px Jost'); await document.fonts.load('200 32px Montserrat'); await document.fonts.load('600 32px Montserrat'); } catch (e) { }
  const tpl = kind === 'year' ? ((document.querySelector('input[name=tpl]:checked') || {}).value || 'grid-r') : kind;
  const W = tpl === 'hl' ? 1600 : 1200, H = tpl === 'hl' ? 900 : 1500, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const ctx = cv.getContext('2d');
  const F = '"Zen Kaku Gothic New",sans-serif', J = 'Jost,"Zen Kaku Gothic New",sans-serif';
  const bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#f1edff'); bg.addColorStop(.5, '#f8f8fa'); bg.addColorStop(1, '#e9f1ff'); ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  const found = await loadImg('img/found.jpg');
  const sY = ys0(), Y = kind === 'habit1' ? curY() : V.year, y0 = `${Y}-${String(sY).padStart(2, '0')}-01`, y1 = sY === 1 ? `${Y}-12-31` : addDays(`${Y + 1}-${String(sY).padStart(2, '0')}-01`, -1);
  if (tpl === 'habit' || tpl === 'habit1') {
    const HG = tpl === 'habit1' ? [G(id)] : yGoals(Y).filter(g => g.type === 'habit' && !g.secret).slice(0, 6);
    if (found) { ctx.globalAlpha = .8; cover(ctx, found, -300, 0, W + 600, 380, 0); ctx.globalAlpha = 1; const f = ctx.createLinearGradient(0, 240, 0, 380); f.addColorStop(0, 'rgba(248,248,250,0)'); f.addColorStop(1, '#f8f8fa'); ctx.fillStyle = f; ctx.fillRect(0, 240, W, 140); }
    const tot = HG.reduce((a, g) => a + hDays(g).filter(d => d >= y0 && d <= y1).length, 0);
    badge(ctx, F, `${SNo()}${yl(Y)}のやりたいこと100`, tpl === 'habit1' ? '習慣の記録' : '続けていること', 56, 48);
    if (tpl === 'habit1') { ctx.fillStyle = '#2b2a33'; ctx.font = `700 76px ${F}`; ctx.fillText('続けている。', 60, 210); }
    else { ctx.fillStyle = '#2b2a33'; ctx.font = `300 200px ${J}`; ctx.fillText(String(tot), 52, 300); const nw = ctx.measureText(String(tot)).width; ctx.font = `500 40px ${F}`; ctx.fillStyle = '#6c6b78'; ctx.fillText(`日 続けた`, 74 + nw, 300); ctx.font = `500 30px ${F}`; ctx.fillText(`${HG.length}つの習慣の合計（${yl(Y)}）`, 64, 352); }
    const top = tpl === 'habit1' ? 330 : 390, hw = W - 152, n = Math.max(1, HG.length), csW = hw / 53 / 1.22, csH = ((H - top - 90) / n - 18 - 150) / (7 * 1.22), cs = Math.max(6, Math.min(csW, csH)), bh = tpl === 'habit1' ? 900 : 150 + 7 * cs * 1.22;
    for (let k = 0; k < HG.length; k++) { const g = HG[k], h = habitStat(g), by = top + k * (bh + 18);
      ctx.fillStyle = '#fff'; rr(ctx, 48, by, W - 96, bh, 32); ctx.fill();
      const im = await loadImg(g.cat ? catImg(g.cat) : typeImg(g.type)); let ix = 76; if (coverOf(g)) { const u = await phGet(coverOf(g)); const pi = u && await loadImg(u); if (pi) { cover(ctx, pi, 72, by + 24, 72, 72, 18); } else if (im) cover(ctx, im, 72, by + 24, 72, 72, 18); } else if (im) cover(ctx, im, 72, by + 24, 72, 72, 18);
      ctx.fillStyle = '#2b2a33'; ctx.font = `700 ${tpl === 'habit1' ? 44 : 34}px ${F}`; ctx.fillText(fit(ctx, mask(g.title), W - 300), 166, by + 62);
      ctx.fillStyle = '#6c6b78'; ctx.font = `500 26px ${F}`; ctx.fillText(`${freqTxt(g)}　合計 ${h.total}日　${runTxt(g, h)}`, 166, by + 98);
      if (tpl === 'habit1') {
        ctx.font = `300 220px ${J}`; ctx.fillStyle = '#2b2a33'; ctx.fillText(String(h.total), 72, by + 380); const nw = ctx.measureText(String(h.total)).width; ctx.font = `500 40px ${F}`; ctx.fillStyle = '#6c6b78'; ctx.fillText('日 やった', 90 + nw, by + 380);
        ctx.font = `500 30px ${F}`; ctx.fillText(`${yl(Y)}にやった日`, 76, by + 450);
        heat(ctx, g, 76, by + 520, hw, y0, y1, csW);
        const k4 = [['いまの連続', h.streak + '日'], ['最長の連続', h.best + '日'], ['今月', h.mo + '日'], ['週の目標', h.wstreak + '週連続']]; k4.forEach(([l, v], i) => { const kx = 76 + i * (hw / 4); ctx.fillStyle = '#8b8a96'; ctx.font = `500 24px ${F}`; ctx.fillText(l, kx, by + 760); ctx.fillStyle = '#2b2a33'; ctx.font = `400 48px ${J}`; ctx.fillText(v, kx, by + 820); });
        ctx.font = `400 22px ${J}`; ctx.fillStyle = '#9a99a8'; for (let m = 0; m < 12; m++) { const dt = new Date(y0 + 'T00:00:00'); dt.setMonth(dt.getMonth() + m); const col = Math.round((new Date(weekStart(ds(dt)) + 'T00:00:00') - new Date(weekStart(y0) + 'T00:00:00')) / 6048e5); ctx.fillText(String(dt.getMonth() + 1), 76 + col * csW * 1.22, by + 505); }
      } else heat(ctx, g, 76, by + 124, hw, y0, y1, cs);
    }
  } else if (tpl === 'item') {
    const g = G(id), w = winOf(g), ph = shOpt('sh_photo') && coverOf(g);
    if (found) { ctx.globalAlpha = .9; cover(ctx, found, -200, 0, W + 400, 760, 0); ctx.globalAlpha = 1; const f = ctx.createLinearGradient(0, 560, 0, 780); f.addColorStop(0, 'rgba(248,248,250,0)'); f.addColorStop(1, '#f8f8fa'); ctx.fillStyle = f; ctx.fillRect(0, 560, W, 240); }
    badge(ctx, F, `${SNo()}${yl(w ? w.year : curY())}のやりたいこと100`, 'できた！', W / 2, 44, true); ctx.fillStyle = '#6c6b78'; ctx.font = `600 26px ${J}`; ctx.textAlign = 'center'; ctx.fillText('D I S C O V E R E D', W / 2, 150); ctx.fillStyle = '#2b2a33'; ctx.font = `700 54px ${F}`; ctx.fillText('新しい自分に、出会った。', W / 2, 222); ctx.textAlign = 'left';
    const cx = 230, cy = 290, cw = 740, chh = 980; ctx.save(); ctx.shadowColor = 'rgba(90,80,170,.25)'; ctx.shadowBlur = 60; ctx.fillStyle = '#fff'; rr(ctx, cx, cy, cw, chh, 48); ctx.fill(); ctx.restore();
    let im = null; if (ph) { const u = await phGet(ph); if (u) im = await loadImg(u); } if (!im) im = await loadImg(g.cat ? catImg(g.cat) : typeImg(g.type));
    if (im) cover(ctx, im, cx + 24, cy + 24, cw - 48, 560, 32);
    ctx.fillStyle = '#8b8a96'; ctx.font = `400 30px ${F}`; ctx.fillText(`${catName(g.cat)}　·　${w && w.date ? fmtD(w.date) : yl(w ? w.year : curY())}`, cx + 50, cy + 650);
    ctx.fillStyle = '#2b2a33'; ctx.font = `700 52px ${F}`; let yy = cy + 730; wrapT(ctx, mask(g.title), cw - 100).slice(0, 2).forEach(l => { ctx.fillText(l, cx + 50, yy); yy += 66; });
    const m = shOpt('sh_memo') && memsOf(g).map(x => x.text).filter(Boolean)[0]; if (m) { ctx.fillStyle = '#6c6b78'; ctx.font = `400 32px ${F}`; wrapT(ctx, mask(m), cw - 100).slice(0, 3).forEach(l => { ctx.fillText(l, cx + 50, yy + 10); yy += 46; }); }
  } else {
    const y = V.year, L = yGoals(y).sort((a, b) => a.c - b.c), s = yStat(y), plan = tpl === 'grid-p';
    if (tpl === 'hl') {
      if (found) { cover(ctx, found, 0, 0, 860, H, 0); const f = ctx.createLinearGradient(560, 0, 860, 0); f.addColorStop(0, 'rgba(248,248,250,0)'); f.addColorStop(1, '#f8f8fa'); ctx.fillStyle = f; ctx.fillRect(560, 0, 300, H); }
      badge(ctx, F, `${SNo()}${yl(y)}のやりたいこと100`, 'ハイライト', 64, 60); ctx.fillStyle = '#2b2a33'; ctx.font = `300 240px ${J}`; ctx.fillText(String(s.done), 60, 380); const nw = ctx.measureText(String(s.done)).width; ctx.font = `300 64px ${J}`; ctx.fillStyle = '#6c6b78'; ctx.fillText(`/ ${s.n}`, 84 + nw, 380); ctx.font = `500 34px ${F}`; ctx.fillText(`できた　達成率 ${s.rate}%`, 70, 450);
      const rec = S.wins.filter(w => w.year === y && G(w.gid) && !G(w.gid).secret).sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 3).map(w => G(w.gid));
      ctx.fillStyle = '#6c6b78'; ctx.font = `500 28px ${F}`; ctx.fillText('最近の発見', 900, 110);
      for (let k = 0; k < rec.length; k++) { const g = rec[k], by = 150 + k * 240; ctx.fillStyle = '#fff'; rr(ctx, 900, by, 640, 210, 32); ctx.fill(); const im = await loadImg(g.cat ? catImg(g.cat) : typeImg(g.type)); if (im) cover(ctx, im, 916, by + 16, 178, 178, 22); ctx.fillStyle = '#8b8a96'; ctx.font = `400 24px ${F}`; ctx.fillText(catName(g.cat), 1120, by + 60); ctx.fillStyle = '#2b2a33'; ctx.font = `700 34px ${F}`; let ty = by + 110; wrapT(ctx, mask(g.title), 400).slice(0, 2).forEach(l => { ctx.fillText(l, 1120, ty); ty += 44; }); }
    } else {
      if (found) { ctx.globalAlpha = .85; cover(ctx, found, -300, 0, W + 600, 420, 0); ctx.globalAlpha = 1; const f = ctx.createLinearGradient(0, 260, 0, 420); f.addColorStop(0, 'rgba(248,248,250,0)'); f.addColorStop(1, '#f8f8fa'); ctx.fillStyle = f; ctx.fillRect(0, 260, W, 160); }
      badge(ctx, F, `${SNo()}${yl(y)}のやりたいこと100`, plan ? '宣言' : tpl === 'grid-m' ? '途中経過' : '結果発表', 56, 40); ctx.fillStyle = '#2b2a33';
      if (plan) { ctx.font = `700 84px ${F}`; ctx.fillText(`${yl(y)}は、`, 60, 200); ctx.fillText('この100をやる。', 60, 300); ctx.font = `500 32px ${F}`; ctx.fillStyle = '#6c6b78'; ctx.fillText(`いま ${s.n}個 登録　·　まだ知らない自分に、出会いにいく。`, 64, 362); }
      else { ctx.font = `300 190px ${J}`; ctx.fillText(String(s.done), 56, 300); const nw = ctx.measureText(String(s.done)).width; ctx.font = `300 60px ${J}`; ctx.fillStyle = '#6c6b78'; ctx.fillText(`/ ${s.n}`, 76 + nw, 300); ctx.font = `500 32px ${F}`; ctx.fillText(tpl === 'grid-m' ? `いまここまで　達成率 ${s.rate}%（${+today().slice(5, 7)}月${+today().slice(8, 10)}日時点）` : `できた！　達成率 ${s.rate}%`, 64, 360); }
      const N = Math.min(100, Math.max(100, L.length)), cols = 4, rows = 25, gx = 48, gy = 430, cw = (W - gx * 2) / cols, ch = (H - gy - 74) / rows;
      for (let k = 0; k < N; k++) { const g = L[k], cx = gx + Math.floor(k / rows) * cw, cy = gy + (k % rows) * ch, dn = g && g.status === 'done' && !plan, q = g && EXCL.includes(g.status);
        if (dn) { const gr = ctx.createLinearGradient(cx, 0, cx + cw, 0); gr.addColorStop(0, '#efeaff'); gr.addColorStop(1, '#e6efff'); ctx.fillStyle = gr; rr(ctx, cx + 3, cy + 3, cw - 6, ch - 6, ch / 2 - 3); ctx.fill(); }
        ctx.font = `400 17px ${J}`; ctx.fillStyle = g ? '#9a99a8' : '#d3d2dc'; ctx.textAlign = 'right'; ctx.fillText(String(k + 1), cx + 34, cy + ch / 2 + 6); ctx.textAlign = 'left';
        if (!g) { ctx.fillStyle = '#e4e3ec'; ctx.fillRect(cx + 46, cy + ch / 2, cw - 70, 1.5); continue; }
        if (dn) { ctx.fillStyle = '#5d51c9'; ctx.beginPath(); ctx.arc(cx + 52, cy + ch / 2, 9, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx + 47.5, cy + ch / 2); ctx.lineTo(cx + 51, cy + ch / 2 + 3.5); ctx.lineTo(cx + 57, cy + ch / 2 - 3.5); ctx.stroke(); }
        else { ctx.fillStyle = plan ? catCol(g.cat)[1] : '#d6d4e3'; ctx.beginPath(); ctx.arc(cx + 52, cy + ch / 2, 5.5, 0, 7); ctx.fill(); }
        ctx.font = `${dn || plan ? 700 : 500} 18px ${F}`; ctx.fillStyle = q ? '#b9b8c4' : plan || dn ? '#2b2a33' : '#a3a2b0'; ctx.fillText(fit(ctx, g.secret ? 'ひみつ' : mask(g.title), cw - 80), cx + 68, cy + ch / 2 + 6.5); }
      if (L.length > 100) { ctx.fillStyle = '#8b8a96'; ctx.font = `500 24px ${F}`; ctx.textAlign = 'right'; ctx.fillText(`ほか${L.length - 100}個`, W - 48, H - 28); ctx.textAlign = 'left'; }
    }
  }
  ctx.fillStyle = '#8b8a96'; ctx.font = `500 26px ${F}`; ctx.fillText(SN() ? SN() : '', 60, H - 30);
  ctx.textAlign = 'left'; const MF = 'Montserrat,Jost,sans-serif'; ctx.font = `600 32px ${MF}`; const w100 = ctx.measureText('100').width; ctx.font = `200 32px ${MF}`; const wmy = ctx.measureText('my').width; const bw = wmy + w100 + 2, bx = W - 60 - bw;
  ctx.fillStyle = '#2b2a33'; ctx.fillText('my', bx, H - 30); const lg = ctx.createLinearGradient(bx + wmy, 0, W - 60, 0); lg.addColorStop(0, '#a99bf0'); lg.addColorStop(1, '#7fa7f5'); ctx.fillStyle = lg; ctx.font = `600 32px ${MF}`; ctx.fillText('100', bx + wmy + 2, H - 30); ctx.textAlign = 'right'; ctx.font = `400 22px ${F}`; ctx.fillStyle = '#8b8a96'; ctx.fillText(urlOn() ? APP_URL.replace(/^https?:\/\//, '').replace(/\/$/, '') : 'まだ知らない自分に、出会おう。', W - 76 - bw, H - 32); ctx.textAlign = 'left';
  const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
  shareFile = new File([blob], 'my100.png', { type: 'image/png' }); if (shareURL) URL.revokeObjectURL(shareURL); shareURL = URL.createObjectURL(blob);
  const can = !!(navigator.canShare && navigator.canShare({ files: [shareFile] }));
  SHK = [kind, id];
  $('#sh_out').innerHTML = `<img class="shimg" src="${shareURL}" alt="シェア用の画像">
  <label class="f"><span>いっしょに投稿する文（直してOK）</span><textarea id="sh_post" rows="3">${esc(postText(kind, id))}</textarea></label>
  <div class="g2" style="margin-top:10px">${can ? '<button class="btn pri" data-act="shareGo">画像と文でシェア</button>' : ''}<a class="btn" href="${shareURL}" download="my100.png">画像を保存</a><button class="btn" data-act="toX">Xの投稿画面をひらく</button><button class="btn" data-act="copyPost">文をコピー</button></div>
  <p class="legend" style="margin-top:6px">Xの投稿画面には画像を自動でつけられないので、先に「画像を保存」してから選んでね。スマホは「画像と文でシェア」からXを選ぶのがかんたん。</p>`;
}

/* ========== Googleドライブ ========== */
let tok = null, tokExp = 0, tokenClient = null, syncState = 'off', syncing = false, again = false;
const hasTok = () => !!tok && Date.now() < tokExp;
function loadGIS() { if (!GOOGLE_CLIENT_ID) return; const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = () => { try { tokenClient = google.accounts.oauth2.initTokenClient({ client_id: GOOGLE_CLIENT_ID, scope: 'https://www.googleapis.com/auth/drive.file', callback: onToken, error_callback: () => setSync(M.linked ? 'need' : 'off') }); } catch (e) { } }; document.head.appendChild(s); }
function connect() { if (/Line\/|FBAN|FBAV|Instagram|MicroMessenger|Twitter|Discord/i.test(navigator.userAgent)) { ask('アプリの中で開いたページでは、Googleのログインがうまく動きません。メニューから「Safariで開く」（Androidは「Chromeで開く」）を選んでから、もう一度押してください。', 'わかった'); return; } if (!GOOGLE_CLIENT_ID) { toast('Googleの設定（config.js）がまだ入っていません'); return; } if (REDIRECT_LOGIN) { connectRedirect(); return; } if (!tokenClient) { toast('Googleの準備中です。少し待ってもう一度押してね'); return; } tokenClient.requestAccessToken({ prompt: M.linked ? '' : 'consent' }); }
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const REDIRECT_LOGIN = !!CFG.loginRedirect && !!APP_URL && IOS;
function connectRedirect() {
  const st = uid(); try { localStorage.setItem('my100_oauth', st); } catch (e) { }
  const q = { client_id: GOOGLE_CLIENT_ID, redirect_uri: APP_URL, response_type: 'token', scope: 'https://www.googleapis.com/auth/drive.file', include_granted_scopes: 'true', state: st };
  if (!M.linked) q.prompt = 'consent';
  location.href = 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams(q).toString();
}
function takeRedirectToken() {
  if (!/access_token=|error=/.test(location.hash)) return null;
  const h = new URLSearchParams(location.hash.slice(1)); let st = null; try { st = localStorage.getItem('my100_oauth'); localStorage.removeItem('my100_oauth'); } catch (e) { }
  try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { }
  if (h.get('error')) { toast('Googleのログインをやめました'); return null; }
  if (!st || h.get('state') !== st) return null;
  return { access_token: h.get('access_token'), expires_in: h.get('expires_in') };
}
function onToken(r) { if (!r || r.error) { setSync(M.linked ? 'need' : 'off'); return; } tok = r.access_token; tokExp = Date.now() + ((+r.expires_in || 3600) - 60) * 1000; M.linked = true; saveMeta(); sync(true); }
async function api(path, opt = {}) { if (!hasTok()) throw new Error('auth'); const r = await fetch((path.startsWith('http') ? '' : 'https://www.googleapis.com/drive/v3/') + path, { ...opt, headers: { Authorization: 'Bearer ' + tok, ...(opt.headers || {}) } }); if (r.status === 401) { tok = null; throw new Error('auth'); } if (r.status === 404) throw new Error('404'); if (!r.ok) throw new Error('http' + r.status); return r; }
const qs = s => "'" + s.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";
async function findFile(name, parent, folder) { const q = `name=${qs(name)} and trashed=false` + (folder ? ` and mimeType='application/vnd.google-apps.folder'` : '') + (parent ? ` and ${qs(parent)} in parents` : ''); const j = await (await api('files?q=' + encodeURIComponent(q) + '&fields=files(id)&spaces=drive')).json(); return j.files && j.files[0] ? j.files[0].id : null; }
async function folder(name, parent) { return await findFile(name, parent, true) || (await (await api('files?fields=id', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, mimeType: 'application/vnd.google-apps.folder', ...(parent ? { parents: [parent] } : {}) }) })).json()).id; }
async function upload(meta, blob, id) { const b = 'my100' + uid(); const body = new Blob([`--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${b}\r\nContent-Type: ${blob.type}\r\n\r\n`, blob, `\r\n--${b}--`]); return (await (await api('https://www.googleapis.com/upload/drive/v3/files' + (id ? '/' + id : '') + '?uploadType=multipart&fields=id', { method: id ? 'PATCH' : 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + b }, body })).json()).id; }
function d2b(u) { const [h, d] = u.split(','); const bin = atob(d); const a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return new Blob([a], { type: (h.match(/:(.*?);/) || [])[1] || 'image/jpeg' }); }
function b2d(blob) { return new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.onerror = () => r(null); f.readAsDataURL(blob); }); }
function mergeArr(x = [], y = [], del) { const m = {}; for (const i of [...y, ...x]) { const c = m[i.id]; if (!c || (i.u || 0) >= (c.u || 0)) m[i.id] = i; } return Object.values(m).filter(i => !(del[i.id] >= (i.u || 0))); }
const maxMap = (x = {}, y = {}) => { const o = { ...x }; for (const [k, v] of Object.entries(y)) o[k] = Math.max(v, o[k] || 0); return o; };
function merge(a, b) {
  b = migrate(b); if (!b) return a;
  const del = { ...(b.deleted || {}) }; for (const [k, v] of Object.entries(a.deleted || {})) del[k] = Math.max(v, del[k] || 0);
  return { ...a, goals: mergeArr(a.goals, b.goals, del).map(fixGoal), logs: mergeArr(a.logs, b.logs, del), wins: mergeArr(a.wins, b.wins, del), mems: mergeArr(a.mems, b.mems, del), cats: mergeArr(a.cats, b.cats, del), deleted: del, yon: maxMap(a.yon, b.yon), yoff: maxMap(a.yoff, b.yoff), years: [...new Set([...(a.years || []), ...(b.years || [])])].filter(y => (maxMap(a.yon, b.yon)[y] || 1) > (maxMap(a.yoff, b.yoff)[y] || 0)), who: [...new Set([...(a.who || []), ...(b.who || [])])], photoMap: { ...(b.photoMap || {}), ...(a.photoMap || {}) }, name: a.name || b.name || '' };
}
async function sync(first, retry) {
  if (!hasTok()) { setSync(M.linked ? 'need' : 'off'); return; }
  if (syncing) { again = true; return; } syncing = true; setSync('busy');
  try {
    if (S.sample) { const ids = new Set(S.goals.filter(g => g.sample).map(g => g.id)); S.goals = S.goals.filter(g => !ids.has(g.id)); for (const k of ['logs', 'wins', 'mems']) S[k] = S[k].filter(x => !ids.has(x.gid)); S.sample = false; }
    if (!M.folderId) M.folderId = await folder(FOLDER);
    if (!M.photoFolderId) M.photoFolderId = await folder('写真', M.folderId);
    saveMeta();
    for (const id of M.trash.splice(0)) { try { await api('files/' + id, { method: 'DELETE' }); } catch (e) { } }
    for (const m of [...S.mems, ...S.goals.filter(g => g.cover).map(g => ({ gid: g.id, d: '', photos: [g.cover] })), ...S.cats.filter(c => c.pid).map(c => ({ gid: '', d: 'cat', photos: [c.pid] }))]) for (const p of m.photos || []) { if (S.photoMap[p]) continue; const u = await phLocal(p); if (!u) continue; const g = G(m.gid) || {}; S.photoMap[p] = await upload({ name: `${m.d || today()}_${plain(g.title || '写真').replace(/[\\/:*?"<>|]/g, '').slice(0, 40)}_${p.slice(-5)}.jpg`, parents: [M.photoFolderId] }, d2b(u)); }
    if (!M.legacyId) M.legacyId = await findFile(LEGACY_FILE, M.folderId);
    if (M.legacyId) { try { const old = await (await api('files/' + M.legacyId + '?alt=media')).json(); if (old && old.items) S = merge(S, old); } catch (e) { if (e.message === '404') M.legacyId = null; } }
    if (!M.dataId) M.dataId = await findFile(DATA_FILE, M.folderId);
    if (M.dataId) { const remote = await (await api('files/' + M.dataId + '?alt=media')).json(); if (remote) S = merge(S, remote); }
    M.dataId = await upload(M.dataId ? {} : { name: DATA_FILE, parents: [M.folderId], description: 'My100 のデータ（v4）' }, new Blob([JSON.stringify(S)], { type: 'application/json' }), M.dataId);
    M.lastSync = Date.now(); saveMeta(); if (db) kvSet('data4', clone(S));
    if (first) { const wasFresh = fresh; fresh = false; if (!S.years.length) ensureYear(curY()); if (wasFresh) { V.view = S.goals.length ? 'home' : 'list'; M.lastYear = curY(); if (!S.goals.length) setTimeout(openStartChoice, 300); } toast(S.goals.length ? 'Googleドライブとつながりました' : 'つながりました。最初のやりたいことを書いてみよう'); }
    setSync('ok'); render(); loadCatImgs();
  } catch (e) {
    if (e.message === '404' && !retry) { M.folderId = M.photoFolderId = M.dataId = M.legacyId = null; saveMeta(); syncing = false; return sync(first, true); }
    setSync(e.message === 'auth' ? 'need' : 'err');
  }
  syncing = false; if (again) { again = false; sync(); }
}
function setSync(s) { syncState = s; renderSync(); }
function renderSync() { const el = $('#sync'); if (!GOOGLE_CLIENT_ID || fresh || !['need', 'err'].includes(syncState)) { el.classList.add('hide'); return; } el.classList.remove('hide'); el.className = 'sync ' + syncState; el.querySelector('span').textContent = { off: 'この端末だけに保存中 · ドライブとつなぐ', need: 'Googleへの保存が止まっています · タップして再開', busy: 'ドライブに保存中…', ok: 'ドライブに保存済み', err: 'Googleに保存できませんでした · タップしてもう一度' }[syncState]; }

/* ========== 設定 ========== */
function openSettings() {
  const last = M.lastSync ? new Date(M.lastSync).toLocaleString('ja-JP', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
  $('#box').innerHTML = `<div class="sh-h"><h2>設定</h2><button class="x" data-act="close" aria-label="閉じる">×</button></div>
  <h3 style="margin-top:4px">表示</h3><div class="seg" style="margin-bottom:4px"><button data-act="ui" data-m="simple" aria-pressed="${SIMPLE()}">シンプル</button><button data-act="ui" data-m="full" aria-pressed="${!SIMPLE()}">ぜんぶの機能</button></div><p class="legend">シンプル：書く・できた・ふりかえるだけ。ぜんぶの機能：ホーム、習慣・資格などのタイプ、予定・お金、まとめて貼り付けなど</p>
  <button class="btn wide soft" style="margin:8px 0 4px" data-act="helpFromSet">使い方・できること</button>
  <h3 style="margin-top:6px">ニックネーム</h3><div class="g3"><input id="s_name" class="in" maxlength="20" value="${esc(S.name)}" placeholder="例：つきの"><button class="btn sm" data-act="saveName">保存</button></div>
  <h3>年の区切り</h3><div class="seg" style="margin-bottom:4px"><button data-act="ys" data-m="1" aria-pressed="${ys0() === 1}">1月はじまり（2027年）</button><button data-act="ys" data-m="4" aria-pressed="${ys0() === 4}">4月はじまり（2027年度）</button></div><p class="legend">変えても、登録ずみの目標の年はずれません。</p>
  <h3>保存場所</h3>${GOOGLE_CLIENT_ID ? (M.linked ? `<p class="note">Googleドライブの「${FOLDER}」フォルダに保存しています。${last ? '<br>最後の保存：' + last : ''}</p><div class="g2"><button class="btn" data-act="syncNow">今すぐ同期</button><button class="btn" data-act="unlink">つなぎを解除</button></div>` : `<p class="note">いまはこの端末の中だけに保存しています。Googleでログインすると、あなたのGoogleドライブに自動で保存され、機種変更しても戻せます。</p><button class="btn big pri" data-act="connect">Googleでログインして保存</button>`) : `<p class="note">この端末のブラウザに保存しています。機種変更の前にはバックアップを。</p>`}
  <h3>カテゴリー</h3><p class="legend" style="margin-top:0">絵をタップすると、好きな絵や自分の写真に変えられます</p><div id="catEdit">${S.cats.map(c => `<div class="catrow"><button type="button" class="cimg" data-act="catPick" data-c="${esc(c.id)}" aria-label="${esc(c.name)}の絵を変える"><img src="${catImg(c.id)}" alt=""></button><input class="in" data-catname="${esc(c.id)}" value="${esc(c.name)}" aria-label="カテゴリー名">${c.base ? '' : `<button class="x sm" data-act="rmCat" data-c="${esc(c.id)}" aria-label="消す">×</button>`}</div>`).join('')}</div><div class="g3"><input id="nc" class="in" placeholder="新しいカテゴリー"><button class="btn sm" data-act="addCat">追加</button></div><button class="btn sm" style="margin-top:6px" data-act="saveCats">名前の変更を保存</button>
  <h3>ひみつ</h3><label class="chkl"><input type="checkbox" id="rev" ${V.reveal ? 'checked' : ''}> ひみつの目標と隠した部分を表示する（開き直すと元に戻ります）</label>
  <h3>登録</h3><div class="g2"><button class="btn" data-act="paste">まとめて貼り付け</button><button class="btn" data-act="newYearAsk">年のリストを作る</button><button class="btn" data-act="ideas">アイデアをさがす</button>${IDEA_URL && IDEA_ENTRY ? '<button class="btn" data-act="contribute">みんなのアイデアに協力</button>' : ''}</div>
  <h3>バックアップ</h3><div class="g2"><button class="btn" data-act="exportFile">ファイルに保存</button><button class="btn" data-act="exportCopy">テキストでコピー</button></div>
  <label class="btn sm" style="margin-top:8px">バックアップから戻す<input type="file" accept=".json,application/json" id="imp" hidden></label>
  <label class="f"><span>コピーしたテキストから戻す</span><textarea id="impTxt" rows="2"></textarea></label><button class="btn sm" style="margin-top:6px" data-act="importTxt">貼り付けたテキストで戻す</button>
  <h3>そのほか</h3><div class="g2">${FEEDBACK_URL ? '<button class="btn" data-act="feedback">困ったこと・ご要望</button>' : ''}${S.sample ? '<button class="btn" data-act="clearSample">サンプルを消す</button>' : '<button class="btn" data-act="addSample">サンプルを入れて試す</button>'}<button class="btn" style="color:#8b8a96" data-act="wipe">ぜんぶ消す</button></div>
  <p class="note" style="margin-top:14px"><a href="privacy.html" style="color:var(--lav2)">プライバシーポリシー</a>　·　My100 v${VERSION}</p>`;
  openModal();
}
function feedback() {
  if (!FEEDBACK_URL) { toast('フィードバックの窓口はまだ準備中です'); return; }
  let u = FEEDBACK_URL; if (FEEDBACK_ENV) u += (u.includes('?') ? '&' : '?') + 'usp=pp_url&' + FEEDBACK_ENV + '=' + encodeURIComponent(`My100 v${VERSION} / ${navigator.userAgent}`);
  window.open(u, '_blank', 'noopener');
}
async function exportData() { return JSON.stringify({ app: 'my100', v: 4, at: new Date().toISOString(), data: S, photos: await phAll() }); }
async function importData(t) {
  let o; try { o = JSON.parse(t); } catch (e) { toast('読み込めませんでした'); return; }
  if (!o || !['my100', 'yaritai100'].includes(o.app) || !o.data) { toast('My100のバックアップではないようです'); return; }
  if (!fresh && !(await ask('バックアップの内容を、いまのデータに戻しますか？（同じ目標はバックアップの内容になります）', '戻す'))) return;
  const d = migrate(o.data), now = Date.now(); for (const k of ['goals', 'logs', 'wins', 'mems']) d[k].forEach(x => { x.u = now; delete d.deleted[x.id]; });
  snap(); S = fresh ? d : merge(d, S); for (const [k, v] of Object.entries(o.photos || {})) { await phSet(k, v); delete S.photoMap[k]; }
  fresh = false; persist(); closeModal(); render(); toast('バックアップから戻しました');
}

/* ========== モーダル・確認・トースト ========== */
function openModal() { $('#modal').hidden = false; document.body.style.overflow = 'hidden'; $('#box').scrollTop = 0; }
function formSig() { const b = $('#box'); return [...b.querySelectorAll('input,select,textarea')].map(e => e.type === 'checkbox' ? e.checked : e.type === 'file' ? '' : e.value).join('|') + [...b.querySelectorAll('[aria-pressed]')].map(x => x.getAttribute('aria-pressed')).join('') + JSON.stringify([D && D.type, D && D.cat, D && D._addLogs, D && D._rmLogs, D && D._mems && D._mems.length, D && D.photos && D.photos.length, D && D.long && D.long.steps, D && D._hd && [...D._hd].sort(), D && D.cover, D && D.habit && D.habit.dows]); }
async function tryClose() { if ($('#modal').hidden) return; if (D && D._edit && $('#e_t') && formSig() !== D._sig && !(await ask('変更を保存せずに閉じますか？', '閉じる'))) return; closeModal(); }
function closeModal() { if (D) D._edit = false; $('#box').classList.remove('tourbox'); if (added.length) added.forEach(p => { delete pcache[p]; if (db) tx('photos', 'readwrite', s => s.delete(p)); else delete mem[p]; }); added = []; removed = []; $('#modal').hidden = true; document.body.style.overflow = ''; if (shareURL) { URL.revokeObjectURL(shareURL); shareURL = null; } }
function ask(msg, ok = 'OK') { return new Promise(res => { $('#askMsg').textContent = msg; $('#askOk').textContent = ok; $('#ask').hidden = false; const done = v => { $('#ask').hidden = true; $('#askOk').onclick = $('#askNo').onclick = null; res(v); }; $('#askOk').onclick = () => done(true); $('#askNo').onclick = () => done(false); }); }
let tt = null;
function toast(msg, fn, label = '元に戻す') { const t = $('#toast'), b = $('#toastBtn'); $('#toastMsg').textContent = msg; b.hidden = !fn; b.textContent = label; b.onclick = () => { t.hidden = true; fn && fn(); }; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => { t.hidden = true; b.onclick = null; }, fn ? 6500 : 2600); }

/* ========== イベント ========== */
document.addEventListener('submit', e => {
  e.preventDefault();
  if (e.target.id === 'qa') { const v = $('#qaT').value; $('#qaT').value = ''; quickAdd(v, V.year); setTimeout(() => $('#qaT') && $('#qaT').focus(), 0); }
  if (e.target.id === 'ixQ') { const v = $('#ixQT').value.trim(); if (!v) return; const dup = findDup(v); if (dup) { toast(`「${plain(dup.title)}」はもう登録されています`); return; } const g = ixAddGoal(v); $('#ixQT').value = ''; renderIdeas(); setTimeout(() => $('#ixQT') && $('#ixQT').focus(), 0); toast(`「${v}」を追加${g.cat ? `（${catName(g.cat)}）` : ''}`); }
  if (e.target.id === 'addQ') { const v = $('#addQT').value.trim(); if (!v) return; $('#addQT').value = ''; addOne(v); setTimeout(() => $('#addQT') && $('#addQT').focus(), 0); return; }
  if (e.target.id === 'qaF') { const v = $('#qaFT').value; quickAdd(v, V.fwhen === 'some' ? null : curY() + (+V.fwhen)); setTimeout(() => $('#qaFT') && $('#qaFT').focus(), 0); }
});
document.addEventListener('click', async e => {
  if (e.target.id === 'modal') { tryClose(); return; }
  if (LP.block && !e.target.closest('#dropbar')) { e.preventDefault(); e.stopPropagation(); if (Date.now() - (LP.endAt || 0) < 450) return; if (!$('#dropbar')) LP.block = false; else lpClose(); return; }
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act, h = b.closest('[data-id]'), g = h && G(h.dataset.id), hy = h && h.dataset.y !== undefined && h.dataset.y !== '' ? +h.dataset.y : null;
  switch (a) {
    case 'reveal': e.preventDefault(); e.stopPropagation(); b.classList.toggle('on'); return;
    case 'nav': V.view = b.dataset.v; render(); scrollTo(0, 0); break;
    case 'year': V.year = +b.dataset.y; if (V.view === 'future') V.view = 'list'; render(); break;
    case 'wStep': W.step = b.dataset.s; render(); scrollTo(0, 0); break;
    case 'wGoogle': connect(); break;
    case 'wStart': W.step = 'store'; render(); scrollTo(0, 0); break;
    case 'tour': closeModal(); openTour(false); break;
    case 'tourNext': TI = Math.min(TOUR.length - 1, TI + 1); renderTour(); break;
    case 'tourPrev': TI = Math.max(0, TI - 1); renderTour(); break;
    case 'tourEnd': endTour(); break;
    case 'help': openHelp(); break;
    case 'ui': M.ui = b.dataset.m; saveMeta(); if (M.ui === 'full') V.view = 'home'; closeModal(); render(); toast(M.ui === 'full' ? 'ぜんぶの機能を表示しました' : 'シンプル表示にしました'); break;
    case 'helpFromSet': closeModal(); openHelp(); break;
    case 'tipOk': M.tips = Object.assign(M.tips || {}, { [b.dataset.n]: 1 }); saveMeta(); render(); break;
    case 'laterLink': M.noLinkAsk = Date.now(); saveMeta(); render(); toast('設定からいつでもログインできます'); break;
    case 'futureView': closeModal(); V.view = 'future'; render(); scrollTo(0, 0); break;
    case 'dzGo': lpMoveTo(b.dataset.y); break;
    case 'dzCancel': lpClose(); break;
    case 'yPrev': V.year--; render(); scrollTo(0, 0); break;
    case 'yNext': V.year++; render(); scrollTo(0, 0); break;
    case 'yPick': openYearPick(); break;
    case 'yGo': closeModal(); V.year = +b.dataset.y; if (V.view === 'future') V.view = 'list'; render(); scrollTo(0, 0); break;
    case 'openYear': V.year = +b.dataset.y; V.view = 'list'; V.sub = 'list'; closeModal(); render(); scrollTo(0, 0); break;
    case 'sub': V.sub = b.dataset.s; render(); scrollTo(0, 0); break;
    case 'tab': V.tab = b.dataset.t; render(); break;
    case 'fcat': V.cat = b.dataset.c; render(); break;
    case 'dcat': V.dexCat = b.dataset.c; render(); break;
    case 'scope': V.scope = b.dataset.s; render(); break;
    case 'rv': V.rv = b.dataset.s; render(); break;
    case 'when': V.fwhen = b.dataset.w; b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); break;
    case 'addDetail': closeModal(); openEdit(null, ADDY.y === undefined ? {} : { year: ADDY.y }); break;
    case 'add': openAdd(); break;
    case 'addOld': openEdit(null, V.view === 'future' ? { year: V.fwhen === 'some' ? null : curY() + (+V.fwhen) } : V.view === 'list' ? { year: V.year } : {}); break;
    case 'edit': if (g) { if (!$('#modal').hidden) closeModal(); openEdit(g); } break;
    case 'done': if (g) doneFlow(g, hy); break;
    case 'doneQuick': finishDone(false); break;
    case 'doneRec': finishDone(true); break;
    case 'dmode': b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); $('#d_date').classList.toggle('hide', b.dataset.m !== 'date'); $('#d_month').classList.toggle('hide', b.dataset.m !== 'month'); break;
    case 'habit': if (g) toggleHabit(g); break;
    case 'log': if (g) openLog(g); break;
    case 'lstep': { const n = $('#l_n'); n.value = Math.max(0, (+n.value || 0) + (+b.dataset.n)); break; }
    case 'saveLog': saveLog(); break;
    case 'certPass': { const x = G(D.id); closeModal(); if (x) doneFlow(x); break; }
    case 'certMiss': { const x = G(D.id); closeModal(); if (x) setStatus(x, 'missed'); break; }
    case 'menu': if (g) openMenu(g, hy); break;
    case 'emenu': { const id = D.id; if (D._edit && formSig() !== D._sig) { if (!(await commit())) break; } else closeModal(); const x = G(id); if (x) openMenu(x, planY(x)); break; }
    case 'mact': { const box = b.closest('.acts'), x = G(box.dataset.id), y = box.dataset.y ? +box.dataset.y : null, k = b.dataset.k; closeModal(); if (!x) break;
      if (k === 'done') doneFlow(x, y); else if (k === 'next') moveNext(x, y); else if (k === 'mv') openMoveYear(x); else if (k === 'edit') openEdit(x); else if (k === 'log') openLog(x); else if (k === 'someday') { snap(); setYear(x, null); touch(x); persist(); render(); toast('「いつか」に移しました', undo); }
      else if (k === 'swap') { V.swapFrom = x.id; openEdit(null, { year: planY(x) }); toast('入れ替える新しい目標を書いてね'); }
      else if (k.startsWith('st:')) setStatus(x, k.slice(3)); break; }
    case 'st': if (g) setStatus(g, b.dataset.s); break;
    case 'again': if (g) { snap(); g.status = 'todo'; if (planY(g) == null) setYear(g, curY()); hist(g, '状態', '手放した', 'もう一度'); touch(g); persist(); render(); toast('もう一度やることにしました', undo); } break;
    case 'next': if (g) moveNext(g, hy); break;
    case 'toYear': if (g) { snap(); const y = +b.dataset.y; setYear(g, y); if (y <= curY()) ensureYear(y); touch(g); persist(); render(); toast(`${yl(y)}に入れました${!listMade(y) ? '（やる予定）' : ''}`, undo); } break;
    case 'setMonth': if (g) { snap(); g.months = [+b.dataset.m]; touch(g); persist(); render(); toast(`${b.dataset.m}月にやることにしました`, undo); } break;
    case 'carryAll': { const y = V.year, L = yGoals(y).filter(isActive); if (!L.length || !(await ask(`まだの${L.length}件を${yl(y + 1)}へ移しますか？`, '移す'))) break; snap(); L.forEach(x => { const m = memIn(x, y); if (m) m.st = listMade(y) ? 'moved' : m.st; if (!memIn(x, y + 1)) x.years.push({ y: y + 1, st: 'in' }); else memIn(x, y + 1).st = 'in'; hist(x, '予定の年', yl(y), yl(y + 1)); touch(x); }); persist(); render(); toast(`${L.length}件を${yl(y + 1)}へ移しました`, undo); break; }
    case 'newYear': closeModal(); openNewYear(+b.dataset.y); break;
    case 'newYearAsk': closeModal(); openNewYear(null); break;
    case 'nyPick': $('#ny').value = b.dataset.y; break;
    case 'nyGo': { const y = Math.round(+$('#ny').value); if (!(y >= 1950 && y <= curY() + 50)) { toast('年を正しく入れてね'); break; } openNewYear(y); break; }
    case 'nyMake': makeYear(+b.dataset.y); break;
    case 'paste': closeModal(); openPaste(); break;
    case 'pasteGo': pasteGo(); break;
    case 'memAdd': { const x = G(b.dataset.id); closeModal(); if (x) openMemo(x); break; }
    case 'memoSave': saveMemo(); break;
    case 'addChip': { const it = ADDY.chips[+b.dataset.i]; if (it) { addOne(it[1], it[0]); b.remove(); } break; }
    case 'addMoreIdeas': addChips(); break;
    case 'addCat': ADDY.cat = ADDY.cat === b.dataset.c ? '' : b.dataset.c; addChips(); addSync(); break;
    case 'addY': openAdd(+b.dataset.y); break;
    case 'stYear': { const y = +b.dataset.y; closeModal(); ensureYear(y); V.view = 'list'; V.year = y; persist(); render(); openAdd(y, true); break; }
    case 'stPast': closeModal(); openPaste(); break;
    case 'stRestore': closeModal(); if (GOOGLE_CLIENT_ID && !M.linked) { ask('Googleでログインして、前のデータを戻しますか？（保存したファイルから戻すときは「ファイル」）', 'Googleで戻す').then(ok => { if (ok) connect(); else openSettings(); }); } else openSettings(); break;
    case 'mvTo': if (g) { const ny = b.dataset.y === '' ? null : +b.dataset.y, oy = planY(g); if (ny === oy) { closeModal(); break; } snap(); g.years = g.years.filter(m => m.st !== 'in'); if (ny != null) { const m = memIn(g, ny); if (m) m.st = 'in'; else g.years.push({ y: ny, st: 'in' }); if (ny <= curY()) ensureYear(ny); } hist(g, '予定の年', yl(oy), yl(ny)); touch(g); persist(); closeModal(); render(); toast(`「${yl(ny)}」に入れ直しました`, undo); } break;
    case 'foundUndo': closeModal(); undo(); break;
    case 'memAddOld': { const x = G(b.dataset.id); closeModal(); if (x) { openEdit(x); setTimeout(() => { const d = document.querySelectorAll('details.fold')[2]; if (d) { d.open = true; d.scrollIntoView({ block: 'start' }); } }, 80); } break; }
    case 'special': { const x = G(b.dataset.id); if (x) { x.special = !x.special; touch(x); persist(); b.setAttribute('aria-pressed', x.special); b.textContent = x.special ? '★ 特別なカードにしました' : '☆ 特別なカードにする'; render(); } break; }
    case 'close': tryClose(); break;
    case 'ty': D.type = b.dataset.t; b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); renderTF(); break;
    case 'rmCov': D.cover = ''; renderCov(); break;
    case 'cat': D.cat = b.dataset.c; renderCov(); b.parentNode.querySelectorAll('[data-act=cat]').forEach(x => x.setAttribute('aria-pressed', x === b)); $('#e_sg').textContent = ''; break;
    case 'newCat': { const box = $('#e_c'); if ($('#e_nc')) break; box.insertAdjacentHTML('afterend', `<div class="g3" style="margin-top:6px"><input id="e_nc" class="in" placeholder="新しいカテゴリー名"><button type="button" class="btn sm" data-act="newCatOk">作る</button></div>`); $('#e_nc').focus(); break; }
    case 'newCatOk': { const n = $('#e_nc').value.trim(); if (!n) break; const c = { id: 'c_' + uid(), name: n, u: Date.now() }; S.cats.push(c); D.cat = c.id; $('#e_c').insertAdjacentHTML('afterbegin', `<button type="button" data-act="cat" data-c="${esc(c.id)}" aria-pressed="true"><img src="${catImg(c.id)}" alt="">${esc(n)}</button>`); $('#e_c').querySelectorAll('[data-act=cat]').forEach(x => x.setAttribute('aria-pressed', x.dataset.c === c.id)); $('#e_nc').parentNode.remove(); break; }
    case 'dw': { const i = +b.dataset.i, a = D.habit.dows || (D.habit.dows = []); const k = a.indexOf(i); if (k >= 0) a.splice(k, 1); else a.push(i); b.setAttribute('aria-pressed', k < 0); break; }
    case 'hd': { const d = b.dataset.d; if (D._hd.has(d)) D._hd.delete(d); else D._hd.add(d); b.setAttribute('aria-pressed', D._hd.has(d)); const sp = b.closest('.f').querySelector('b'); if (sp) sp.textContent = D._hd.size; break; }
    case 'pickSt': b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); break;
    case 'tog': b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); break;
    case 'addWho': { const v = $('#e_nw').value.trim(); if (!v) break; if (!S.who.includes(v)) { S.who.push(v); $('#e_w').insertAdjacentHTML('beforeend', `<button type="button" class="tg" data-act="tog" data-w="${esc(v)}" aria-pressed="true">${esc(v)}</button>`); } else { const x = [...document.querySelectorAll('#e_w [data-w]')].find(n => n.dataset.w === v); if (x) x.setAttribute('aria-pressed', 'true'); } $('#e_nw').value = ''; break; }
    case 'hideSel': { const el = $('#' + b.dataset.for), s0 = el.selectionStart, s1 = el.selectionEnd; if (s0 == null || s0 === s1) { toast('先に、隠したい部分を指でなぞって選んでね'); break; } const sel = el.value.slice(s0, s1); if (/\|/.test(sel)) { toast('すでに隠してある部分がふくまれています'); break; } HS = { id: el.id, s0, s1 }; const old = $('#hsrow'); if (old) old.remove(); b.insertAdjacentHTML('afterend', `<div class="hsrow" id="hsrow"><input id="hs_alt" class="in" placeholder="かわりに見せる言葉（例：友達・IT企業）" aria-label="かわりの言葉"><button type="button" class="btn sm pri" data-act="hideGo">隠す</button><p class="legend" style="flex-basis:100%;margin:0">「${esc(sel)}」を隠します。空のままなら ●●● になります</p></div>`); $('#hs_alt').focus(); break; }
    case 'hideGo': { const el = $('#' + HS.id), v = el.value, alt = $('#hs_alt').value.trim().replace(/\|/g, ''); el.value = v.slice(0, HS.s0) + '||' + v.slice(HS.s0, HS.s1) + (alt ? '|' + alt : '') + '||' + v.slice(HS.s1); $('#hsrow').remove(); el.dispatchEvent(new Event('input', { bubbles: true })); toast(alt ? `シェアやぼかし表示では「${alt}」と出ます` : '隠しました（シェアでは ●●● ）'); break; }
    case 'addLog': { const t = $('#la_t').value.trim(); if (!t) { toast('なにか書いてね'); break; } const l = { id: uid(), gid: D.id, d: $('#la_d').value || today(), kind: 'note', t, u: Date.now() }; (D._addLogs = D._addLogs || []).push(l); $('#la_t').value = ''; $('#e_logs').insertAdjacentHTML('afterbegin', `<div class="lg"><span class="nf">${+l.d.slice(5, 7)}/${+l.d.slice(8, 10)}</span><span>${txt(t)}</span><span class="legend" style="margin:0">保存で追加</span></div>`); break; }
    case 'rmLog': (D._rmLogs = D._rmLogs || []).push(b.dataset.l); b.closest('.lg').remove(); break;
    case 'rmMem': D._mems = D._mems.filter(m => m.id !== b.dataset.m); $('#e_mems').innerHTML = memList(); break;
    case 'addStep': { const t = $('#o_ns').value.trim(); if (!t) break; readTF(); D.long.steps.push({ id: uid(), t, done: false }); renderTF(); break; }
    case 'rmStep': readTF(); D.long.steps = D.long.steps.filter(s => s.id !== b.dataset.s); renderTF(); break;
    case 'rmPh': { const p = b.dataset.pid; D.photos = D.photos.filter(x => x !== p); if (added.includes(p)) { added = added.filter(x => x !== p); delete pcache[p]; } renderPh(); break; }
    case 'save': commit(); break;
    case 'del': { const x = G(D.id); if (!x || !(await ask(`「${plain(x.title)}」を削除しますか？`, '削除'))) break; snap(); delGoal(x); persist(); closeModal(); render(); toast('削除しました', undo); break; }
    case 'rand': openRand(); break;
    case 'ideas': { const fromAdd = !!$('#addQ'); closeModal(); openIdeas(fromAdd && ADDY.y != null ? ADDY.y : undefined); break; }
    case 'ixMode': IX.mode = b.dataset.m; renderIdeas(); break;
    case 'ixCat': IX.cat = b.dataset.c; drawIdeas(); renderIdeas(); break;
    case 'ixMore': drawIdeas(); renderIdeas(); $('#box').scrollTop = 0; break;
    case 'ixNext': IX.q++; renderIdeas(); break;
    case 'ixAdd': { ixAddGoal(b.dataset.t, b.dataset.c); b.textContent = '追加ずみ'; b.disabled = true; const p = $('#box .note'); if (p) p.innerHTML = `${yl(IX.y)}のリスト　いま <b class="nf">${yGoals(IX.y).length}</b>/100　·　ここで${IX.added}個追加`; break; }
    case 'contribute': closeModal(); openContribute(); break;
    case 'ctbSend': ctbSend(); break;
    case 'pick': pick(); break;
    case 'ics': icsFor(); break;
    case 'dropYear': { const y = +b.dataset.y; if (!(await ask(`${yl(y)}のリスト（空っぽ）を消しますか？`, '消す'))) break; snap(); dropYear(y); V.year = curY(); persist(); render(); toast(`${yl(y)}のリストを消しました`, undo); break; }
    case 'undo': undo(); break;
    case 'doIt': if (g) { snap(); if (g.status === 'todo') g.status = g.type === 'habit' ? 'ongoing' : 'doing'; if (planY(g) == null) { setYear(g, curY()); ensureYear(curY()); } touch(g); persist(); closeModal(); render(); toast(`「${plain(g.title)}」いってらっしゃい！`, undo); } break;
    case 'share': { let id = ''; if ((b.dataset.k === 'item' || b.dataset.k === 'habit1') && D) { id = D.id; if (D._edit && formSig() !== D._sig && !(await commit())) break; } openShare(b.dataset.k, id); break; }
    case 'mkImg': b.disabled = true; b.textContent = '作っています…'; await makeImage(b.dataset.k, b.dataset.id); b.disabled = false; b.textContent = '作り直す'; break;
    case 'mkTxt': { const s = shareText(b.dataset.k, b.dataset.id); try { await navigator.clipboard.writeText(s); toast('コピーしました'); } catch (err) { $('#sh_out').innerHTML = `<label class="f"><span>長押しでコピー</span><textarea rows="8">${esc(s)}</textarea></label>`; } break; }
    case 'shareGo': try { await navigator.share({ files: [shareFile], text: $('#sh_post') ? $('#sh_post').value : '', title: 'My100' }); } catch (err) { } break;
    case 'toX': window.open('https://x.com/intent/post?text=' + encodeURIComponent($('#sh_post').value), '_blank', 'noopener'); break;
    case 'copyPost': try { await navigator.clipboard.writeText($('#sh_post').value); toast('コピーしました'); } catch (err) { $('#sh_post').select(); toast('長押しでコピーしてね'); } break;
    case 'settings': openSettings(); break;
    case 'saveName': S.name = $('#s_name').value.trim(); persist(); render(); toast('保存しました'); break;
    case 'ys': { const v = +b.dataset.m; if (v === ys0()) break; if (!(await ask(v === 4 ? '4月はじまり（年度）にしますか？\n登録ずみの目標の年はそのままです。' : '1月はじまりにしますか？', '変える'))) break; S.yearStart = v; V.year = curY(); persist(); closeModal(); render(); toast('年の区切りを変えました'); break; }
    case 'addCat': { const n = $('#nc').value.trim(); if (!n) break; const nc = { id: 'c_' + uid(), name: n, u: Date.now() }; S.cats.push(nc); persist(); closeModal(); openCatPick(nc.id); toast(`「${n}」を作りました。絵を選んでね`); break; }
    case 'catPick': closeModal(); openCatPick(b.dataset.c); break;
    case 'catSet': setCatImg(b.dataset.c, b.dataset.k, ''); break;
    case 'saveCats': document.querySelectorAll('[data-catname]').forEach(i => { const c = S.cats.find(x => x.id === i.dataset.catname); if (c && i.value.trim() && c.name !== i.value.trim()) { c.name = i.value.trim(); touch(c); } }); persist(); render(); toast('保存しました'); break;
    case 'rmCat': { const c = S.cats.find(x => x.id === b.dataset.c); if (!c || !(await ask(`カテゴリー「${c.name}」を消しますか？（目標は「なし」になります）`, '消す'))) break; S.goals.forEach(x => { if (x.cat === c.id) { x.cat = ''; touch(x); } }); S.deleted[c.id] = Date.now(); S.cats = S.cats.filter(x => x !== c); persist(); openSettings(); break; }
    case 'feedback': feedback(); break;
    case 'connect': case 'restore': connect(); break;
    case 'syncChip': case 'syncNow': if (hasTok()) sync(); else connect(); break;
    case 'unlink': { if (!(await ask('この端末とGoogleドライブのつなぎを解除しますか？（ドライブのデータは消えません）', '解除'))) break; try { if (tok) google.accounts.oauth2.revoke(tok, () => { }); } catch (err) { } tok = null; M = { linked: false, folderId: null, photoFolderId: null, dataId: null, legacyId: null, lastSync: 0, trash: [], lastYear: curY() }; saveMeta(); setSync('off'); closeModal(); toast('解除しました'); break; }
    case 'startEmpty': fresh = false; S = blank(); S.years = [curY()]; M.lastYear = curY(); saveMeta(); persist(); V.view = 'list'; render(); openStartChoice(); break;
    case 'startSample': fresh = false; S = blank(); S.name = ($('#w_name') || { value: '' }).value.trim(); seed(); M.lastYear = curY(); saveMeta(); persist(); render(); break;
    case 'addSample': { if (!(await ask('見本のやりたいことを入れますか？（あとで「サンプルを消す」で、見本だけ消せます）', '入れる'))) break; seed(); persist(); closeModal(); V.view = 'list'; V.year = curY(); render(); toast('サンプルを入れました'); break; }
    case 'clearSample': { if (!(await ask('サンプルを消して、まっさらにしますか？', '消す'))) break; const ids = new Set(S.goals.filter(x => x.sample).map(x => x.id)); S.goals = S.goals.filter(x => !ids.has(x.id)); for (const k of ['logs', 'wins', 'mems']) S[k] = S[k].filter(x => !ids.has(x.gid)); S.sample = false; S.years = [curY()]; V.year = curY(); persist(); closeModal(); render(); toast('まっさらになりました'); break; }
    case 'wipe': { if (!(await ask('すべての目標・記録・写真を消します。元に戻せません。よろしいですか？', 'ぜんぶ消す'))) break; const t = Date.now(); for (const g2 of S.goals.slice()) delGoal(g2); S.years = [curY()]; S.sample = false; persist(); closeModal(); render(); toast('ぜんぶ消しました'); break; }
    case 'exportFile': { const s = await exportData(); try { const u = URL.createObjectURL(new Blob([s], { type: 'application/json' })); const l = document.createElement('a'); l.href = u; l.download = 'my100-' + today() + '.json'; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); M.lastExport = Date.now(); saveMeta(); toast('保存しました'); render(); } catch (err) { toast('ここでは保存できません。コピーを使ってね'); } break; }
    case 'exportCopy': { const s = await exportData(); try { await navigator.clipboard.writeText(s); toast('コピーしました'); } catch (err) { $('#impTxt').value = s; $('#impTxt').select(); toast('下の欄に出しました。長押しでコピーしてね'); } break; }
    case 'importTxt': importData($('#impTxt').value); break;
  }
});
document.addEventListener('input', e => {
  if (e.target.id === 'e_t' && $('#e_prev')) $('#e_prev').textContent = /\|\|/.test(e.target.value) ? 'シェアでの見え方：' + mask(e.target.value) : '';
  if (e.target.id === 'q') { V.q = e.target.value; renderList(); return; }
  if (e.target.id === 'e_t' && D && D._new && !D.cat) { const s = suggestCat(e.target.value); const el = $('#e_sg'); if (el) el.textContent = s ? `「${catName(s)}」がおすすめ` : ''; if (s) { D._sug = s; $('#e_c').querySelectorAll('[data-act=cat]').forEach(x => x.setAttribute('aria-pressed', x.dataset.c === s)); D.cat = s; D._autoCat = true; } }
});
document.addEventListener('change', e => {
  const id = e.target.id;
  if (id === 'rev') { V.reveal = e.target.checked; render(); }
  else if (e.target.classList.contains('setdate')) { const h = e.target.closest('[data-id]'), g = h && G(h.dataset.id); if (g && e.target.value) { snap(); g.date = e.target.value; hist(g, '予定日', '', g.date); const y = yearOf(g.date); if (planY(g) !== y) { setYear(g, y); if (y <= curY()) ensureYear(y); } touch(g); persist(); render(); toast(mdw(g.date) + 'にやることにしました', undo); } }
  else if (id === 'cp_file' && e.target.files[0]) { const cid = e.target.dataset.c; compress(e.target.files[0]).then(async u => { if (!u) return; const pid = 'p' + uid(); await phSet(pid, u); CATURL[cid] = u; setCatImg(cid, '', pid); }); e.target.value = ''; }
  else if (id === 'e_file' && e.target.files.length) { addPhotos([...e.target.files]); e.target.value = ''; }
  else if (id === 'e_cvf' && e.target.files[0]) { compress(e.target.files[0]).then(async u => { if (!u) return; const pid = 'p' + uid(); await phSet(pid, u); added.push(pid); D.cover = pid; renderCov(); }); e.target.value = ''; }
  else if (id === 'h_f') { readTF(); renderTF(); }
  else if (id === 'imp' && e.target.files[0]) { const fr = new FileReader(); fr.onload = () => importData(fr.result); fr.readAsText(e.target.files[0]); e.target.value = ''; }
});
let tx0 = null; document.addEventListener('touchstart', e => { tx0 = $('#box').classList.contains('tourbox') ? e.touches[0].clientX : null; }, { passive: true });
document.addEventListener('touchend', e => { if (tx0 == null) return; const dx = e.changedTouches[0].clientX - tx0; tx0 = null; if (Math.abs(dx) < 50) return; if (dx < 0 && TI < TOUR.length - 1) { TI++; renderTour(); } else if (dx > 0 && TI > 0) { TI--; renderTour(); } }, { passive: true });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#modal').hidden && $('#ask').hidden) tryClose(); });

/* ========== はじまり ========== */
(async () => {
  db = await openDB(); let d4 = null, d3 = null, m = null;
  try { if (db) { d4 = await kvGet('data4'); d3 = await kvGet('data'); m = await kvGet('meta'); } } catch (e) { }
  if (m) M = Object.assign(M, m);
  if (!M.firstUse) { M.firstUse = Date.now(); }
  if (d4 && d4.goals) S = migrate(d4);
  else if (d3 && d3.items) { S = migrate(d3); if (db) kvSet('data4', clone(S)); toast('新しいMy100にデータを引っ越しました'); }
  else fresh = true;
  V.year = curY();
  const rt = GOOGLE_CLIENT_ID ? takeRedirectToken() : null;
  if (GOOGLE_CLIENT_ID) { loadGIS(); setSync(M.linked ? 'need' : 'off'); }
  render();
  if (rt) onToken(rt);
  if (!fresh) { loadCatImgs(); setTimeout(gcPhotos, 3000); }
  if (!fresh) { const last = M.lastYear; M.lastYear = curY(); saveMeta(); if (last && curY() > last && !listMade(curY())) openNewYear(curY()); }
  try { if ('serviceWorker' in navigator && location.protocol === 'https:' && !/claude/.test(location.host)) navigator.serviceWorker.register('sw.js').catch(() => { }); } catch (e) { }
})();
})();
