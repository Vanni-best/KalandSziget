/* KalandSziget – felület és játékmenet. */
'use strict';
(() => {
const D = window.KD, L = window.KL, A = window.KA, U = D.UI, TP = L.TOPICS, IDS = Object.keys(TP);
const KEY = 'kalandSzigetV2', OLD = 'kalandSzigetBetaV1';
const $ = id => document.getElementById(id), scr = $('screen'), modal = $('modal');
const rnd = n => Math.floor(Math.random() * n), any = a => a[rnd(a.length)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

/* ===== Mentés ===== */
const each = v => Object.fromEntries(IDS.map(k => [k, v]));
const fresh = () => ({v: 2, stars: 0, solved: 0, lv: each(1), st: each(''), stickers: {}, pages: [], wear: {}, scenes: {}, gifts: 0, last: '', streak: 0, day: {d: '', n: 0, got: false}, weak: {}, slow: false, easy: {}, c: 2});
function tidy(p) {
  const f = fresh(), o = {...f, ...p, lv: {...f.lv, ...p.lv}, st: {...f.st, ...p.st}, day: {...f.day, ...p.day}};
  IDS.forEach(k => { o.lv[k] = clamp(Math.floor(Number(o.lv[k])) || 1, 1, L.LEVELS + 1); o.st[k] = String(o.st[k] || '').replace(/[^0-3]/g, '0').slice(0, L.LEVELS); });
  ['stickers', 'wear', 'scenes', 'weak', 'easy'].forEach(k => { if (!o[k] || typeof o[k] !== 'object') o[k] = {}; }); if (!Array.isArray(o.pages)) o.pages = [];
  if (p.c !== 2) { IDS.forEach(k => { if (o.lv[k] <= 100) { o.lv[k] = 1; o.st[k] = ''; } }); o.weak = {}; o.c = 2; }   // új tananyag: az eleje most már a nulláról tanít, ezért onnan indul újra (csillag, matrica marad)
  o.stars = Math.max(0, Number(o.stars) || 0); return o;
}
function load() {
  try { const p = JSON.parse(localStorage.getItem(KEY)); if (p && p.v === 2) return tidy(p); } catch (e) {}
  const s = fresh();
  try { const o = JSON.parse(localStorage.getItem(OLD)); if (o && o.stars) { s.stars = o.stars; s.gifts = clamp(Math.ceil(o.stars / 10), 1, 12); } } catch (e) {}   // a béta csillagai megmaradnak
  return s;
}
let P = load();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) {} };
const today = (off = 0) => { const d = new Date(); d.setDate(d.getDate() + off); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const day = () => { if (P.day.d !== today()) P.day = {d: today(), n: 0, got: false}; return P.day; };
const streak = () => P.last === today() || P.last === today(-1) ? P.streak : 0;

/* ===== Matricák ===== */
const ALBUM = D.GROUPS.filter(g => !g.extra).map(g => ({...g, words: g.words.filter(w => w.sticker)}));
const ALL = ALBUM.flatMap(g => g.words), TOTAL = ALL.length;
const own = w => P.stickers[w] || 0, tier = n => n >= 8 ? 2 : n >= 3 ? 1 : 0;
const owned = () => ALL.filter(x => own(x.w)).length;
/* Egy teli oldal = egy dísz Rudinak: [jel, hely] */
const WEAR = [['👒', 'head'], ['🎀', 'ear'], ['🕶️', 'eyes'], ['⚓', 'neck'], ['🌼', 'ear'], ['🍒', 'ear'], ['🥕', 'hand'], ['🍭', 'hand'], ['🍕', 'hand'], ['⛑️', 'head'], ['🎈', 'hand'], ['🧣', 'neck'], ['👓', 'eyes'], ['🎓', 'head'], ['🎸', 'hand'], ['🌟', 'ear'], ['🌸', 'ear'], ['🏅', 'neck'], ['🧢', 'head'], ['👑', 'head']];
const SPOT = {head: [150, 52, 96], ear: [222, 74, 54], eyes: [152, 153, 92], neck: [151, 246, 56], hand: [247, 236, 74]};
const fox = () => window.KF(Object.entries(P.wear).filter(([s, i]) => SPOT[s] && WEAR[i]).map(([s, i]) => { const [x, y, z] = SPOT[s]; return `<text x="${x}" y="${y}" font-size="${z}" text-anchor="middle">${WEAR[i][0]}</text>`; }).join(''));
function drawSticker(sureNew) {
  const miss = ALL.filter(x => !own(x.w)); let w;
  if (miss.length && (sureNew || Math.random() < .72)) {                       // gyakran az az oldal kap újat, amelyik majdnem kész
    const open = ALBUM.map(g => ({g, n: g.words.filter(x => own(x.w)).length})).filter(x => x.n && x.n < x.g.words.length).sort((a, b) => b.n - a.n);
    w = open.length && Math.random() < .6 ? any(open[0].g.words.filter(x => !own(x.w))) : any(miss);
  } else { const up = ALL.filter(x => own(x.w) && own(x.w) < 8); w = any(up.length ? up : ALL); }
  const before = own(w.w); P.stickers[w.w] = before + 1;
  const gi = ALBUM.findIndex(g => g.words.includes(w)), full = !P.pages.includes(gi) && ALBUM[gi].words.every(x => own(x.w));
  if (full) P.pages.push(gi);
  return {w, isNew: !before, up: tier(before + 1) > tier(before) ? tier(before + 1) : 0, n: before + 1, page: full ? gi : -1};
}
const stickerHtml = (w, extra = '', attr = '') => { const n = own(w.w), t = tier(n); return `<button class="sticker ${n ? ['', 'shiny', 'rainbow'][t] : 'miss'} ${extra}" ${attr} aria-label="${n ? w.w : 'Hiányzó matrica'}"><span class="i">${w.e}</span><span class="c">${n ? w.w : '?'}</span><span class="pips">${n ? (t === 2 ? '🌈' : t === 1 ? '✨ ' + n + '/8' : '●'.repeat(n) + '○'.repeat(3 - n)) : ''}</span></button>`; };

/* ===== Közös ===== */
let view = 'home', toastT;
function top() { $('starCounter').textContent = '⭐ ' + P.stars; const b = $('soundToggle'); b.textContent = A.on ? '🔊' : '🔇'; b.classList.toggle('off', !A.on); b.setAttribute('aria-pressed', String(A.on)); }
function toast(m) { const t = $('toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600); }
function confetti(n = 40) { const c = $('confetti'), col = ['#ff7fa6', '#ffd45e', '#61d5a5', '#8879ea', '#88c7f6', '#ff9f6b']; c.innerHTML = Array.from({length: n}, () => `<i style="left:${rnd(100)}%;background:${any(col)};animation-delay:${Math.random() * .7}s"></i>`).join(''); setTimeout(() => { c.innerHTML = ''; }, 3400); }
A.onstate = () => { top(); document.querySelectorAll('.audio').forEach(b => { b.classList.toggle('playing', A.busy); b.classList.toggle('muted', !A.on); const s = b.querySelector('span'); if (s) s.textContent = A.on ? '🔊' : '🔇'; if (A.busy) b.classList.remove('call'); }); if (!A.busy) document.querySelectorAll('.talk').forEach(x => x.classList.remove('talk')); };
A.onblocked = () => document.querySelectorAll('.audio').forEach(b => b.classList.add('call'));
const audioBtn = (big = '') => `<button class="audio ${big} ${A.on ? '' : 'muted'}" data-do="repeat" aria-label="Hallgasd meg!"><span>${A.on ? '🔊' : '🔇'}</span></button>`;
const show = (v, html) => { view = v; scr.innerHTML = html; top(); window.scrollTo(0, 0); };
/* A „Kezdjük el!” gomb felváltva viszi a gyereket: mindig a legkevésbé haladt téma jön. */
const ORDER = ['letters', 'count', 'tales', 'math', 'words', 'treasure'];
/* Előbb a betűk, aztán a szavak: a Szókirakó a teljes ábécé után nyílik ki. Matek csak már tanult számokkal,
   a Kincsvadászat csak már végigjátszott szintekből jöhet. Visszaadja, melyik témát kell előbb játszani. */
const ABC = L.ABC_END, NUM_END = 141;
const need = (t, n) => t === 'words' ? (P.lv.letters <= ABC && P.lv.words < 2 ? 'letters' : '') : t === 'treasure' && P.lv.letters <= Math.min(n, ABC) ? 'letters' : (t === 'treasure' || t === 'math') && P.lv.count <= Math.min(n, NUM_END) ? 'count' : '';
/* Amíg tart az ábécé, a betűk kétszer olyan gyakran jönnek, mint a többi téma. */
const turn = t => t === 'letters' ? (P.lv.letters <= ABC ? P.lv.letters / 2 : P.lv.letters - ABC / 2) : t === 'words' ? P.lv.words + ABC / 2 : P.lv[t];
const nextTopic = () => ORDER.filter(t => !need(t, clamp(P.lv[t], 1, L.LEVELS))).reduce((a, b) => turn(b) < turn(a) ? b : a);
const known = () => P.lv.letters > 1 ? L.taught(P.lv.letters - 1).letters.length : 0;
function lockTalk(t, n, b) { const by = need(t, n), c = Q(`.game-card[data-t="${by}"]`); shake(b); A.say(t === 'words' ? U.needWords : by === 'count' ? U.needCount : U.needLetters); if (c) { c.classList.add('look'); setTimeout(() => c.classList.remove('look'), 4000); c.scrollIntoView({behavior: 'smooth', block: 'center'}); } }

/* ===== Kezdőlap ===== */
function home() {
  A.stop(); play = null; const d = day(), t = nextTopic(), k = streak();
  show('home', `<section class="hero"><div><h1>Indulhat a <span>kaland?</span></h1><button class="primary" data-do="play" data-t="${t}" data-n="${clamp(P.lv[t], 1, L.LEVELS)}">▶ Kezdjük el!</button><span class="next-hint">${TP[t].emoji} ${TP[t].name} · ${clamp(P.lv[t], 1, L.LEVELS)}. szint</span></div><button class="hero-art" data-do="hello" aria-label="Rudi, a róka"><span class="halo"></span>${fox()}</button></section>
  <section class="today" aria-label="Mai küldetés"><b>Mai küldetés</b><span class="paws">${[0, 1, 2].map(i => `<span class="${i < d.n ? 'on' : ''}">🐾</span>`).join('')}<span class="${d.got ? 'on' : ''}">🎁</span></span>${k > 1 ? `<span class="streak">🔥 ${k} napja játszol</span>` : ''}</section>
  <section class="game-grid">${IDS.map(id => { const g = TP[id], n = P.lv[id] - 1, lock = !n && need(id, 1); return `<button class="game-card ${g.cls} ${lock ? 'locked' : ''}" data-do="map" data-t="${id}"><span class="card-icon">${g.emoji}</span><span class="lvl">${lock ? '🔒' : n >= L.LEVELS ? '👑' : clamp(n + 1, 1, L.LEVELS) + '. szint'}</span><span><span class="card-title">${g.name}</span><span class="card-desc">${id === 'letters' && P.lv.letters <= ABC ? `${known()} / ${D.LETTERS.length} betű` : lock === 'letters' && id === 'words' ? 'Előbb a betűk! 🔤' : g.desc}</span><span class="bar" role="img" aria-label="${n} / 1000"><i style="width:${n / 10}%"></i></span></span></button>`; }).join('')}
  <button class="game-card card-album" data-do="album"><span class="card-icon">📒</span><span><span class="card-title">Matricaalbum${P.gifts ? `<span class="badge">🎁 ${P.gifts}</span>` : ''}</span><span class="card-desc">${owned()} / ${TOTAL} matrica</span></span><span class="mini">${ALL.filter(x => own(x.w)).slice(-5).map(x => `<span>${x.e}</span>`).join('')}</span></button></section>`);
}

/* ===== Térkép ===== */
let mapAt = {t: 'count', u: 0};
function map(t, u, quiet) {
  A.stop(); play = null; const g = TP[t], lv = clamp(P.lv[t], 1, L.LEVELS), cu = Math.floor((lv - 1) / 20); u = clamp(u === undefined ? cu : u, 0, 49); mapAt = {t, u};
  const [name, ico] = g.units[u], first = u * 20 + 1, lock = u > cu;
  const nodes = Array.from({length: 20}, (_, i) => { const n = first + i, s = Number(P.st[t][n - 1] || 0), done = n < P.lv[t], now = n === P.lv[t]; return `<button class="node ${done ? 'done' : now ? 'now' : ''}" data-do="${done || now ? 'play' : 'locked'}" data-t="${t}" data-n="${n}" aria-label="${n}. szint${done || now ? '' : ', zárva'}">${done || now ? n : n % 20 === 0 ? '🏁' : '🔒'}${n % 5 === 0 && !done ? '<span class="gift">🎁</span>' : ''}${s ? `<small>${'⭐'.repeat(s)}</small>` : ''}</button>`; }).join('');
  show('map', `<section class="game-shell"><div class="game-head"><button class="back" data-do="home" aria-label="Vissza a kezdőlapra">🏝️ Vissza</button><span class="chip">${g.emoji} ${g.name} · ${P.lv[t] - 1}/1000</span></div>
  <div class="panel ${g.cls}"><div class="unit-nav"><button class="icon-btn" data-do="unit" data-u="${u - 1}" ${u ? '' : 'disabled'} aria-label="Előző táj">◀</button><div><div class="unit-ico">${ico}</div><h1 class="unit-name">${name}</h1><div class="unit-no">${u + 1}. táj az 50-ből</div></div><button class="icon-btn" data-do="unit" data-u="${u + 1}" ${u < 49 ? '' : 'disabled'} aria-label="Következő táj">▶</button></div>
  <div class="path">${nodes}</div>${lock ? `<div style="margin-top:26px"><button class="primary purple" data-do="jump" data-t="${t}" data-u="${u}">⏩ Ugrópróba</button></div>` : ''}${u !== cu ? `<div style="margin-top:18px"><button class="secondary" data-do="unit" data-u="${cu}">🦊 Vissza Rudihoz</button></div>` : ''}</div></section>`);
  if (!quiet) A.say(lock ? [name, U.jump] : [g.name, name]);
}

/* ===== Feladat ===== */
let play = null, q = null, S = null;
function start(t, n) { const size = L.level(t, n, 0); play = {t, n, qs: L.level(t, n, rnd(L.VARIANTS)).slice(), i: 0, miss: 0, redo: 0, exam: false, base: size.filter(x => !L.FREE.has(x.k)).length, first: 0, easy: P.easy[t] === n && n >= P.lv[t]}; remix(); go(); }
function exam(t, u) { play = {t, n: u * 20 + 1, u, qs: L.exam(t, u, rnd(600)), i: 0, miss: 0, redo: 0, exam: true}; go(); }
/* Ha valami nehezen ment, egy ismétlő kérdést arra cserélünk a szinten belül. */
function remix() {
  const w = Object.entries(P.weak).filter(([k, v]) => v > 0 && k.startsWith(play.t + ':')).map(([k]) => Number(k.split(':')[1])).filter(u => u < Math.floor((play.n - 1) / 20)); if (!w.length || play.t === 'treasure') return;
  const u = any(w), pool = L.level(play.t, u * 20 + 1 + rnd(20), rnd(3)).filter(x => !L.FREE.has(x.k) && x.u === u && !play.qs.some(y => y.id === x.id)); if (pool.length) { const at = play.qs.findIndex(x => !L.FREE.has(x.k) && x.u < Math.floor((play.n - 1) / 20)); if (at >= 0) play.qs[at] = any(pool); }
}
function go() { if (play.i >= play.qs.length) return play.exam ? examEnd() : win(); q = play.qs[play.i]; if (play.easy || q.again) q = fewer(q); S = {bad: 0, done: false, sel: [], left: null, ok: 0, typed: '', tap: 0}; render(); if (q.k === 'trace') traceInit(); A.preload([q, ...play.qs.slice(play.i + 1, play.i + 4)].flatMap(L.clipsOf)); ask(); }
/* Segítő mód: a jó válasz mellett csak egy másik marad. */
function fewer(x) { if (x.k !== 'pick' || x.o.length < 3) return x; const w = any(x.o.filter((_, i) => i !== x.a)), o = x.o.filter((y, i) => i === x.a || y === w); return {...x, o, a: o.indexOf(x.o[x.a])}; }
/* Elmondja a kérdést; aki nem tud olvasni, annak a válaszokat is sorban felolvassa, és mutatja, melyiknél tart. */
function ask(force, before = []) {
  const head = [...before, ...(before.length ? q.say.slice(q.sk === 'story' ? -1 : -2) : q.say)], extra = !before.length && L.reads(q, play.n) ? q.o.map(o => o.s) : [];
  A.say([...head, ...extra], force, i => { const c = QA('.choice'); c.forEach((b, j) => b.classList.toggle('talk', j === i - head.length)); });
}
const longOpts = o => o.some(x => x.t && x.t.length > 11);

const blank = s => esc(s).replace(/\?/g, '<u>?</u>');
function clockSvg(h, m) { const a = (h % 12 + m / 60) * 30, b = m * 6, p = (r, d) => [50 + r * Math.sin(d * Math.PI / 180), 50 - r * Math.cos(d * Math.PI / 180)].map(x => x.toFixed(1)); return `<svg class="clock" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="47" fill="#fff" stroke="#5a6b8c" stroke-width="5"/>${Array.from({length: 12}, (_, i) => { const [x, y] = p(36, (i + 1) * 30); return `<text x="${x}" y="${Number(y) + 3.8}" font-size="11" font-weight="800" text-anchor="middle" fill="#263455">${i + 1}</text>`; }).join('')}<line x1="50" y1="50" x2="${p(18, a)[0]}" y2="${p(18, a)[1]}" stroke="#d9466a" stroke-width="6" stroke-linecap="round"/><line x1="50" y1="50" x2="${p(28, b)[0]}" y2="${p(28, b)[1]}" stroke="#3f74d1" stroke-width="3.6" stroke-linecap="round"/><circle cx="50" cy="50" r="4" fill="#263455"/></svg>`; }
const COLS = ['#ff7f7f', '#ffb13d', '#61c98d', '#5b9df0', '#9d7fe8', '#f283b6'];
function shapeSvg(s, c) { const poly = n => Array.from({length: n}, (_, i) => { const a = (i / n) * 2 * Math.PI + (n % 2 ? 0 : Math.PI / n); return `${(50 + 43 * Math.sin(a)).toFixed(1)},${(50 - 43 * Math.cos(a)).toFixed(1)}`; }).join(' '); const f = `fill="${COLS[c || 0]}" stroke="#263455" stroke-width="4" stroke-linejoin="round"`; return `<svg class="shape" viewBox="0 0 100 100" aria-hidden="true">${s === 'kör' ? `<circle cx="50" cy="50" r="42" ${f}/>` : s === 'négyzet' ? `<rect x="13" y="13" width="74" height="74" ${f}/>` : s === 'téglalap' ? `<rect x="4" y="25" width="92" height="50" ${f}/>` : `<polygon points="${poly({háromszög: 3, ötszög: 5, hatszög: 6}[s])}" ${f}/>`}</svg>`; }
const objs = (e, n, gone = 0) => Array.from({length: n}, (_, i) => `<button class="obj ${i >= n - gone ? 'gone' : ''}" data-do="count" style="animation-delay:${Math.min(i * .04, .5)}s" aria-label="${i + 1}">${e}</button>`).join('');
function visual(v) {
  if (!v) return '';
  const T = {
    objs: () => `<div class="objects">${objs(v.e, v.n)}</div>`,
    sum: () => `<div class="objects">${objs(v.e, v.a)}<span class="sign">+</span>${objs(v.e, v.b)}</div>${v.s ? `<div class="expr">${blank(v.s)}</div>` : ''}`,
    take: () => `<div class="objects">${objs(v.e, v.a, v.b)}</div><div class="expr">${blank(v.s)}</div>`,
    arr: () => `<div class="objects" style="flex-direction:column;gap:2px">${Array.from({length: v.a}, () => `<div>${objs(v.e, v.b)}</div>`).join('')}</div><div class="expr">${blank(v.s)}</div>`,
    frame: () => `<div class="objects frame">${Array.from({length: 10}, (_, i) => `<span class="cell ${i < v.n ? 'f' : ''}"></span>`).join('')}</div><div class="expr">${blank(v.s)}</div>`,
    expr: () => `<div class="expr">${blank(v.s)}</div>`, big: () => `<div class="expr" style="font-size:clamp(70px,17vw,120px)">${esc(v.s)}</div>`,
    seq: () => `<div class="seq">${v.a.map(x => `<span class="${x === '?' ? 'q' : ''}">${x}</span>`).join('')}</div>`,
    blk: () => `<div class="objects"><div class="blk">${`<div class="ten">${'<i></i>'.repeat(10)}</div>`.repeat(Math.floor(v.n / 10))}${v.n % 10 ? `<div class="one">${'<i></i>'.repeat(v.n % 10)}</div>` : ''}</div></div>`,
    clock: () => clockSvg(v.h, v.m), shape: () => shapeSvg(v.s, v.col),
    coins: () => `<div class="coins">${v.a.map(x => `<span class="coin ${x === 10 || x === 50 ? 's' : ''}">${x}</span>`).join('')}</div>`,
    pic: () => `<div class="pic" role="img" aria-label="${esc(v.w || '')}">${v.e}</div>${v.s ? `<div class="pic-s">${esc(v.s)}</div>` : ''}`,
    picText: () => `<div class="pic">${v.e}</div><div class="text">${esc(v.s)}</div>`,
    word: () => `<div class="word">${esc(v.s).replace(/_/g, '<u style="color:#d95a70">_</u>')}</div>`, text: () => `<div class="text">${v.s.map(esc).join(' ')}</div>`,
    story: () => `<div class="story">${v.s.map(esc).join(' ')}</div>`, prob: () => `<div class="story">${v.e} ${v.s.map(esc).join(' ')}</div>`, ear: () => ''
  };
  return `<div class="visual">${T[v.t]()}</div>`;
}
const face = o => o.t !== undefined ? esc(o.t) : o.e ? o.e : o.g ? `<span>${Array(o.g[1]).fill(o.g[0]).join('</span><span>')}</span>` : o.c ? clockSvg(...o.c) : o.sh ? shapeSvg(o.sh, o.col) : `<span class="sw" style="background:${D.COLORS[o.col]}"></span>`;
const cls = o => o.t !== undefined ? (o.t.length > 3 ? 'w' : '') : o.e ? 'e' : o.g ? 'g' : '';
const label = o => o.t !== undefined ? o.t : o.w || (o.g ? `${o.g[1]} darab` : o.c ? L.timeTxt(...o.c) : o.sh || o.col || 'kép');
function body() {
  if (q.k === 'lesson') return q.w ? `<button class="letter" data-do="repeat"><span>${q.l[0].toUpperCase() + q.l.slice(1)}</span><span>${q.l}</span></button><div class="pic">${q.e}</div><div class="lesson-word">${esc(q.w).replace(q.l, `<b>${q.l}</b>`)}</div>` : `${/^\d+$/.test(q.l) ? `<button class="letter" data-do="repeat"><span>${q.l}</span></button>` : ''}${q.e ? `<div class="pic">${q.e}</div>` : ''}`;
  if (q.k === 'trace') return `<div class="trace"><canvas id="trace" width="600" height="600" role="img" aria-label="${esc(q.ch)}"></canvas><span class="finger" id="finger" aria-hidden="true">👆</span></div>`;
  if (q.k === 'tap') return '';
  if (q.k === 'pick') { const n = q.o.length, long = longOpts(q.o); return `<div class="answers ${long ? 'long' : ''} n${n} ${q.o[0].c ? 'clocks' : ''}" style="--n:${n === 4 && q.o.some(o => o.t && o.t.length > 6) ? 2 : n}">${q.o.map((o, i) => `<div class="opt ${o.t && o.s && !long && !/^(Igaz|Hamis)$/.test(o.t) ? 'snd' : ''}"><button class="choice ${cls(o)}" data-do="pick" data-i="${i}" aria-label="${esc(label(o))}">${face(o)}</button>${o.s && !q.bw && !/^(Igaz|Hamis)$/.test(o.t || '') ? `<button class="ear" data-do="ear" data-s="${esc(o.s)}" aria-label="Meghallgatom">🔈</button>` : ''}</div>`).join('')}</div>`; }
  if (q.k === 'build') return `<div class="slots">${q.a.map((_, i) => `<button class="slot ${q.wide ? 'w' : ''}" data-do="undo" data-i="${i}" data-g="${q.ghost ? esc(q.a[i]) : ''}" aria-label="${i + 1}. hely"></button>`).join('')}${q.dot ? '<span class="sign">.</span>' : ''}</div><div class="tray">${q.tiles.map((t, i) => `<button class="tile ${q.wide ? 'w' : ''}" data-do="tile" data-i="${i}">${esc(t)}</button>`).join('')}</div>`;
  if (q.k === 'pair') { S.r = q.p.map((_, i) => i).sort(() => Math.random() - .5); return `<div class="pairs">${q.p.map((p, i) => [[p[0], i, 0], [q.p[S.r[i]][1], S.r[i], 1]].map(([o, k, side]) => `<button class="pair ${cls(o)}" data-do="pair" data-k="${k}" data-side="${side}" aria-label="${esc(label(o))}">${face(o)}</button>`).join('')).join('')}</div>`; }
  return `<div class="entry" id="entry" aria-live="polite">?</div><div class="keypad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(n => `<button class="key" data-do="key" data-n="${n}">${n}</button>`).join('')}<button class="key del" data-do="key" data-n="x" aria-label="Törlés">⌫</button><button class="key go" data-do="key" data-n="ok" aria-label="Kész">✔</button></div>`;
}
function render() {
  const hearing = q.ear && !q.v || q.sk === 'blend' || (q.v && q.v.t === 'ear');
  show('play', `<section class="game-shell"><div class="game-head"><button class="back" data-do="quit" aria-label="Kilépés a szintből">✕</button><div class="progress"><div style="width:${play.i / play.qs.length * 100}%"></div></div><span class="chip">${play.exam ? '⏩' : TP[play.t].emoji + ' ' + play.n}</span></div>
  <section class="panel play"><h1 class="task-title">${q.again ? '🔁 ' : ''}${esc(q.h)}</h1><div class="audio-row">${audioBtn(hearing ? 'big' : '')}${q.help ? '<button class="secondary" data-do="help">🦊 Olvasd fel!</button>' : ''}</div>${visual(q.v)}${body()}<div class="foot" id="foot">${q.k === 'lesson' ? '<button class="primary green" data-do="next">Értem! ➜</button>' : ''}</div></section></section>`);
}
const foot = (msg, retry, btn) => { const f = $('foot'); if (f) f.innerHTML = `<div class="feedback ${retry ? 'retry' : ''}" aria-live="polite">${msg}</div>${btn || ''}`; };
function good() {
  if (S.done) return; S.done = true; P.solved++; if (!S.bad) { P.stars++; const k = `${q.topic || play.t}:${q.u}`; if (P.weak[k]) P.weak[k]--; } save(); top(); A.fx('good');
  const pr = any(D.PRAISE); foot('🌟 ' + pr, false, `<button class="primary green" data-do="next">Tovább! ➜</button>`);
  const say = q.fin && q.sk !== 'pair' ? q.fin : [pr]; setTimeout(() => { if (S.done && view === 'play') A.say(!S.bad && Math.random() < .3 && q.fin ? [pr, ...say] : say); }, 420);
  const f = $('foot'); if (f && f.getBoundingClientRect().bottom > innerHeight) f.scrollIntoView({behavior: 'smooth', block: 'end'});
}
function wrong(o) {
  S.bad++; A.fx('bad');
  if (S.bad === 1) { play.miss++; if (!q.again) play.first++; const k = `${q.topic || play.t}:${q.u}`; P.weak[k] = Math.min(4, (P.weak[k] || 0) + 1); save(); if (!play.exam && !q.again && play.redo < 3) { play.redo++; play.qs.push({...q, again: true}); } }
  /* Nem elég annyi, hogy „nem jó”: megmondjuk, mire koppintott, és újra elhangzik a kérdés. */
  const hint = S.bad >= (play.easy || (q.k === 'pick' && q.o.length === 2) ? 1 : 2), m = any(D.RETRY), name = o ? L.nameOf(q, o) : []; foot(hint ? '💡 Segítek!' : '💛 ' + m, true); const my = S; setTimeout(() => { if (my !== S || S.done) return; if (hint) A.say([...name, U.hint]); else if (name.length) ask(false, name); else A.say(m); }, 350); return hint;
}
const shake = b => { if (b) { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); } };
const Q = s => scr.querySelector(s), QA = s => [...scr.querySelectorAll(s)];
function pick(b) { if (S.done || b.disabled) return; const i = Number(b.dataset.i); if (i === q.a) { b.classList.remove('hint'); b.classList.add('ok'); QA('.choice').forEach(x => { x.disabled = true; }); if (q.cut) toast('👏 ' + q.cut); good(); } else { b.classList.add('no'); b.disabled = true; shake(b); if (wrong(q.o[i])) Q(`.choice[data-i="${q.a}"]`).classList.add('hint'); } }
function slots() { QA('.slot').forEach((s, i) => { const k = S.sel[i]; s.textContent = k === undefined ? '' : q.tiles[k]; s.classList.toggle('f', k !== undefined); s.classList.toggle('at', !!q.ghost && i === S.sel.length); }); QA('.tile').forEach((t, i) => { t.classList.toggle('used', S.sel.includes(i)); t.classList.remove('hint'); }); }
function hintTile() { const need = q.a[S.sel.length], t = QA('.tile').find((x, i) => q.tiles[i] === need && !S.sel.includes(i)); if (t) t.classList.add('hint'); }
function tile(b) {
  const i = Number(b.dataset.i); if (S.done || S.lock || S.sel.includes(i) || S.sel.length >= q.a.length) return;
  if (q.ghost && q.tiles[i] !== q.a[S.sel.length]) { shake(b); wrong(); if (S.bad >= 2) hintTile(); return; }   // mintánál rögtön jelez, nem csak a végén
  S.sel.push(i); slots(); A.fx('place'); const nm = L.tileClip(q, q.tiles[i]); if (nm && S.sel.length < q.a.length) A.say(nm); if (S.bad >= 2 && S.sel.length < q.a.length) hintTile();
  if (S.sel.length < q.a.length) return;
  if (S.sel.every((k, j) => q.tiles[k] === q.a[j])) { QA('.tile').forEach(x => { x.disabled = true; }); return good(); }
  const hint = wrong(); QA('.slot').forEach(shake); S.lock = true; const my = S;
  setTimeout(() => { if (my !== S) return; S.lock = false; let n = 0; while (n < q.a.length && q.tiles[S.sel[n]] === q.a[n]) n++; S.sel = S.sel.slice(0, n); slots(); if (hint) hintTile(); }, 950);   // a jó eleje megmarad
}
function undo(b) { if (S.done || S.lock) return; const i = Number(b.dataset.i); if (i < S.sel.length) { S.sel.splice(i); slots(); A.fx('tap'); if (S.bad >= 2) hintTile(); } }
function pair(b) {
  if (S.done || b.classList.contains('ok')) return; const side = b.dataset.side, o = q.p[b.dataset.k][side]; const prev = S.left;
  if (!prev || prev.dataset.side === side) { if (prev) prev.classList.remove('sel'); S.left = prev === b ? null : b; if (S.left) { b.classList.add('sel'); A.fx('tap'); if (o.s) A.say(o.s); } return; }
  S.left = null; prev.classList.remove('sel');
  if (prev.dataset.k === b.dataset.k) { [prev, b].forEach(x => { x.classList.add('ok'); x.disabled = true; }); A.fx('pair'); if (++S.ok === q.p.length) good(); else if (o.s) A.say(o.s); } else { [prev, b].forEach(shake); wrong(); }
}
function key(k) { if (S.done) return; const e = $('entry'); if (S.ghost) { S.ghost = false; e.classList.remove('ghost'); }
  if (k === 'x') S.typed = S.typed.slice(0, -1); else if (k === 'ok') { if (!S.typed) return; if (Number(S.typed) === q.a) { good(); return; } shake(e); S.typed = ''; if (wrong()) { e.textContent = q.a; e.classList.add('ghost'); S.ghost = true; return; } } else if (S.typed.length < 4) { S.typed = (S.typed === '0' ? '' : S.typed) + k; A.fx('tap'); }
  e.textContent = S.typed || '?'; }
function count(b) { if (b.classList.contains('hit') || b.classList.contains('gone')) return; S.tap++; b.classList.add('hit'); b.dataset.n = S.tap; if (q.k === 'tap' && S.tap === q.a) return good(); if (S.tap <= 20) A.say(L.num(S.tap)); }

/* ===== Betű, szám átrajzolása ujjal =====
   A jel halványan látszik, az ujj csak a jelen belül fest; ha a nagy része kész, magától befejeződik. */
let ink = null;
function traceInit() {
  const c = $('trace'), W = c.width, x = c.getContext('2d', {willReadFrequently: true}), font = n => `900 ${n}px "Trebuchet MS", "Arial Rounded MT Bold", Nunito, system-ui, sans-serif`; let fs = 560, m;
  do { fs -= 20; x.font = font(fs); m = x.measureText(q.ch); } while (fs > 120 && (m.width > W * .86 || m.actualBoundingBoxAscent + m.actualBoundingBoxDescent > W * .86));
  x.fillStyle = '#d9d5f7'; x.fillText(q.ch, (W - m.width) / 2, (W + m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
  const px = x.getImageData(0, 0, W, W).data, dots = []; for (let j = 6; j < W; j += 12) for (let i = 6; i < W; i += 12) if (px[(j * W + i) * 4 + 3] > 128) dots.push([i, j]);
  ink = {c, x, dots, n: dots.length, last: null, my: S}; const f = $('finger'), [a, b] = dots[0] || [300, 300]; f.style.left = a / W * 100 + '%'; f.style.top = b / W * 100 + '%';
  const at = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * W]; };
  c.onpointerdown = e => { e.preventDefault(); try { c.setPointerCapture(e.pointerId); } catch (er) {} ink.last = null; f.hidden = true; stroke(at(e)); };
  c.onpointermove = e => { if (e.buttons || e.pressure || e.pointerType === 'touch') stroke(at(e)); };
  c.onpointerup = c.onpointercancel = () => { if (ink) ink.last = null; };
  setTimeout(() => { if (ink && ink.my === S && !S.done) foot('', false, '<button class="secondary" data-do="next">➜</button>'); }, 15000);   // ha valakinek nem megy, akkor sem akad el
}
function stroke(p) {
  if (!ink || S.done || ink.my !== S) return; const {x, last} = ink, a = last || p, R = 46; x.globalCompositeOperation = 'source-atop'; x.strokeStyle = '#7a6be0'; x.lineWidth = R * 2; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(p[0] + .01, p[1]); x.stroke(); ink.last = p;
  const dx = p[0] - a[0], dy = p[1] - a[1], q2 = dx * dx + dy * dy || 1; ink.dots = ink.dots.filter(([i, j]) => { const t = clamp(((i - a[0]) * dx + (j - a[1]) * dy) / q2, 0, 1); return Math.hypot(i - a[0] - t * dx, j - a[1] - t * dy) > R; });
  if (ink.dots.length <= ink.n * .14) { x.fillStyle = '#49bf8a'; x.fillRect(0, 0, 600, 600); ink.c.classList.add('ok'); good(); }
}

/* ===== Szint vége ===== */
let bag = null;
function win() {
  const {t, n, miss} = play, st = miss === 0 ? 3 : miss <= 2 ? 2 : 1, old = Number(P.st[t][n - 1] || 0), first = n >= P.lv[t], u = Math.floor((n - 1) / 20), unitEnd = first && n % 20 === 0;
  if (first && !play.easy && play.first >= 2 && play.first * 2 >= play.base) return again(t, n);
  if (P.easy[t]) delete P.easy[t];
  let a = P.st[t]; if (a.length < n) a = a.padEnd(n, '0'); P.st[t] = a.slice(0, n - 1) + Math.max(st, old) + a.slice(n);
  if (first) P.lv[t] = n + 1; P.stars += st;
  if (P.last !== today()) { P.streak = P.last === today(-1) ? P.streak + 1 : 1; P.last = today(); }
  const d = day(); d.n++; let g = first ? (n % 5 === 0 ? 3 : 1) : st === 3 && old < 3 ? 1 : 0, daily = false; if (d.n >= 3 && !d.got) { d.got = true; daily = true; g += 2; }
  const abc = first && t === 'letters' && n === ABC; P.gifts += g; save(); bag = {g, sure: unitEnd ? 1 : 0};
  show('win', `<section class="game-shell"><div class="panel"><div class="win-stars" aria-label="${st} csillag">${[1, 2, 3].map(i => `<span class="${i <= st ? 'on' : ''}" style="animation-delay:${i * .25}s">⭐</span>`).join('')}</div><h1 class="win-title">${st === 3 ? 'Tökéletes!' : st === 2 ? 'Nagyszerű!' : 'Megcsináltad!'}</h1>${abc ? '<p class="feedback">🔤 Minden betűt ismersz! Kinyílt a Szókirakó! 🧸</p>' : ''}${daily ? '<p class="feedback">🐾 Kész a mai küldetés!</p>' : ''}${unitEnd ? `<p class="feedback">${n === L.LEVELS ? '👑 Te vagy a sziget bajnoka!' : '🏁 Végigértél: ' + TP[t].units[u][0]}</p>` : ''}
  <div class="gifts" id="gifts">${Array.from({length: g}, (_, i) => `<button class="giftbox" data-do="gift" style="animation-delay:${i * .13}s" aria-label="Ajándékdoboz">🎁</button>`).join('')}</div>
  <div class="foot" id="after">${g ? '' : after()}</div></div></section>`);
  if (abc) confetti(90); else if (st > 1) confetti(st === 3 ? 60 : 30); A.fx('win'); [1, 2, 3].slice(0, st).forEach(i => setTimeout(() => A.fx('star', .3), i * 250 + 150));
  const talk = [abc ? U.abcDone : n === L.LEVELS && first ? U.topicDone : unitEnd ? U.unitDone : st === 3 ? U.perfect : U.levelDone, daily ? U.daily : '', g === 1 ? U.chest : g === 3 ? U.chests : '']; setTimeout(() => { if (view === 'win' && !(bag && bag.touched)) A.say(talk); }, 1500);
}
/* A feladatok legalább fele elsőre nem ment: nem megyünk tovább, hanem könnyítve újra. */
function again(t, n) {
  P.easy[t] = n; P.stars++; save(); bag = null; A.fx('page');
  show('again', `<section class="game-shell"><div class="panel"><div class="again-fox">${fox()}</div><h1 class="win-title">Még egyszer, segítek!</h1><div class="foot"><button class="primary green" data-do="play" data-t="${t}" data-n="${n}">🔁 Gyerünk! ➜</button><button class="secondary" data-do="map" data-t="${t}">🗺️ Térkép</button></div></div></section>`);
  setTimeout(() => { if (view === 'again') A.say(U.again); }, 500);
}
function after() {
  const t = nextTopic(), {t: ct, n} = play, more = n < L.LEVELS && !need(ct, n + 1);
  return `<button class="primary green" data-do="play" data-t="${t}" data-n="${clamp(P.lv[t], 1, L.LEVELS)}">${TP[t].emoji} Tovább! ➜</button><div class="modes" style="margin:8px 0 0">${more && t !== ct ? `<button class="secondary" data-do="play" data-t="${ct}" data-n="${n + 1}">${TP[ct].emoji} ${n + 1}. szint</button>` : ''}<button class="secondary" data-do="map" data-t="${ct}">🗺️ Térkép</button><button class="secondary" data-do="album">📒 Album</button></div>`;
}
/* Doboznyitás: a győzelemnél és az albumban is ez fut. */
function gift(b) {
  if (b.disabled || !P.gifts) return; b.disabled = true; P.gifts--; if (bag) bag.touched = true; const r = drawSticker(bag && bag.sure-- > 0); save(); A.fx(r.up ? 'shiny' : 'gift'); confetti(24);
  const box = document.createElement('div'); box.innerHTML = stickerHtml(r.w, 'new', `data-do="sticker" data-w="${r.w.w}"`); const s = box.firstChild; if (r.isNew) s.insertAdjacentHTML('beforeend', '<span class="new-tag">ÚJ!</span>'); b.replaceWith(s);
  const talk = [r.isNew ? U.newSticker : r.up === 2 ? U.rainbow : r.up === 1 ? U.shiny : U.dupSticker, r.w.w]; setTimeout(() => A.say(r.page >= 0 ? [...talk, U.pageDone] : talk), 650);
  if (r.page >= 0) setTimeout(() => pageReward(r.page), 1500);
  if (!scr.querySelector('.giftbox')) { if ($('after')) $('after').innerHTML = after(); else if (view === 'album') setTimeout(() => { if (view === 'album' && !Q('.giftbox')) album(ALBUM.findIndex(g => g.words.includes(r.w)), false, true); }, 3800); }
}
function pageReward(i) { A.fx('page'); confetti(70); const e = WEAR[i][0]; modal.hidden = false; modal.innerHTML = `<section class="box c" role="dialog" aria-modal="true" aria-label="Kész egy oldal"><h2>Betelt egy oldal! ${ALBUM[i].icon}</h2><div class="pic">${e}</div><p>${ALBUM[i].name}: mind a 12 matrica megvan!</p><button class="primary green" data-do="wear" data-i="${i}" data-close="1">🦊 Rudi felveszi!</button></section>`; }
function examEnd() {
  const {t, u, miss} = play, ok = miss <= 1; if (ok) { P.lv[t] = Math.max(P.lv[t], u * 20 + 1); P.gifts += 1; save(); bag = {g: 1, sure: 1}; confetti(50); A.fx('win'); } else A.fx('bad');
  show('win', `<section class="game-shell"><div class="panel"><div class="pic">${ok ? '⏩' : '💪'}</div><h1 class="win-title">${ok ? 'Sikerült az ugrás!' : 'Gyakoroljunk még!'}</h1><div class="gifts">${ok ? '<button class="giftbox" data-do="gift" aria-label="Ajándékdoboz">🎁</button>' : ''}</div><div class="foot"><button class="primary green" data-do="map" data-t="${t}">🗺️ Tovább ➜</button></div></div></section>`);
  setTimeout(() => A.say(ok ? U.jumpOk : U.jumpNo), 900);
}

/* ===== Album, jelenetek, ruhatár ===== */
let tab = 0, scene = 0, sel = null;
const modes = m => `<div class="modes">${[['album', '📒 Matricák'], ['scene', '🎨 Jelenet'], ['closet', '🦊 Öltöztető']].map(([d, n]) => `<button class="secondary ${m === d ? 'on' : ''}" data-do="${d}">${n}</button>`).join('')}</div>`;
const head = c => `<div class="game-head"><button class="back" data-do="home" aria-label="Vissza a kezdőlapra">🏝️ Vissza</button><span class="chip">${c}</span></div>`;
function album(i = tab, talk, quiet) {
  if (!quiet) A.stop(); play = null; tab = clamp(i, 0, ALBUM.length - 1); const g = ALBUM[tab], n = g.words.filter(x => own(x.w)).length; bag = null;
  show('album', `<section class="game-shell">${head(`📒 ${owned()} / ${TOTAL}`)}${modes('album')}<div class="panel">${P.gifts ? `<div class="gifts">${Array.from({length: Math.min(3, P.gifts)}, () => '<button class="giftbox" data-do="gift" aria-label="Ajándékdoboz">🎁</button>').join('')}</div>` : ''}<div class="tabs">${ALBUM.map((x, j) => `<button class="tab ${j === tab ? 'on' : ''}" data-do="tab" data-i="${j}" aria-label="${x.name}">${x.icon}${P.pages.includes(j) ? '<span class="ok">✅</span>' : ''}</button>`).join('')}</div>
  <h1 class="unit-name">${g.name} · ${n}/12</h1><div class="album" style="background:${g.bg}">${g.words.map(w => stickerHtml(w, '', `data-do="sticker" data-w="${w.w}"`)).join('')}</div><p class="unit-no">${n < 12 ? `Még ${12 - n} matrica, és ajándékot kap Rudi: ❓` : `Kész! Rudi dísze: ${WEAR[tab][0]}`}</p></div></section>`);
  const on = Q('.tab.on'); if (on) on.scrollIntoView({block: 'nearest', inline: 'center'}); if (quiet) return; if (talk) A.say(P.gifts ? U.chest : U.album); else A.say(g.name);
}
const SCENES = [
 {n: 'Rét', i: '🌼', at: 0, s: '<rect width="400" height="300" fill="#bfe9ff"/><circle cx="335" cy="55" r="27" fill="#ffe27a"/><path d="M0 175Q90 120 200 168T400 150V300H0Z" fill="#a9df8b"/><path d="M0 220Q130 180 250 222T400 208V300H0Z" fill="#83cc6c"/><g fill="#fff"><ellipse cx="85" cy="58" rx="42" ry="15"/><ellipse cx="108" cy="47" rx="25" ry="16"/><ellipse cx="230" cy="80" rx="34" ry="11"/></g>'},
 {n: 'Tenger', i: '🌊', at: 10, s: '<rect width="400" height="300" fill="#58b7e6"/><rect width="400" height="60" fill="#cdf0ff"/><path d="M0 60Q25 48 50 60T100 60 150 60 200 60 250 60 300 60 350 60 400 60V90H0Z" fill="#7fd0f2"/><path d="M0 262Q100 236 210 262T400 250V300H0Z" fill="#f2dc9b"/><g fill="none" stroke="#2f9e70" stroke-width="7" stroke-linecap="round"><path d="M45 268Q30 235 48 205T44 160"/><path d="M350 262Q368 232 350 205"/></g><g fill="#fff" opacity=".5"><circle cx="200" cy="140" r="6"/><circle cx="212" cy="118" r="4"/><circle cx="300" cy="170" r="7"/></g>'},
 {n: 'Vár', i: '🏰', at: 25, s: '<rect width="400" height="300" fill="#ffd9e8"/><path d="M0 215Q200 160 400 215V300H0Z" fill="#a5da8c"/><g fill="#c5b8ee" stroke="#8f7fd0" stroke-width="3"><rect x="130" y="110" width="140" height="115"/><rect x="100" y="80" width="42" height="145"/><rect x="258" y="80" width="42" height="145"/><path d="M95 82L121 36L147 82ZM253 82L279 36L305 82Z" fill="#f08bab"/><path d="M178 225V182A22 22 0 0 1 222 182V225Z" fill="#8a5a35"/></g><circle cx="60" cy="50" r="22" fill="#ffe27a"/>'},
 {n: 'Űr', i: '🚀', at: 50, s: `<rect width="400" height="300" fill="#1f2350"/>${Array.from({length: 46}, (_, i) => `<circle cx="${(i * 97) % 400}" cy="${(i * 61) % 235}" r="${1 + i % 3 * .7}" fill="#fff" opacity="${.5 + i % 5 / 10}"/>`).join('')}<circle cx="320" cy="72" r="36" fill="#f0a35e"/><ellipse cx="320" cy="72" rx="60" ry="11" fill="none" stroke="#ffe0a8" stroke-width="5"/><path d="M0 258Q200 212 400 258V300H0Z" fill="#a9adc9"/><g fill="#8b90b2"><ellipse cx="90" cy="268" rx="27" ry="7"/><ellipse cx="260" cy="258" rx="20" ry="5"/></g>`},
 {n: 'Tél', i: '⛄', at: 90, s: `<rect width="400" height="300" fill="#b9dcf5"/><path d="M0 190L70 95L130 175L210 75L300 180L350 130L400 185V300H0Z" fill="#dcecf8"/><path d="M0 212Q120 180 230 214T400 200V300H0Z" fill="#fff"/><g fill="#4c9d78"><path d="M50 228L74 158L98 228ZM330 226L352 164L374 226Z"/></g>${Array.from({length: 26}, (_, i) => `<circle cx="${(i * 71) % 400}" cy="${(i * 43) % 220}" r="3" fill="#fff"/>`).join('')}`},
 {n: 'Város', i: '🏙️', at: 140, s: `<rect width="400" height="300" fill="#ffe7c2"/>${[[10, 100, '#8fb5ea'], [80, 65, '#f0a1a8'], [150, 115, '#a7d9a4'], [220, 50, '#c0a9ea'], [295, 95, '#f5c76d'], [350, 120, '#8fd0d6']].map(([x, y, c]) => `<rect x="${x}" y="${y}" width="58" height="${235 - y}" fill="${c}"/>` + Array.from({length: 6}, (_, k) => `<rect x="${x + 10 + k % 2 * 24}" y="${y + 13 + Math.floor(k / 2) * 27}" width="14" height="16" fill="#fff8dc"/>`).join('')).join('')}<rect y="232" width="400" height="68" fill="#747e92"/><g fill="#fff"><rect x="20" y="263" width="50" height="6"/><rect x="120" y="263" width="50" height="6"/><rect x="220" y="263" width="50" height="6"/><rect x="320" y="263" width="50" height="6"/></g>`}
];
const items = () => P.scenes[scene] = Array.isArray(P.scenes[scene]) ? P.scenes[scene] : [];
function sceneView(i = scene, talk = true) {
  A.stop(); play = null; scene = i; sel = null; const have = ALL.filter(x => own(x.w)), n = have.length;
  show('scene', `<section class="game-shell">${head(`🎨 ${SCENES[scene].n}`)}${modes('scene')}<div class="panel"><div class="tabs">${SCENES.map((s, j) => `<button class="tab ${j === scene ? 'on' : ''}" data-do="${n >= s.at ? 'setscene' : 'scenelock'}" data-i="${j}" aria-label="${s.n}">${n >= s.at ? s.i : '🔒'}</button>`).join('')}</div><div class="stage" id="stage"></div>
  <div class="tools"><button class="icon-btn" data-do="big" aria-label="Nagyobb">➕</button><button class="icon-btn" data-do="small" aria-label="Kisebb">➖</button><button class="icon-btn" data-do="flip" aria-label="Megfordítás">↔️</button><button class="icon-btn" data-do="bin" aria-label="Törlés">🗑️</button></div>
  <div class="strip">${n ? have.map(w => `<button data-do="put" data-w="${w.w}" aria-label="${w.w}">${w.e}</button>`).join('') : '<p class="unit-no" style="margin:auto">Játssz egy szintet, és megkapod az első matricád!</p>'}</div></div></section>`); stage(); if (talk) A.say(U.scene);
}
function stage() { const s = $('stage'); if (s) s.innerHTML = `<svg viewBox="0 0 400 300" preserveAspectRatio="none" aria-hidden="true">${SCENES[scene].s}</svg>` + items().map((o, i) => D.BY[o.w] ? `<span class="st ${o.f ? 'fl' : ''} ${i === sel ? 'sel' : ''}" data-i="${i}" style="left:${o.x}%;top:${o.y}%;--z:${o.z}">${D.BY[o.w].e}</span>` : '').join(''); }
let drag = null;
scr.addEventListener('pointerdown', e => { const s = e.target.closest('.st'); if (!s) { if (e.target.closest('#stage')) { sel = null; stage(); } return; } e.preventDefault(); sel = Number(s.dataset.i); QA('.st').forEach(x => x.classList.toggle('sel', x === s)); drag = {s, r: $('stage').getBoundingClientRect(), moved: false, x: e.clientX, y: e.clientY}; });
window.addEventListener('pointermove', e => { if (!drag) return; if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) return; drag.moved = true; const o = items()[sel], r = drag.r; o.x = Math.round(clamp((e.clientX - r.left) / r.width * 100, 2, 98) * 10) / 10; o.y = Math.round(clamp((e.clientY - r.top) / r.height * 100, 3, 97) * 10) / 10; drag.s.style.left = o.x + '%'; drag.s.style.top = o.y + '%'; });
['pointerup', 'pointercancel'].forEach(n => window.addEventListener(n, () => { if (!drag) return; if (!drag.moved && items()[sel]) A.say(items()[sel].w); else A.fx('place'); drag = null; save(); }));
function put(w) { const a = items(); if (a.length >= 40) { toast('Tele van a kép! Törölj egyet a 🗑️ gombbal.'); return; } a.push({w, x: 25 + rnd(50), y: 35 + rnd(45), z: 1, f: 0}); sel = a.length - 1; stage(); save(); A.fx('place'); A.say(w); }
function edit(k) { const a = items(), o = a[sel]; if (!o) { toast('Előbb koppints egy matricára a képen!'); return; } if (k === 'bin') { a.splice(sel, 1); sel = null; } else if (k === 'flip') o.f = o.f ? 0 : 1; else o.z = clamp(Math.round((o.z + (k === 'big' ? .25 : -.25)) * 100) / 100, .5, 2.5); stage(); save(); A.fx('tap'); }
function closet(talk) { A.stop(); play = null; show('closet', `<section class="game-shell">${head(`🦊 ${P.pages.length} / 20`)}${modes('closet')}<div class="panel"><div style="max-width:250px;margin:auto">${fox()}</div><div class="wardrobe">${WEAR.map(([e, s], i) => P.pages.includes(i) ? `<button class="${P.wear[s] === i ? 'on' : ''}" data-do="wear" data-i="${i}" aria-label="${ALBUM[i].name} dísze">${e}</button>` : `<button data-do="wearlock" data-i="${i}" aria-label="Zárolt dísz"><span class="lock">${e}</span></button>`).join('')}</div><p class="unit-no">Minden teli matricaoldal új díszt ad Rudinak.</p></div></section>`); if (talk) A.say(U.wear); }

/* ===== Szülőknek ===== */
function closeModal() { modal.hidden = true; modal.innerHTML = ''; }
function gate() { const a = 6 + rnd(4), b = 6 + rnd(4), o = [a * b, a * b + b, a * b - a, a * b + 3].sort(() => Math.random() - .5); modal.hidden = false; modal.innerHTML = `<section class="box c" role="dialog" aria-modal="true" aria-label="Szülői kapu"><h2>👨‍👩‍👧 Csak felnőtteknek</h2><p>Mennyi ${a} · ${b}?</p><div class="modes">${[...new Set(o)].map(x => `<button class="secondary" data-do="gate" data-ok="${x === a * b ? 1 : ''}">${x}</button>`).join('')}</div><button class="pbtn" data-do="close">Bezárás</button></section>`; }
function parent() {
  modal.hidden = false; const weak = Object.entries(P.weak).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k]) => { const [t, u] = k.split(':'); return TP[t] && TP[t].units[u] ? `${TP[t].emoji} ${TP[t].units[u][0]}` : ''; }).filter(Boolean);
  modal.innerHTML = `<section class="box" role="dialog" aria-modal="true" aria-label="Szülői beállítások"><div class="game-head" style="margin:0"><h2>👨‍👩‍👧 Szülőknek</h2><button class="icon-btn" data-do="close" aria-label="Bezárás">✕</button></div>
  <div class="stats">${IDS.map(t => `<div class="stat"><b>${P.lv[t] - 1}</b>${TP[t].emoji} ${TP[t].name}</div>`).join('')}<div class="stat"><b>${P.solved}</b>✅ feladat</div><div class="stat"><b>${owned()}/${TOTAL}</b>📒 matrica</div><div class="stat"><b>${streak()}</b>🔥 nap</div></div>
  <p>${weak.length ? 'Ezt érdemes még gyakorolni: <b>' + weak.join(', ') + '</b>. A játék magától is visszahozza.' : 'A hibázott feladatokat a játék később magától visszahozza.'}</p>
  <div class="row"><span>🔊 Hang</span><button class="pbtn" data-do="testsound">Hang kipróbálása</button></div><p id="soundInfo" hidden></p>
  <div class="row"><label for="slow">🐢 Lassabb beszéd</label><input type="checkbox" id="slow" ${P.slow ? 'checked' : ''}></div>
  <div class="row"><span>⏩ Kezdő szint</span><span><select id="lvT" aria-label="Téma">${IDS.map(t => `<option value="${t}">${TP[t].name}</option>`).join('')}</select> <input type="number" id="lvN" min="1" max="1000" value="${clamp(P.lv.count, 1, 1000)}" aria-label="Szint"> <button class="pbtn" data-do="setlevel">Beállítás</button></span></div><p>Az 1. szint a nulláról tanít: egyetlen betűt vagy számot sem kell hozzá ismerni. A Betűerdő 1–160. szintje az ábécé, a 161.-től jönnek a szótagok és az olvasás. A Szókirakó csak az ábécé után nyílik ki. Ha a gyerek már minden betűt ismer, állítsd a Betűerdőt a 161. szintre.</p>
  <div class="row"><span>✈️ Játék internet nélkül</span><button class="pbtn" data-do="offline" id="off">Hangok letöltése</button></div>
  <div class="row"><span>💾 Haladás</span><span><button class="pbtn" data-do="export">Mentés fájlba</button> <button class="pbtn" data-do="import">Betöltés</button></span></div>
  <button class="pbtn danger" data-do="reset">Haladás törlése</button><p>A haladás csak ezen az eszközön, ebben a böngészőben tárolódik. Telefoncsere előtt mentsd fájlba. Nincs reklám, fiók vagy követés.</p></section>`;
  $('slow').onchange = e => { P.slow = e.target.checked; A.rate = P.slow ? .82 : 1; save(); A.say(U.test); };
  $('lvT').onchange = e => { $('lvN').value = clamp(P.lv[e.target.value], 1, 1000); };
}
async function testSound() { const i = $('soundInfo'); i.hidden = false; i.textContent = 'Figyelj…'; const ok = await A.say(U.test, true); if ($('soundInfo')) $('soundInfo').textContent = ok ? '✅ A hang lejátszása sikerült. Ha mégsem hallasz semmit, nézd meg az eszköz hangerejét, a némító kapcsolót és a csatlakoztatott fülhallgatót.' : `❌ A lejátszás nem sikerült (${A.lastError || 'ismeretlen ok'}). Töltsd újra az oldalt, és ellenőrizd az internetet.`; }
async function offline() { const b = $('off'); if (!('serviceWorker' in navigator) || !navigator.serviceWorker.controller) { b.textContent = 'Csak a weboldalról működik'; return; } b.disabled = true; const bad = await A.downloadAll((d, n) => { if ($('off')) $('off').textContent = `${d} / ${n}`; }); if ($('off')) { $('off').textContent = bad ? `Hiányzik: ${bad}, próbáld újra` : '✅ Kész'; $('off').disabled = !bad; } }
function exportP() { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(P)], {type: 'application/json'})); a.download = `kalandsziget-${today()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
function importP() { const f = document.createElement('input'); f.type = 'file'; f.accept = '.json,application/json'; f.onchange = async () => { try { const p = JSON.parse(await f.files[0].text()); if (p.v !== 2 || !p.lv) throw 0; P = tidy(p); save(); closeModal(); home(); toast('💾 Betöltve!'); } catch (e) { toast('Ez nem KalandSziget-mentés.'); } }; f.click(); }

/* ===== Kattintások ===== */
const DO = {
  home, hello: () => A.say(P.solved ? U.welcome : U.hello, true), map: b => { const t = b.dataset.t; if (P.lv[t] < 2 && need(t, 1)) lockTalk(t, 1, b); else map(t); }, unit: b => map(mapAt.t, Number(b.dataset.u)), locked: b => { shake(b); A.say(U.locked); }, play: b => { const t = b.dataset.t, n = Number(b.dataset.n); if (need(t, n)) lockTalk(t, n, b); else start(t, n); }, jump: b => { const t = b.dataset.t, u = Number(b.dataset.u); if (need(t, u * 20)) lockTalk(t, u * 20, b); else exam(t, u); }, quit: () => map(play.t, Math.floor((Math.min(play.n, L.LEVELS) - 1) / 20), true),
  mute: () => { A.toggle(); if (A.on) A.say(U.soundOn); toast(A.on ? '🔊 Hang bekapcsolva' : '🔇 Hang kikapcsolva'); }, repeat: () => ask(true), help: () => A.say(q.help, true), ear: b => A.say(b.dataset.s, true),
  pick, tile, undo, pair, key: b => key(b.dataset.n), count, next: () => { A.fx('whoosh', .25); play.i++; go(); }, gift,
  album: () => album(tab, true), tab: b => album(Number(b.dataset.i)), sticker: b => { const w = b.dataset.w; A.say(own(w) ? w : U.missing); }, scene: () => sceneView(), setscene: b => sceneView(Number(b.dataset.i), false), scenelock: b => { shake(b); toast(`🔒 Ehhez ${SCENES[b.dataset.i].at} matrica kell.`); A.say(U.missing); }, put: b => put(b.dataset.w), big: () => edit('big'), small: () => edit('small'), flip: () => edit('flip'), bin: () => edit('bin'), closet: () => closet(true),
  wear: b => { const i = Number(b.dataset.i), s = WEAR[i][1]; if (P.wear[s] === i && !b.dataset.close) delete P.wear[s]; else P.wear[s] = i; save(); A.fx('shiny'); if (b.dataset.close) closeModal(); if (view === 'closet') closet(false); }, wearlock: b => { shake(b); toast(`🔒 Töltsd meg ezt az oldalt: ${ALBUM[b.dataset.i].icon} ${ALBUM[b.dataset.i].name}`); },
  parent: gate, close: closeModal, gate: b => { if (b.dataset.ok) parent(); else closeModal(); }, testsound: testSound, offline, export: exportP, import: importP,
  setlevel: () => { const t = $('lvT').value, n = clamp(Math.floor(Number($('lvN').value)) || 1, 1, 1000); P.lv[t] = n; save(); closeModal(); toast(`${TP[t].emoji} ${TP[t].name}: ${n}. szint`); if (view === 'home') home(); else map(t); },
  reset: () => { if (confirm('Biztosan törlöd az összes csillagot, matricát és szintet?')) { P = fresh(); save(); closeModal(); home(); } }
};
document.addEventListener('click', e => { if (e.target === modal) return closeModal(); const b = e.target.closest('[data-do]'); if (b && !b.disabled && DO[b.dataset.do]) DO[b.dataset.do](b); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !modal.hidden) closeModal(); else if (view === 'play' && q && q.k === 'key' && !S.done && modal.hidden) { if (/^\d$/.test(e.key)) key(e.key); else if (e.key === 'Backspace') key('x'); else if (e.key === 'Enter' && !e.target.closest('button')) key('ok'); } });

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
A.rate = P.slow ? .82 : 1; A.preloadFx(['good', 'bad', 'tap', 'place', 'pair', 'win', 'gift', 'star', 'whoosh', 'shiny', 'page']);
home();
/* Az automatikus végigjátszó teszthez (tools/play.py), a játékhoz nem kell. */
window.__kaland = {need, nextTopic, get P() { return P; }, get q() { return q; }, get S() { return S; }, get play() { return play; }, get view() { return view; }, start, exam, map, home, album, set: p => { P = tidy({...P, ...p}); save(); }};
})();
