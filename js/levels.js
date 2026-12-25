/* KalandSziget – szintgenerátor. Ugyanaz a (téma, szint, változat) mindig ugyanazokat a feladatokat adja,
   ezért minden szint előre ellenőrizhető és minden elhangzó mondathoz van hangfájl. */
(function (root) {
'use strict';
const D = root.KD || require('./data.js');
const LEVELS = 1000, PER_UNIT = 20, VARIANTS = 3;

/* ===== Véletlen, de megismételhető ===== */
function rng(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  const f = () => { h = (h + 0x6D2B79F5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const r = {f, int: (a, b) => a + Math.floor(f() * (b - a + 1)), pick: a => a[Math.floor(f() * a.length)], ch: p => f() < p,
    shuffle: a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }};
  r.sample = (a, n) => r.shuffle(a).slice(0, n);
  return r;
}

/* ===== Magyar számnevek ===== */
const ONES = ['nulla','egy','kettő','három','négy','öt','hat','hét','nyolc','kilenc'];
const TENS = ['','tizen','huszon','harminc','negyven','ötven','hatvan','hetven','nyolcvan','kilencven'];
function num(n) {
  if (n < 10) return ONES[n];
  if (n === 10) return 'tíz';
  if (n === 20) return 'húsz';
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? ONES[n % 10] : '');
  if (n === 1000) return 'ezer';
  const h = Math.floor(n / 100), rest = n % 100;
  return (h === 1 ? '' : h === 2 ? 'két' : ONES[h]) + 'száz' + (rest ? num(rest) : '');
}
const numA = n => num(n).replace(/kettő$/, 'két');            // jelzőként: két alma, tizenkét alma
const TIMES = ['','egyszer','kétszer','háromszor','négyszer','ötször','hatszor','hétszer','nyolcszor','kilencszer','tízszer'];
const WITH = ['','eggyel','kettővel','hárommal','néggyel','öttel','hattal','héttel','nyolccal','kilenccel','tízzel'];
const cap = s => s[0].toUpperCase() + s.slice(1);
const vowel = c => 'aáeéiíoóöőuúüű'.includes(c);
const az = name => (vowel(name[0]) ? 'az ' : 'a ') + name;

/* ===== Betűk, szótagok ===== */
const tok = w => w.match(/dzs|cs|dz|gy|ly|ny|sz|ty|zs|./g);
function syll(w) {
  const t = tok(w), v = t.map((c, i) => vowel(c) ? i : -1).filter(i => i >= 0), out = [];
  let start = 0;
  for (let k = 0; k < v.length - 1; k++) { const gap = v[k + 1] - v[k] - 1, cut = gap === 0 ? v[k + 1] : v[k + 1] - 1; out.push(t.slice(start, cut).join('')); start = cut; }
  out.push(t.slice(start).join(''));
  return out;
}
const len = w => tok(w).length;
const nSyl = w => tok(w).filter(vowel).length;
const LONG = {a:'á',á:'a',e:'é',é:'e',i:'í',í:'i',o:'ó',ó:'o',ö:'ő',ő:'ö',u:'ú',ú:'u',ü:'ű',ű:'ü'};
const NEAR = {s:'sz',sz:'s',z:'zs',zs:'z',c:'cs',cs:'c',b:'p',p:'b',d:'t',t:'d',g:'k',k:'g',gy:'ty',ty:'gy',ny:'n',n:'m',m:'n',v:'f',f:'v',r:'l',l:'r',h:'k',j:'l',ly:'l'};
function mutants(r, w, n, vowelsOnly) {
  const t = tok(w), out = new Set();
  for (let g = 0; g < 200 && out.size < n; g++) {
    const i = r.int(0, t.length - 1), c = t[i], x = t.slice();
    if (LONG[c] && (vowelsOnly || r.ch(.6))) x[i] = LONG[c]; else if ((!vowelsOnly || g > 80) && NEAR[c]) x[i] = NEAR[c]; else continue;
    if (out.size && r.ch(.35)) { const j = r.int(0, t.length - 1); if (LONG[x[j]] && j !== i) x[j] = LONG[x[j]]; }
    const m = x.join('');
    if (m !== w && !D.BY[m]) out.add(m);
  }
  return [...out];
}
/* Képek, amelyek egymás mellett félreérthetők lennének (pl. virág és rózsa) – sosem kerülnek egy kérdésbe. */
const CONF = {};
`madár:sas,papagáj,kacsa,hattyú,páva,csibe,pingvin,bagoly,kakas,tyúk,flamingó,pulyka;hal:cápa,delfin,bálna;virág:tulipán,rózsa,napraforgó;tűz:gyertya,vulkán;eső:felhő,esernyő,víz,villám;hó:hóember,jég;hegy:vulkán,sziget;hajó:csónak,vitorlás;fa:fenyő,pálma;ház:iskola,kórház,bolt,posta,vár,gyár,bank;maci:medve,panda,koala;medve:panda,koala;tenger:víz,sziget,tó,hajó;tó:víz,sziget;herceg:hercegnő;hercegnő:korona;autó:dzsip,taxi,kamion;orvos:tudós,kórház,mentő;csibe:tyúk,kakas;tyúk:kakas,tojás;lepke:hernyó,méh;út:híd;űrhajó:űrhajós,űrlény,repülő;űrhajós:űrlény;vonat:villamos,busz;villamos:busz;dinoszaurusz:sárkány,krokodil;esernyő:ház,sátor,vár;csiga:teknős;ceruza:toll,ecset;könyv:füzet;jég:víz;sapka:kalap;cipő:csizma,szandál;lámpa:gyertya,nap;hold:csillag,nap,lámpa;kupa:érem;kutya:farkas;farkas:róka;macska:tigris;tintahal:polip;homár:rák;torony:vár;süti:muffin,torta;bárány:kecske;sátor:cirkusz;mókus:egér,vidra;borz:mosómedve;sellő:hercegnő,hal;tündér:lepke;óra:naptár;tenger:kagyló;földgömb:térkép;nyúl:kenguru;majom:gorilla;ruha:kabát;kenyér:szendvics,kifli;szakács:leves;rendőr:kamion;tűzoltó:tűz;énekes:mikrofon;festő:festék;pilóta:repülő;ágy:baba;baba:kisfiú`.split(';').forEach(x => { const [a, b] = x.split(':'); b.split(',').forEach(y => { (CONF[a] = CONF[a] || new Set()).add(y); (CONF[y] = CONF[y] || new Set()).add(a); }); });
const far = o => x => x !== o && x.w !== o.w && !(CONF[o.w] && CONF[o.w].has(x.w));
const RUDE = /fos|fas|szar|szop|pöc|kúr|kur|kak|pis|fasz|pic|gec|buz|bug|hug|seg|csöc|bas|bász|pin|her|mel|far|tök|cic/;

/* ===== Mit tanult már a gyerek? =====
   Aki még egy betűt sem ismer, annak előbb MEGMUTATJUK, és csak utána kérdezzük.
   Minden új betű, számjegy és forma egy leckével érkezik az egység megadott helyén (AT),
   a feladatok pedig csak olyat kérhetnek, ami az adott szintig már szerepelt leckében. */
const AT = (u, k) => u === 0 && k > 1 ? [0, 1, 5, 10, 15].slice(0, k) : {1: [0], 2: [0, 8], 3: [0, 6, 12], 5: [0, 4, 8, 12, 16]}[k];
const taught = (units, n) => { const u = Math.floor((n - 1) / PER_UNIT), pos = (n - 1) % PER_UNIT, out = []; units.forEach((x, i) => { if (x[3] && i <= u) x[3].nw.forEach((l, k) => { if (i < u || AT(i, x[3].nw.length)[k] <= pos) out.push(l); }); }); return out; };

/* ===== Feladatépítők ===== */
const oKey = o => o.t !== undefined ? 't' + o.t : o.e !== undefined ? 'e' + o.e : o.g ? 'g' + o.g : o.c ? 'c' + o.c : o.sh ? 's' + o.sh : 'k' + o.col;
function pick(r, q, right, wrong, n, fixed) {
  const seen = new Set([oKey(right)]), w = [];
  for (const x of wrong) { const k = oKey(x); if (!seen.has(k)) { seen.add(k); w.push(x); if (w.length === n - 1) break; } }
  const o = fixed ? fixed : r.shuffle([right, ...w]);
  return {k: 'pick', ...q, o, a: o.findIndex(x => oKey(x) === oKey(right))};
}
const T = (t, s) => s ? {t: String(t), s} : {t: String(t)};
const Ts = t => ({t: String(t), s: String(t)});
const E = w => ({e: w.e, w: w.w});
/* Közeli rossz számok */
function nearNums(r, n, lo, hi) {
  const c = [n - 1, n + 1, n - 2, n + 2];
  if (hi > 20) c.push(n + 10, n - 10);
  if (n > 10 && n < 100) c.push((n % 10) * 10 + Math.floor(n / 10));
  if (n >= 100) c.push(n + 100, n - 100, n + 5, n - 5);
  const good = r.shuffle([...new Set(c)].filter(x => x !== n && x >= Math.max(0, lo) && x <= hi && Number.isInteger(x)));
  for (let d = 3; good.length < 5 && d < 40; d++) [n - d, n + d].forEach(x => { if (x >= 0 && x <= Math.max(hi, 5) && !good.includes(x)) good.push(x); });
  return good.map(x => T(x));
}
const ans = (r, c, q, n, lo, hi) => c.kp && r.ch(c.kp) ? {k: 'key', ...q, a: n} : pick(r, q, T(n), nearNums(r, n, lo, hi), c.opts);
/* A felső határ az egységen belül fokozatosan nő. */
const grow = (lo, hi, p) => Math.max(Math.min(hi, lo + 2), Math.round(lo + (hi - lo) * (.45 + .55 * p)));

/* ===== SZÁMORSZÁG ===== */
const top = (c, hi) => Math.min(hi, c.max);                    // csak már tanult számjegy lehet a válasz
const few = c => Math.min(3, c.opts);
const cnt = (lo, hi) => (r, c) => { const H = top(c, hi), l = Math.min(lo, H), [w, e] = r.pick(D.COUNTABLE), n = r.int(l, Math.min(H, grow(l, H, c.p))), h = `Hány ${w} van a képen?`; return {...ans(r, c, {h, say: [h], v: {t: 'objs', e, n}, fin: [num(n)]}, n, 1, c.max > 10 ? hi + 1 : Math.max(2, H)), sk: 'cnt'}; };
const hearN = (lo0, hi0, st = 1) => (r, c) => { const hi = st > 1 ? hi0 : top(c, hi0), lo = Math.min(lo0, hi), n = Math.round(r.int(lo, Math.min(hi, grow(lo, hi, c.p))) / st) * st || st; const key = c.kp && r.ch(c.kp); const h = key ? 'Írd be a számot, amit hallasz!' : 'Melyik számot hallod?'; const q = {h, say: [h, num(n)], ear: 1, sk: 'hearN'}; return key ? {k: 'key', ...q, a: n} : pick(r, q, T(n), st > 1 ? r.shuffle([n - st, n + st, n + 2 * st, n - 2 * st, n + 5 * st, n - 5 * st].filter(x => x > 0 && x <= Math.max(hi, 5 * st))).map(x => T(x)) : nearNums(r, n, c.max > 10 ? 0 : 1, Math.max(2, hi)), c.opts); };
const grp = (lo0, hi0) => (r, c) => { const hi = Math.min(hi0, Math.max(2, c.max)), lo = Math.min(lo0, hi), [, e] = r.pick(D.COUNTABLE), n = r.int(lo, Math.min(hi, grow(lo, hi, c.p))); return pick(r, {h: `Melyik képen van ${n}?`, say: ['Melyik képen van ennyi?', num(n)], sk: 'grp'}, {g: [e, n]}, (c.n <= 40 ? r.shuffle([n + 2, n - 2, n + 3]) : r.shuffle([n - 1, n + 1, n + 2, n - 2, n + 3])).filter(x => x > 0 && x <= 12).map(x => ({g: [e, x]})), few(c)); };
const most = (lo, hi) => (r, c) => { const [, e] = r.pick(D.COUNTABLE), big = r.ch(.6), ns = (() => { const all = Array.from({length: Math.min(12, hi) - lo + 1}, (_, i) => lo + i); for (let g = 0; ; g++) { const x = r.sample(all, few(c)), y = x.slice().sort((p, q) => p - q); if (c.n > 60 || g > 60 || y.every((v, i) => !i || v - y[i - 1] > 1)) return x; } })(), a = big ? Math.max(...ns) : Math.min(...ns), h = big ? 'Hol van a legtöbb?' : 'Hol van a legkevesebb?'; return pick(r, {h, say: [h], sk: 'most'}, {g: [e, a]}, ns.map(x => ({g: [e, x]})), few(c)); };
const maxN = (lo, hi) => (r, c) => { const big = r.ch(.55), set = new Set(); while (set.size < c.opts) set.add(r.int(lo, hi)); const ns = [...set], a = big ? Math.max(...ns) : Math.min(...ns), h = big ? 'Melyik a legnagyobb szám?' : 'Melyik a legkisebb szám?'; return pick(r, {h, say: [h], fin: [num(a)], sk: 'maxN'}, T(a), ns.map(x => T(x)), c.opts); };
const nextN = (lo, hi0) => (r, c) => { const hi = top(c, hi0), n = r.int(lo, hi - 1), after = r.ch(.6), a = after ? n + 1 : n, m = after ? n : n + 1, h = after ? 'Melyik szám jön ez után?' : 'Melyik szám van ez előtt?'; return ans(r, c, {h, say: [h, num(m)], v: {t: 'seq', a: after ? [m, '?'] : ['?', m]}, fin: [num(a)], sk: 'nextN'}, a, c.max > 10 ? 0 : 1, c.max > 10 ? hi + 2 : hi); };
const between = (lo, hi0) => (r, c) => { const hi = top(c, hi0), n = r.int(lo + 1, hi - 1), h = 'Melyik szám hiányzik a sorból?'; return ans(r, c, {h, say: [h], v: {t: 'seq', a: [n - 1, '?', n + 1]}, fin: [num(n)], sk: 'between'}, n, c.max > 10 ? 0 : 1, c.max > 10 ? hi + 2 : hi); };
const miss = (st, lo, hi, L = 4) => (r, c) => { const s0 = st > 1 ? r.int(Math.ceil(lo / st), Math.max(Math.ceil(lo / st), Math.floor((hi - st * (L - 1)) / st))) * st : r.int(lo, Math.max(lo, hi - L + 1)), a = Array.from({length: L}, (_, i) => s0 + i * st), i = c.p < .4 ? L - 1 : r.int(1, L - 1), n = a[i], h = 'Melyik szám hiányzik a sorból?'; a[i] = '?'; const q = {h, say: [h], v: {t: 'seq', a}, fin: [num(n)], sk: 'miss' + st}; return c.kp && r.ch(c.kp) ? {k: 'key', ...q, a: n} : pick(r, q, T(n), r.shuffle([n + 1, n - 1, n + st, n + 2, n + 2 * st, n + 3, n - 3, n + 4, n + 5, n - 5].filter(x => x > 0 && !a.includes(x))).map(x => T(x)), c.opts); };
const ord = (k, lo, hi) => (r, c) => { const desc = c.p > .4 && r.ch(.35), set = new Set(); while (set.size < k) set.add(r.int(lo, hi)); const a = [...set].sort((x, y) => desc ? y - x : x - y).map(String), h = desc ? 'Rakd sorba! A legnagyobbal kezdd!' : 'Rakd sorba! A legkisebbel kezdd!'; let tl = r.shuffle(a); if (tl.join() === a.join()) tl = a.slice().reverse(); return {k: 'build', h, say: [h], tiles: tl, a, sep: ' ', wide: 1, sk: 'ord'}; };
const cmp = (lo, hi) => (r, c) => { const a = r.int(lo, hi), b = r.ch(.15) ? a : r.ch(.5) ? Math.min(hi, Math.max(lo, a + r.pick([-2, -1, 1, 2, 10, -10]))) : r.int(lo, hi), s = a < b ? '<' : a > b ? '>' : '=', h = 'Kisebb, nagyobb, vagy egyenlő?'; return {...pick(r, {h, say: [h], v: {t: 'expr', s: `${a} ? ${b}`}, sk: 'cmp'}, T(s), [], 3, [T('<'), T('='), T('>')])}; };
const blocks = (lo, hi) => (r, c) => { const n = r.int(lo, hi), h = 'Mennyi ez? Számold a tízeseket és az egyeseket!'; return ans(r, c, {h, say: [h], v: {t: 'blk', n}, fin: [num(n)], sk: 'blocks'}, n, 1, hi + 10); };
const parity = (lo, hi) => (r, c) => { const even = r.ch(.5), h = even ? 'Melyik szám páros?' : 'Melyik szám páratlan?', ok = [], no = []; for (let g = 0; g < 60; g++) { const x = r.int(lo, hi); (x % 2 === (even ? 0 : 1) ? ok : no).push(x); } return pick(r, {h, say: [h], fin: [num(ok[0])], sk: 'parity'}, T(ok[0]), no.map(x => T(x)), c.opts); };
const place = (lo, hi) => (r, c) => { const n = r.int(lo, hi), ds = String(n).split('').map(Number), i = r.int(0, ds.length - 1), nm = ['egyes', 'tízes', 'százas'][ds.length - 1 - i], h = `Hány ${nm} van ebben a számban?`; return pick(r, {h, say: [h], v: {t: 'big', s: String(n)}, fin: [num(ds[i])], sk: 'place'}, T(ds[i]), r.shuffle([...ds, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).map(x => T(x)), c.opts); };
const round10 = (lo, hi) => (r, c) => { let n = r.int(lo, hi); if (n % 10 === 0) n += r.int(1, 9); const a = Math.round(n / 10) * 10, h = 'Kerekítsd tízesre!'; return pick(r, {h, say: [h, num(n)], v: {t: 'big', s: String(n)}, fin: [num(a)], sk: 'round10'}, T(a), [Math.floor(n / 10) * 10, Math.ceil(n / 10) * 10, a + 20, a - 20, a + 10, a - 10].filter(x => x >= 0).map(x => T(x)), c.opts); };
const timeTxt = (h, m) => { const nx = h % 12 + 1; return m === 0 ? numA(h) + ' óra' : (m === 30 ? 'fél ' : m === 15 ? 'negyed ' : 'háromnegyed ') + num(nx); };
const clock = ms => (r, c) => { const h0 = r.int(1, 12), m = r.pick(ms), t = timeTxt(h0, m), others = []; for (let g = 0; g < 30; g++) others.push([r.int(1, 12), r.pick(ms)]); if (ms.length > 1) others.unshift([h0, r.pick(ms)], [h0 % 12 + 1, m]); if (r.ch(.5)) { const h = 'Mennyi az idő?'; return pick(r, {h, say: [h], v: {t: 'clock', h: h0, m}, fin: [t], sk: 'clock'}, Ts(t), others.map(x => Ts(timeTxt(...x))), 3); } return pick(r, {h: `Melyik óra mutatja: ${t}?`, say: ['Melyik óra mutatja ezt az időt?', t], sk: 'clock2'}, {c: [h0, m]}, others.map(x => ({c: x})), 3); };
const coins = (set, k, max) => (r, c) => { let a; do { a = Array.from({length: r.int(2, k)}, () => r.pick(set)); } while (a.reduce((x, y) => x + y) > max); a.sort((x, y) => y - x); const s = a.reduce((x, y) => x + y), st = Math.min(...set), h = 'Hány forint van itt?'; const q = {h, say: [h], v: {t: 'coins', a}, fin: [num(s)], sk: 'coins'}; return pick(r, q, T(s), r.shuffle([s + st, s - st, s + 2 * st, s + 10, s - 10, s + 3 * st].filter(x => x > 0)).map(x => T(x)), c.opts); };
const SHAPES = {kör: ['kört', 0], négyzet: ['négyzetet', 4], háromszög: ['háromszöget', 3], téglalap: ['téglalapot', 4], hatszög: ['hatszöget', 6], ötszög: ['ötszöget', 5]};
const shape = k => (r, c) => { const all = Object.keys(SHAPES).slice(0, k), ks = c.shapes ? all.filter(x => c.shapes.includes(x)) : all; if (c.u >= 8 && c.p > .3 && r.ch(.45)) { const s = r.pick(ks.slice(1)), h = 'Hány sarka van?'; return pick(r, {h, say: [h], v: {t: 'shape', s, col: r.int(0, 5)}, fin: [num(SHAPES[s][1])], sk: 'corner'}, T(SHAPES[s][1]), r.shuffle([2, 3, 4, 5, 6, 7]).map(x => T(x)), c.opts); } const s = r.pick(ks), h = `Keresd meg a ${SHAPES[s][0]}!`; return pick(r, {h, say: [h], sk: 'shape'}, {sh: s, col: r.int(0, 5)}, r.shuffle(Object.keys(SHAPES).slice(0, Math.max(3, k))).map(x => ({sh: x, col: r.int(0, 5)})), c.opts); };
const pattern = L => (r, c) => { const [A, B, C] = r.sample(D.COUNTABLE.map(x => x[1]), 3), m = r.pick(c.p < .4 ? [[A, B]] : [[A, B], [A, A, B], [A, B, B], [A, B, C]]), a = Array.from({length: L}, (_, i) => m[i % m.length]), n = m[L % m.length], h = 'Mi jön ezután a sorban?'; return pick(r, {h, say: [h], v: {t: 'seq', a: [...a, '?']}, sk: 'pattern'}, {e: n}, [A, B, C, ...r.sample(D.COUNTABLE.map(x => x[1]), 4)].map(e => ({e})), few(c)); };
const pairN = (lo, hi0) => (r, c) => { const hi = top(c, hi0), ns = r.sample(Array.from({length: hi - lo + 1}, (_, i) => lo + i), Math.min(c.n <= 100 ? 3 : 4, hi - lo + 1)), h = 'Keresd meg a párokat!'; return {k: 'pair', h, say: [h], p: ns.map(n => [T(n, num(n)), {g: [r.pick(D.COUNTABLE)[1], n]}]), sk: 'pairN'}; };

/* --- Kezdőknek: lecke, átrajzolás, közös számolás, „ugyanilyen” --- */
const lessonD = d => d ? {k: 'lesson', h: 'Új szám!', say: [`Ez ${az(DNAME[d])} szám.`, `${cap(numA(d))} alma.`], l: String(d), v: {t: 'objs', e: '🍎', n: d}, sk: 'lesson'} : {k: 'lesson', h: 'Új szám!', say: ['Ez a nulla.', 'A nulla azt jelenti, hogy nincs semmi.'], l: '0', e: '🧺', sk: 'lesson'};
const DNAME = ['nulla', 'egyes', 'kettes', 'hármas', 'négyes', 'ötös', 'hatos', 'hetes', 'nyolcas', 'kilences', 'tízes'];
const TRACE = 'Rajzold át az ujjaddal!';
const traceD = d => ({k: 'trace', h: TRACE, say: [TRACE, num(d)], l: String(d), ch: String(d), fin: [num(d)], sk: 'trace'});
const trD = () => (r, c) => traceD(r.int(1, top(c, 10)));
const tapOf = (n, w, e) => { const h = 'Koppints mindegyikre, és számoljuk meg!'; return {k: 'tap', h, say: [h], v: {t: 'objs', e, n}, a: n, fin: [num(n)], sk: 'tap'}; };
const tapN = (lo, hi) => (r, c) => { const H = top(c, hi), [w, e] = r.pick(D.COUNTABLE); return tapOf(r.int(Math.min(lo, H), H), w, e); };
const sameD = (hi, lo = 1) => (r, c) => { const n = r.int(lo, top(c, hi)), h = 'Keresd meg ugyanezt a számot!'; return pick(r, {h, say: [h], v: {t: 'big', s: String(n)}, fin: [num(n)], sk: 'sameD'}, T(n), r.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).map(x => T(x)), c.opts); };
const sameN = (lo, hi) => (r, c) => { const [a, b] = r.sample(D.COUNTABLE.map(x => x[1]), 2), n = r.int(lo, hi), h = 'Melyik képen van ugyanennyi?'; return pick(r, {h, say: [h], v: {t: 'objs', e: a, n}, fin: [num(n)], sk: 'sameN'}, {g: [b, n]}, r.shuffle(c.n <= 40 ? [n + 2, n - 2, n + 3] : [n - 1, n + 1, n + 2, n - 2]).filter(x => x > 0).map(x => ({g: [b, x]})), few(c)); };
const lessonS = s => ({k: 'lesson', h: 'Új forma!', say: [`Ez egy ${s}.`], l: s, v: {t: 'shape', s, col: Object.keys(SHAPES).indexOf(s)}, sk: 'lesson'});

const COUNT_UNITS = [
 ['Három kis alma','🍎',[tapN(1,3),grp(1,3),sameD(3),hearN(1,3),cnt(1,3)],{nw:[1,2,3]}],
 ['Öt ujjam van','✋',[tapN(2,5),grp(1,5),hearN(1,5),cnt(1,5),trD()],{nw:[4,5]}],
 ['Számok hangja','👂',[hearN(1,5),shape(3),cnt(2,5),most(1,5),shape(3)],{nw:['kör','négyzet','háromszög'],S:1}],
 ['Több vagy kevesebb','⚖️',[most(1,6),cnt(2,5),pattern(3),pairN(1,5)]],
 ['Hetes csapat','🐞',[cnt(3,7),hearN(1,7),most(2,8),pattern(4)],{nw:[6,7]}],
 ['Szomszéd számok','🏘️',[nextN(1,7),hearN(2,7),cnt(4,7),between(1,7),tapN(4,7)]],
 ['Tízig számolok','🔟',[cnt(5,10),grp(3,10),pairN(3,10),hearN(4,10)],{nw:[8,9,10]}],
 ['Tízes toborzó','📣',[hearN(1,10),maxN(1,10),cnt(6,10),pairN(4,10)],{nw:[0]}],
 ['Formák földje','🔺',[shape(4),shape(6),pattern(5),maxN(1,10)],{nw:['téglalap','hatszög','ötszög'],S:1}],
 ['Sorakozó!','🚶',[ord(3,1,10),nextN(1,10),shape(5),hearN(3,10)]],
 ['Hiányzó számok','🕳️',[miss(1,1,10),between(1,10),ord(3,1,10),maxN(1,10)]],
 ['Krokodilszáj','🐊',[cmp(1,10),maxN(1,10),miss(1,1,10),most(5,12)]],
 ['Előre, hátra','↔️',[nextN(1,11),between(1,11),cmp(1,10),ord(4,1,10)]],
 ['Tízen túl','🚀',[cnt(8,14),blocks(8,15),hearN(5,14),nextN(5,14)]],
 ['Tizenöt lépés','👣',[cnt(10,15),hearN(8,16),blocks(10,16),miss(1,6,16)]],
 ['Húszas hegy','⛰️',[hearN(10,20),blocks(10,20),cnt(12,18),maxN(8,20)]],
 ['Húszas szomszédok','🏡',[nextN(9,20),between(9,20),hearN(11,20),ord(3,8,20)]],
 ['Tízesek, egyesek','🧱',[blocks(11,20),place(11,20),cmp(8,20),hearN(11,20)]],
 ['Hosszú sorok','🐛',[ord(4,1,20),miss(1,8,20,5),nextN(10,20),maxN(5,20)]],
 ['Húszas mester','🥇',[miss(1,5,20,5),cmp(5,20),ord(4,5,20),cnt(14,20)]],
 ['Kukucs, óra!','🕐',[clock([0]),hearN(10,20),miss(1,10,20,5),blocks(11,20)]],
 ['Páros, páratlan','👯',[parity(1,10),parity(1,20),clock([0]),ord(4,5,20)]],
 ['Kettesével','🦘',[miss(2,2,20),parity(2,20),miss(2,2,20,5),clock([0])]],
 ['Tízesek tánca','💃',[hearN(10,100,10),miss(10,10,100),blocks(10,30),parity(5,25)]],
 ['Tízesével ugrunk','🦗',[miss(10,10,100,5),hearN(10,100,10),blocks(15,40),ord(3,10,50)]],
 ['Kockatornyok','🗼',[blocks(20,50),place(20,50),hearN(20,40),miss(2,10,30,5)]],
 ['Ötvenig hallom','🎧',[hearN(20,50),nextN(20,50),blocks(25,50),maxN(20,50)]],
 ['Ötvenes ösvény','🛤️',[nextN(20,50),between(20,50),ord(4,15,50),hearN(25,50)]],
 ['Forintok','🪙',[coins([5,10],3,30),coins([5,10,20],3,50),cmp(20,50),blocks(30,50)]],
 ['Nagy krokodil','🐊',[cmp(20,60),maxN(20,60),coins([5,10,20],4,60),parity(20,50)]],
 ['Ötösével','🖐️',[miss(5,5,50),miss(5,5,100,5),coins([5,10,20],4,70),nextN(30,60)]],
 ['Magas tornyok','🏙️',[blocks(40,100),place(40,99),miss(5,20,100,5),cmp(30,80)]],
 ['Százig hallom','🔔',[hearN(50,100),nextN(50,100),blocks(50,99),ord(4,30,90)]],
 ['Százas szomszédok','🏘️',[between(50,100),nextN(60,100),hearN(60,100),maxN(50,100)]],
 ['Fél óra','🕧',[clock([30]),clock([0,30]),nextN(60,100),place(20,99)]],
 ['Rendet rakunk','🧹',[ord(4,10,100),ord(5,10,100),clock([0,30]),between(40,100)]],
 ['Tízes ház','🏢',[place(11,99),blocks(60,99),ord(5,20,100),cmp(50,100)]],
 ['Százas mérleg','⚖️',[cmp(40,100),maxN(40,100),place(30,99),miss(5,30,100,5)]],
 ['Páros százas','🎭',[parity(20,100),miss(2,30,90,5),cmp(60,100),clock([0,30])]],
 ['Kerekítünk','⭕',[round10(11,50),round10(20,95),parity(50,100),ord(5,40,100)]],
 ['Negyed óra','🕒',[clock([15]),clock([0,15,30]),round10(30,95),miss(10,5,100,5)]],
 ['Kispersely','🐷',[coins([10,20,50],3,150),coins([10,20,50,100],3,200),clock([0,15,30]),round10(40,95)]],
 ['Hármasával, négyesével','🐾',[miss(3,3,36),miss(4,4,48),coins([10,20,50,100],4,250),ord(5,50,100)]],
 ['Százasok','💯',[hearN(100,1000,100),miss(100,100,1000),miss(3,3,45,5),miss(4,4,60,5)]],
 ['Száz fölött','🎈',[hearN(100,200,5),nextN(100,150),miss(10,100,250),cmp(90,200)]],
 ['Ötszázig','🏔️',[hearN(100,500,5),place(101,500),ord(4,100,300),miss(50,50,500)]],
 ['Százas ház','🏛️',[place(101,999),hearN(200,700,5),cmp(100,500),miss(100,100,1000,5)]],
 ['Ezerig rendezünk','📚',[ord(5,100,999),cmp(200,999),maxN(200,999),place(200,999)]],
 ['Háromnegyed','🕘',[clock([45]),clock([0,15,30,45]),hearN(300,1000,5),round10(50,95)]],
 ['Számbajnok','🏆',[clock([0,15,30,45]),ord(5,100,999),place(101,999),miss(50,100,1000,5),hearN(100,1000,5),cmp(300,999),coins([20,50,100,200],4,600)]]
];

/* ===== MATEKVARÁZS ===== */
const sayAdd = (a, b) => a <= 20 && b <= 20 ? [`Mennyi ${num(a)} meg ${num(b)}?`] : [`Mennyi ${num(a)},`, `meg ${num(b)}?`];
const saySub = (a, b) => a <= 20 && b <= 20 ? [`Mennyi ${num(a)} mínusz ${num(b)}?`] : [`Mennyi ${num(a)},`, `mínusz ${num(b)}?`];
const mq = (r, c, s, say, n, hi, v) => ans(r, c, {h: 'Mennyi az eredmény?', say, v: v || {t: 'expr', s: s + ' = ?'}, fin: [num(n)]}, n, c.max > 10 ? 0 : 1, hi);
const add = (lo0, hi0, pic) => (r, c) => { const hi = Math.max(2, top(c, hi0)), lo = Math.min(Math.max(2, lo0), hi), n = r.int(lo, Math.min(hi, grow(lo, hi, c.p))), a = r.int(1, n - 1), b = n - a, e = r.pick(D.COUNTABLE)[1]; return {...mq(r, c, `${a} + ${b}`, sayAdd(a, b), n, hi, pic ? {t: 'sum', e, a, b, s: `${a} + ${b} = ?`} : 0), sk: 'add'}; };
const sub = (lo0, hi0, pic) => (r, c) => { const hi = Math.max(2, top(c, hi0)), lo = Math.min(Math.max(2, lo0), hi), a = r.int(lo, Math.min(hi, grow(lo, hi, c.p))), b = r.int(1, c.max <= 10 ? a - 1 : c.p < .5 ? Math.max(1, Math.ceil(a / 2)) : a), e = r.pick(D.COUNTABLE)[1]; return {...mq(r, c, `${a} − ${b}`, saySub(a, b), a - b, hi, pic ? {t: 'take', e, a, b, s: `${a} − ${b} = ?`} : 0), sk: 'sub'}; };
/* Kezdőknek: a válasz is kép, számjegy nem kell hozzá. */
const addP = (lo, hi) => (r, c) => { const n = r.int(lo, grow(lo, hi, c.p)), a = r.int(1, n - 1), e = r.pick(D.COUNTABLE)[1]; return pick(r, {h: 'Mennyi lesz együtt?', say: ['Mennyi lesz együtt?', sayAdd(a, n - a)[0]], v: {t: 'sum', e, a, b: n - a, s: c.n > 20 ? `${a} + ${n - a} = ?` : ''}, fin: [num(n)], sk: 'addP'}, {g: [e, n]}, r.shuffle(c.n <= 20 ? [n + 2, n + 3, n - 2] : [n + 1, n - 1, n + 2]).filter(x => x > 0).map(x => ({g: [e, x]})), few(c)); };
const subP = (lo, hi) => (r, c) => { const a = r.int(lo, grow(lo, hi, c.p)), b = r.int(1, a - 1), n = a - b, e = r.pick(D.COUNTABLE)[1]; return pick(r, {h: 'Mennyi marad?', say: ['Mennyi marad?', saySub(a, b)[0]], v: {t: 'take', e, a, b, s: `${a} − ${b} = ?`}, fin: [num(n)], sk: 'subP'}, {g: [e, n]}, r.shuffle([n + 1, n - 1, n + 2]).filter(x => x > 0).map(x => ({g: [e, x]})), few(c)); };
const lessonM = s => s === '+' ? {k: 'lesson', h: 'Így rakjuk össze!', say: ['Egy alma meg egy alma, az két alma.', 'Ha azt mondom: meg, akkor összerakjuk őket.'], l: '+', v: {t: 'sum', e: '🍎', a: 1, b: 1, s: '1 + 1 = 2'}, sk: 'lesson'} : {k: 'lesson', h: 'Így veszünk el!', say: ['Volt három lufi. Egy elszállt. Maradt két lufi.', 'Ha azt mondom: mínusz, akkor elveszünk belőle.'], l: '−', v: {t: 'take', e: '🎈', a: 3, b: 1, s: '3 − 1 = 2'}, sk: 'lesson'};
/* a és b feltétel szerint (átvitel, kétjegyű stb.) */
const addIf = (A, B, ok) => (r, c) => { let a, b, g = 0; do { a = r.int(...A); b = r.int(...B); } while (!ok(a, b) && ++g < 500); return {...mq(r, c, `${a} + ${b}`, sayAdd(a, b), a + b, 1000), sk: 'addIf'}; };
const subIf = (A, B, ok) => (r, c) => { let a, b, g = 0; do { a = r.int(...A); b = r.int(...B); } while ((!ok(a, b) || a < b) && ++g < 500); return {...mq(r, c, `${a} − ${b}`, saySub(a, b), a - b, 1000), sk: 'subIf'}; };
const by10 = (f, k) => (r, c) => { const q = r.int(2, 10), a = r.int(1, q - 1); const [x, y, n, s, say] = f > 0 ? [a * k, (q - a) * k, q * k, '+', sayAdd] : [q * k, a * k, (q - a) * k, '−', saySub]; return pick(r, {h: 'Mennyi az eredmény?', say: say(x, y), v: {t: 'expr', s: `${x} ${s} ${y} = ?`}, fin: [num(n)], sk: 'by' + k}, T(n), r.shuffle([n + k, n - k, n + 2 * k, n - 2 * k].filter(z => z >= 0 && z <= 10 * k)).map(z => T(z)), c.opts); };
const dbl = hi => (r, c) => { const a = r.int(1, hi); return {...mq(r, c, `${a} + ${a}`, sayAdd(a, a), 2 * a, 2 * hi, a <= 5 ? {t: 'sum', e: r.pick(D.COUNTABLE)[1], a, b: a, s: `${a} + ${a} = ?`} : 0), sk: 'dbl'}; };
const gap = (lo, hi) => (r, c) => { const n = r.int(Math.max(3, lo), hi), x = r.int(1, n - 1), minus = c.p > .5 && r.ch(.35), h = 'Melyik szám hiányzik?'; return ans(r, c, {h, say: [h], v: {t: 'expr', s: minus ? `${n} − ? = ${n - x}` : r.ch(.5) ? `${n - x} + ? = ${n}` : `? + ${n - x} = ${n}`}, fin: [num(x)], sk: 'gap'}, x, 0, hi); };
const bond10 = () => (r, c) => { const a = r.int(1, 9), h = 'Mennyi hiányzik a tízhez?'; return ans(r, c, {h, say: [h], v: {t: 'frame', n: a, s: `${a} + ? = 10`}, fin: [num(10 - a)], sk: 'bond10'}, 10 - a, 0, 10); };
const add3 = hi => (r, c) => { const n = r.int(4, hi), a = r.int(1, n - 2), b = r.int(1, n - a - 1), h = 'Add össze mind a hármat!'; return ans(r, c, {h, say: [h], v: {t: 'expr', s: `${a} + ${b} + ${n - a - b} = ?`}, fin: [num(n)], sk: 'add3'}, n, 0, hi + 2); };
const tf = hi => (r, c) => { const plus = r.ch(.6), n = r.int(3, hi), a = r.int(1, n - 1), good = r.ch(.5), res = plus ? n : n - a, sh = good ? res : Math.max(0, res + r.pick([-2, -1, 1, 2])), ok = sh === res, h = 'Igaz, vagy hamis?'; return pick(r, {h, say: [h], v: {t: 'expr', s: plus ? `${a} + ${n - a} = ${sh}` : `${n} − ${a} = ${sh}`}, sk: 'tf'}, Ts(ok ? 'Igaz' : 'Hamis'), [], 2, [Ts('Igaz'), Ts('Hamis')]); };
const cmpx = hi => (r, c) => { const a = r.int(1, Math.floor(hi / 2)), b = r.int(1, Math.floor(hi / 2)), n = r.ch(.3) ? a + b : r.int(Math.max(1, a + b - 4), a + b + 4), s = a + b < n ? '<' : a + b > n ? '>' : '=', h = 'Kisebb, nagyobb, vagy egyenlő?'; return pick(r, {h, say: [h], v: {t: 'expr', s: `${a} + ${b} ? ${n}`}, sk: 'cmpx'}, T(s), [], 3, [T('<'), T('='), T('>')]); };
const which = hi => (r, c) => { const n = r.int(4, hi), mk = m => { if (r.ch(.5) || m >= hi) { const a = r.int(1, Math.max(1, m - 1)); return `${a} + ${m - a}`; } const b = r.int(1, Math.max(1, hi - m)); return `${m + b} − ${b}`; }; return pick(r, {h: `Melyiknek az eredménye ${n}?`, say: ['Melyiknek ennyi az eredménye?', num(n)], sk: 'which'}, T(mk(n)), r.shuffle([n - 1, n + 1, n - 2, n + 2]).filter(x => x > 1).map(x => T(mk(x))), c.opts); };
const table = ks => (r, c) => { const b = r.pick(ks), a = r.int(1, 10), arr = c.p < .5 && a * b <= 30; return ans(r, c, {h: 'Mennyi az eredmény?', say: [`Mennyi ${TIMES[a]} ${num(b)}?`], v: arr ? {t: 'arr', a, b, e: r.pick(D.COUNTABLE)[1], s: `${a} · ${b} = ?`} : {t: 'expr', s: `${a} · ${b} = ?`}, fin: [num(a * b)], sk: 'table'}, a * b, 0, 100); };
const divi = ks => (r, c) => { const b = r.pick(ks), q = r.int(1, 10); return ans(r, c, {h: 'Mennyi az eredmény?', say: [`Mennyi ${num(b * q)} osztva ${WITH[b]}?`], v: {t: 'expr', s: `${b * q} : ${b} = ?`}, fin: [num(q)], sk: 'divi'}, q, 0, 10); };
const tgap = ks => (r, c) => { const b = r.pick(ks), a = r.int(2, 10), h = 'Melyik szám hiányzik?'; return ans(r, c, {h, say: [h], v: {t: 'expr', s: r.ch(.5) ? `? · ${b} = ${a * b}` : `${b} · ? = ${a * b}`}, fin: [num(a)], sk: 'tgap'}, a, 0, 10); };
const wp = (kinds, hi) => (r, c) => { const k = r.pick(kinds), p = r.pick(D.PROBLEMS[k]); let a, b, n;
  if (k === 'add') { n = r.int(3, hi); a = r.int(1, n - 1); b = n - a; } else if (k === 'sub') { a = r.int(3, hi); b = r.int(1, a - 1); n = a - b; }
  else if (k === 'mul') { a = r.int(2, 6); b = r.int(2, hi); n = a * b; } else { b = r.int(2, 6); n = r.int(2, hi); a = n * b; }
  if (hi > 20 && (k === 'add' || k === 'sub')) { a = r.int(3, 9) * 10; b = r.int(1, k === 'sub' ? a / 10 - 1 : 10 - a / 10 || 1) * 10; if (k === 'add' && a + b > 100) b = 10; n = k === 'add' ? a + b : a - b; }
  const f = x => cap(x.replace('{a}', numA(a)).replace('{b}', numA(b))), d = x => x.replace('{a}', a).replace('{b}', b), s = p.slice(0, 3);
  return ans(r, c, {h: s[2], say: s.map(f), v: {t: 'prob', e: p[3], s: s.slice(0, 2).map(d)}, fin: [num(n)], sk: 'wp' + k}, n, 0, 100); };
const mix2 = () => (r, c) => { const a = r.int(2, 6), b = r.int(2, 6), d = r.int(1, 10), minus = r.ch(.4) && a * b > d, n = minus ? a * b - d : a * b + d, h = 'Előbb szorozz, utána számolj tovább!'; return ans(r, c, {h, say: [h], v: {t: 'expr', s: `${a} · ${b} ${minus ? '−' : '+'} ${d} = ?`}, fin: [num(n)], sk: 'mix2'}, n, 0, 60); };
const u = x => x % 10;
const MATH_UNITS = [
 ['Első varázslat','🪄',[addP(2,3),sameN(1,3),most(1,5),addP(2,4),grp(1,3)],{nw:['+']}],
 ['Összebújó almák','🍎',[addP(2,5),add(2,3,1),sameN(1,5),add(2,4,1)]],
 ['Elszálló lufik','🎈',[subP(2,4),subP(2,5),add(2,5,1),most(1,6)],{nw:['−']}],
 ['Meg és mínusz','➕',[add(2,5,1),sub(2,5,1),addP(3,5),cnt(2,5)]],
 ['Hatos kocka','🎲',[add(3,6,1),add(4,7,1),sub(3,6,1),nextN(1,6)]],
 ['Süti-szüret','🍪',[sub(3,7,1),sub(4,7,1),add(4,7,1),sub(2,5)]],
 ['Tízes terem','🏛️',[add(5,10,1),add(6,10,1),sub(4,8,1),add(3,6)]],
 ['Tízből elveszünk','🐭',[sub(5,10,1),sub(6,10,1),add(5,10,1),sub(3,6)]],
 ['Varázskeverék','🧪',[add(5,10,1),sub(5,10,1),tf(6),add(4,8)]],
 ['Ikrek','👯',[dbl(5),dbl(5),add(5,9),sub(5,9,1)]],
 ['Titkos szám','🕵️',[gap(3,6),gap(3,8),dbl(5),tf(8)]],
 ['Tízes barátok','🤝',[bond10(),bond10(),gap(5,10),add(5,10)]],
 ['Fejben varázsolok','🧠',[add(4,10),add(6,10),bond10(),wp(['add'],8)]],
 ['Fejben elveszek','🎩',[sub(4,10),sub(6,10),gap(4,10),wp(['sub'],8)]],
 ['Számos mesék','📖',[wp(['add'],10),wp(['sub'],10),add(6,10),sub(6,10)]],
 ['Igazmondó tükör','🪞',[tf(10),which(9),wp(['add','sub'],10),gap(5,10)]],
 ['Hármas fogat','🐎',[add3(8),add3(10),which(10),tf(10)]],
 ['Tíz meg valamennyi','🚂',[addIf([10,10],[1,9],()=>1),subIf([11,19],[1,9],(a,b)=>a-b===10),add3(10),cmpx(10)]],
 ['Húszig fel','🧗',[addIf([10,18],[1,8],(a,b)=>a+b<20),addIf([11,17],[1,8],(a,b)=>u(a)+u(b)<10),cmpx(12),add3(12)]],
 ['Húszról le','🛝',[subIf([12,19],[1,8],(a,b)=>u(a)>=b),subIf([11,20],[1,9],(a,b)=>a-b>=10),addIf([11,17],[1,8],(a,b)=>u(a)+u(b)<10),which(12)]],
 ['Átlépjük a tízest','🌉',[addIf([5,9],[2,9],(a,b)=>a+b>10),addIf([6,9],[3,9],(a,b)=>a+b>10),bond10(),subIf([12,19],[1,8],(a,b)=>u(a)>=b)]],
 ['Nagy ikrek','🐘',[dbl(10),addIf([6,9],[3,9],(a,b)=>a+b>10),dbl(10),add3(15)]],
 ['Visszalépünk','↩️',[subIf([11,18],[2,9],(a,b)=>u(a)<b),subIf([11,18],[3,9],(a,b)=>u(a)<b),dbl(10),addIf([5,9],[4,9],(a,b)=>a+b>10)]],
 ['Húszas mester','🥇',[add(10,20),sub(10,20),tf(20),which(18)]],
 ['Mesék húszig','📚',[wp(['add'],20),wp(['sub'],20),add(11,20),sub(11,20)]],
 ['Rejtett számok','🔍',[gap(8,20),gap(10,20),wp(['add','sub'],20),add3(18)]],
 ['Mérleghinta','⚖️',[cmpx(20),which(20),gap(10,20),tf(20)]],
 ['Tízesekkel','🧱',[by10(1,10),by10(-1,10),cmpx(20),gap(10,20)]],
 ['Kétjegyű ösvény','🥾',[addIf([21,88],[1,8],(a,b)=>u(a)+b<10),by10(1,10),addIf([31,95],[1,8],(a,b)=>u(a)+b<10),sub(10,20)]],
 ['Lefelé az ösvényen','🏞️',[subIf([22,99],[1,8],(a,b)=>u(a)>=b),by10(-1,10),subIf([32,99],[1,9],(a,b)=>u(a)>=b),add(12,20)]],
 ['Tízes ugrások','🦘',[addIf([11,79],[10,80],(a,b)=>u(b)===0&&a+b<100),subIf([25,99],[10,80],(a,b)=>u(b)===0),addIf([21,88],[1,8],(a,b)=>u(a)+b<10),wp(['add','sub'],20)]],
 ['Kerek tízes','⭕',[addIf([15,89],[2,9],(a,b)=>u(a)+b>=10),addIf([25,89],[3,9],(a,b)=>u(a)+b>=10),subIf([25,99],[10,80],(a,b)=>u(b)===0),gap(12,20)]],
 ['Bontogató','🔨',[subIf([21,95],[2,9],(a,b)=>u(a)<b),subIf([31,95],[3,9],(a,b)=>u(a)<b),addIf([25,89],[3,9],(a,b)=>u(a)+b>=10),wp(['add','sub'],100)]],
 ['Kettes szorzó','✌️',[table([2]),table([2]),dbl(10),miss(2,2,20,5)]],
 ['Ötös és tízes','🖐️',[table([5]),table([10]),table([2]),miss(5,5,50,5)]],
 ['Igazságos osztás','🍕',[divi([2]),divi([5,10]),table([2,5,10]),wp(['mul'],5)]],
 ['Két kétjegyű','🎯',[addIf([11,60],[11,39],(a,b)=>u(a)+u(b)<10&&a+b<100),table([2,5,10]),addIf([21,60],[11,39],(a,b)=>u(a)+u(b)<10),divi([2,5,10])]],
 ['Nagy kivonás','🏹',[subIf([30,99],[11,60],(a,b)=>u(a)>=u(b)),addIf([21,60],[11,39],(a,b)=>u(a)+u(b)<10),subIf([40,99],[11,70],(a,b)=>u(a)>=u(b)),wp(['div'],5)]],
 ['Hármas, négyes szorzó','🍀',[table([3]),table([4]),table([3,4]),tgap([2,5,10])]],
 ['Osztunk három felé','🧁',[divi([3]),divi([4]),table([3,4]),wp(['mul','div'],6)]],
 ['Hegymászó összeadás','🧗',[addIf([15,69],[12,49],(a,b)=>u(a)+u(b)>=10&&a+b<=100),addIf([25,69],[15,39],(a,b)=>u(a)+u(b)>=10&&a+b<=100),divi([3,4]),table([3,4,5])]],
 ['Hegymászó kivonás','⛷️',[subIf([31,95],[12,59],(a,b)=>u(a)<u(b)),subIf([41,95],[13,69],(a,b)=>u(a)<u(b)),addIf([25,69],[15,39],(a,b)=>u(a)+u(b)>=10&&a+b<=100),tgap([3,4])]],
 ['Nagy mesék','🏰',[wp(['add','sub'],100),wp(['mul'],9),wp(['div'],9),subIf([41,95],[13,69],(a,b)=>u(a)<u(b))]],
 ['Hatos, hetes szorzó','🐜',[table([6]),table([7]),table([6,7]),divi([2,3,4,5])]],
 ['Nyolcas, kilences','🐙',[table([8]),table([9]),table([8,9]),tgap([5,6,7])]],
 ['Nagy osztás','🎂',[divi([6,7]),divi([8,9]),divi([6,7,8,9]),table([6,7,8,9])]],
 ['Szorzótábla-király','👑',[table([2,3,4,5,6,7,8,9]),divi([3,4,6,7,8,9]),tgap([6,7,8,9]),wp(['mul','div'],10)]],
 ['Százasokkal','💯',[by10(1,100),by10(-1,100),addIf([100,900],[10,90],(a,b)=>a%10===0&&u(b)===0&&(a%100)+b<100),tgap([3,4,6,7,8,9])]],
 ['Két lépésben','🐾',[mix2(),mix2(),subIf([110,990],[10,90],(a,b)=>a%10===0&&u(b)===0&&(a%100)>=b),table([6,7,8,9])]],
 ['Matekbajnok','🏆',[mix2(),by10(1,100),wp(['add','sub','mul','div'],10),tgap([6,7,8,9]),addIf([25,69],[15,39],(a,b)=>u(a)+u(b)>=10&&a+b<=100),subIf([41,95],[13,69],(a,b)=>u(a)<u(b)),divi([6,7,8,9])]]
];

/* ===== BETŰERDŐ (betűk → szótagok → szavak → mondatok → mesék) ===== */
const LET = D.LETTERS, Lname = Object.fromEntries(LET.map(l => [l[0], l[1]])), LORD = LET.map(l => l[0]);
const NEW = [['a','i','m','ó','l'],['t','e','s','p','á'],['k','n','é','r','v'],['o','h','d','ö','b'],['f','u','g','z','ő'],['sz','j','ú','cs','c'],['ü','gy','ny','í','zs'],['ű','ty','ly','dz','dzs']];
const ABC_END = NEW.length * PER_UNIT;                         // eddig csak betűk: szótag és szó csak a teljes ábécé után jön
const KNOWN = NEW.map((_, i) => NEW.slice(0, i + 1).flat());
const known = c => c.got || KNOWN[Math.min(c.u, KNOWN.length - 1)];
const alike = (a, b) => a === b || LONG[a] === b || NEAR[a] === b;
const HARD = new Set('pizza,hamburger,szendvics,taxi,szaxofon,muffin,helikopter,mikroszkóp,cirkusz,film,roller,flamingó,avokádó,brokkoli,edzés,dzsip,stadion'.split(','));
const plain = D.WORDS.filter(o => !HARD.has(o.w));
const wl = (a, b) => plain.filter(o => len(o.w) >= a && len(o.w) <= b);
const readable = c => { const k = new Set(known(c)); const p = plain.filter(o => tok(o.w).every(x => k.has(x))), s = p.filter(o => len(o.w) > 1 && len(o.w) <= 4); return c.u < 13 ? s : p; };
const up = l => cap(l);
const ANCH = l => { const w = LET.find(x => x[0] === l)[2]; return {w, e: D.BY[w] ? D.BY[w].e : D.LETTER_EMOJI[w]}; };   // a leckében tanult mintaszó
const lesson = l => { const {w, e} = ANCH(l), nm = Lname[l]; return {k: 'lesson', h: 'Új betű!', say: [`Ez ${az(nm)} betű.`, `${cap(nm)}, mint ${w}.`], l, w, e, sk: 'lesson'}; };
const isL = l => `Ez ${az(Lname[l])} betű.`;
const traceL = (l, small) => ({k: 'trace', h: TRACE, say: [TRACE, isL(l)], l, ch: small ? l : up(l), fin: [Lname[l]], sk: 'trace'});
const trL = () => (r, c) => traceL(r.pick(c.nw && r.ch(.7) ? c.nw : known(c)), c.u > 0 && r.ch(.5));
const sameOf = (r, l, small, n) => { const f = x => T(small ? x : up(x)), h = 'Keresd meg ugyanezt a betűt!'; return pick(r, {h, say: [h], v: {t: 'big', s: small ? l : up(l)}, fin: [isL(l)], sk: 'sameL'}, f(l), r.shuffle(LORD.slice(0, 24)).filter(x => !alike(l, x)).map(f), n); };
const sameL = () => (r, c) => sameOf(r, r.pick(c.nw && r.ch(.6) ? c.nw : known(c)), c.u > 1 && r.ch(.5), c.opts);
const findOf = (r, c, l, n, small) => { const f = x => T(small ? x : up(x)), k = known(c), sim = c.u >= 5 && c.p > .5 ? r.shuffle([LONG[l], NEAR[l]].filter(x => x && k.includes(x))) : []; return pick(r, {h: 'Melyik betűt hallod?', say: [`Keresd meg ${az(Lname[l])} betűt!`], ear: 1, sk: 'find'}, f(l), [...[...sim, ...r.shuffle(k.filter(x => !alike(l, x)))].map(f), E(D.BY.csillag), E(D.BY.labda)], n); };
const find = () => (r, c) => findOf(r, c, r.pick(c.nw && r.ch(.65) ? c.nw : known(c)), c.opts, c.u > 1 && c.p > .35 && r.ch(.6));
const first = () => (r, c) => { const k = known(c), nw = c.nw || [], pool = c.u < 4 ? k.map(ANCH) : plain.filter(o => k.includes(tok(o.w)[0])), hot = pool.filter(o => nw.includes(tok(o.w)[0])), o = r.pick(hot.length && r.ch(.6) ? hot : pool), l = tok(o.w)[0], h = 'Melyik betűvel kezdődik?'; return pick(r, {h, say: [h, o.w], v: {t: 'pic', e: o.e, w: o.w}, fin: [isL(l)], sk: 'first'}, T(up(l)), r.shuffle(k).filter(x => !alike(l, x)).map(x => T(up(x))), c.opts); };
const starts = () => (r, c) => { const k = known(c), has = l => tok(ANCH(l).w)[0] === l, hot = (c.nw || []).filter(has), l = r.pick(hot.length && r.ch(.6) ? hot : k.filter(has)), own = plain.filter(x => tok(x.w)[0] === l), o = !own.length || (c.u < 3 && r.ch(.6)) ? ANCH(l) : r.pick(own); return pick(r, {h: `Melyik kezdődik ezzel: ${up(l)}?`, say: ['Melyik szó kezdődik ezzel a betűvel?', Lname[l]], v: {t: 'big', s: up(l)}, fin: [o.w], sk: 'starts'}, {...E(o), s: o.w}, r.shuffle(plain.filter(x => !alike(l, tok(x.w)[0]))).map(x => ({...E(x), s: x.w})), c.opts); };
const pairLP = () => (r, c) => { const h = 'Melyik betű melyik képhez tartozik?'; return {k: 'pair', h, say: [h], p: r.sample(known(c).slice(-9), 3).map(l => [T(up(l), Lname[l]), {...E(ANCH(l)), s: ANCH(l).w}]), sk: 'pairLP'}; };
const cases = () => (r, c) => { const h = 'Keresd meg a nagybetűk kicsi párját!'; return {k: 'pair', h, say: [h], p: r.sample([...new Set([...(c.nw || []), ...r.shuffle(known(c))])].slice(0, 6), c.n <= 100 ? 3 : 4).map(l => [T(up(l), Lname[l]), T(l, Lname[l])]), sk: 'cases'}; };
function sylls(r, c, n) { const k = known(c), V = k.filter(vowel), C = k.filter(x => !vowel(x) && x !== 'dz' && x !== 'dzs' && x !== 'ly' && x !== 'ty'), out = new Set(); for (let g = 0; g < 400 && out.size < n; g++) { const t = c.u < 10 || (c.p < .35 && C.length > 1) || r.ch(.5) ? r.pick(C) + r.pick(V) : r.ch(.5) ? r.pick(V) + r.pick(C) : r.pick(C) + r.pick(V) + r.pick(C); if (!RUDE.test(t)) out.add(t); } return [...out]; }
const syl = () => (r, c) => { const s = sylls(r, c, 12), a = s[0], h = 'Melyik szótagot hallod?', swap = tok(a).map((x, i, t) => t.map((y, j) => j === i && LONG[y] && known(c).includes(LONG[y]) ? LONG[y] : y).join('')).filter(x => x !== a), rev = tok(a).slice().reverse().join(''); return pick(r, {h, say: [h, a], ear: 1, sk: 'syl'}, T(a), [...(c.u > 10 && c.p > .4 ? [...swap, rev] : []), ...s.slice(1)].filter(x => x !== a && !RUDE.test(x)).map(x => T(x)), c.opts); };
/* Összeolvasás: a minta végig látszik, a betűk koppintásra megszólalnak, a végén elhangzik a szótag. */
const GHOST = 'Rakd ki ugyanígy!';
const blend = () => (r, c) => { const t = sylls(r, {...c, p: 0}, 1)[0], a = tok(t); return {k: 'build', h: GHOST, say: [GHOST, t], v: {t: 'ear'}, ghost: 1, tiles: noTrivial(r, a, a), a, names: 1, sep: '', fin: [t], sk: 'blend'}; };
const pics = (r, o, n) => r.shuffle(D.WORDS.filter(far(o))).slice(0, n).map(E);
const rdPic = (a, b) => (r, c) => { const pool = a ? wl(a, b) : readable(c); if (pool.length < 3) return syl()(r, c); const o = r.pick(pool), same = a && c.p > .5 ? r.shuffle(plain.filter(x => far(o)(x) && x.w[0] === o.w[0])).slice(0, 2).map(E) : []; const h = 'Olvasd el a szót! Melyik kép illik hozzá?'; return pick(r, {h, say: [h], v: {t: 'word', s: o.w}, help: [o.w], fin: [o.w], sk: 'rdPic'}, E(o), [...same, ...pics(r, o, 8)], c.opts); };
const picRd = (a, b) => (r, c) => { let pool = a ? wl(a, b) : readable(c); if (pool.length < 4) { if (a) pool = plain; else return first()(r, c); } const o = r.pick(pool), h = 'Melyik szó illik a képhez?'; return pick(r, {h, say: [h, o.w], v: {t: 'pic', e: o.e, w: o.w}, fin: [o.w], sk: 'picRd'}, T(o.w), r.shuffle(pool.filter(x => x !== o)).map(x => T(x.w)), Math.min(c.opts, pool.length)); };
const hearW = (a, b, vow) => (r, c) => { const pool = (a ? wl(a, b) : readable(c)).filter(o => len(o.w) > 1); if (pool.length < 3) return syl()(r, c); const o = r.pick(pool), h = 'Melyik szót hallod?', m = mutants(r, o.w, 3, vow), rest = r.shuffle(pool.filter(x => x !== o)).map(x => x.w); return pick(r, {h, say: [h, o.w], ear: 1, sk: vow ? 'hearV' : 'hearW'}, T(o.w), (c.u < 13 && c.p < .5 ? rest : [...m, ...rest]).map(x => T(x)), c.opts); };
const pairWP = (a, b) => (r, c) => { let pool = a ? wl(a, b) : readable(c); if (pool.length < 4) return cases()(r, c); const h = 'Párosítsd a szavakat és a képeket!'; return {k: 'pair', h, say: [h], p: r.sample(pool, 4).map(o => [T(o.w, o.w), E(o)]), sk: 'pairWP'}; };
const sylPool = n => plain.filter(o => !D.NO_SYLLABLE.has(o.w) && (Array.isArray(n) ? n.includes(nSyl(o.w)) : nSyl(o.w) === n));
const split = n => (r, c) => { const o = r.pick(sylPool(n).filter(x => len(x.w) > 3)), good = syll(o.w).join('-'), t = tok(o.w), bad = new Set(), k = syll(o.w).length; for (let g = 0; g < 80 && bad.size < 5; g++) { const cuts = r.sample(Array.from({length: t.length - 1}, (_, i) => i + 1), k - 1).sort((x, y) => x - y); const parts = [0, ...cuts].map((x, i) => t.slice(x, [...cuts, t.length][i]).join('')).join('-'); if (parts !== good) bad.add(parts); } const h = 'Hogyan választjuk el a szót?'; return pick(r, {h, say: [h, o.w], v: {t: 'pic', e: o.e, w: o.w}, fin: [o.w], sk: 'split'}, T(good), [...bad].map(x => T(x)), 3); };
const missSyl = n => (r, c) => { const o = r.pick(sylPool(n)), s = syll(o.w), i = r.int(0, s.length - 1), a = s[i], h = 'Melyik szótag hiányzik?'; const all = r.shuffle(sylPool([2, 3])).flatMap(x => syll(x.w)).filter(x => x !== a), others = [...all.filter(x => len(x) === len(a)), ...all.filter(x => len(x) === len(a) - 1), ...all]; return pick(r, {h, say: [h, o.w], v: {t: 'pic', e: o.e, s: s.map((x, j) => j === i ? '__' : x).join('-')}, fin: [o.w], sk: 'missSyl'}, T(a), others.map(x => T(x)), c.opts); };
const sents = (a, b) => D.SENTENCES.filter(s => { const n = s[0].split(' ').length; return n >= a && n <= b; });
const sentPic = (a, b) => (r, c) => { const s = r.pick(sents(a, b)), o = D.BY[s[1]], h = 'Olvasd el a mondatot! Melyik kép illik hozzá?'; const low = s[0].toLowerCase(); return pick(r, {h, say: [h], v: {t: 'text', s: [s[0]]}, help: [s[0]], fin: [s[0]], sk: 'sentPic'}, E(o), r.shuffle(D.WORDS.filter(x => far(o)(x) && !low.includes(x.w.slice(0, 4)))).map(E), c.opts); };
const yesNo = () => (r, c) => { const o = r.pick(plain.filter(x => x.sticker)), ok = r.ch(.5), w = ok ? o : r.pick(plain.filter(x => x.g === o.g && far(o)(x) && x.sticker)), h = 'Igaz, amit olvasol?'; return pick(r, {h, say: [h], v: {t: 'picText', e: o.e, s: `Ez egy ${w.w}.`}, sk: 'yesNo'}, Ts(ok ? 'Igaz' : 'Hamis'), [], 2, [Ts('Igaz'), Ts('Hamis')]); };
const fillRd = () => (r, c) => { const f = r.pick(D.FILL), h = 'Olvasd el, és fejezd be a mondatot!'; return pick(r, {h, say: [h], v: {t: 'text', s: [f[0] + ' …']}, help: [f[0]], fin: [f[1]], sk: 'fillRd'}, Ts(f[1]), r.shuffle(f.slice(2)).map(Ts), 3); };
const storyRd = (a, b) => (r, c) => { const S = D.STORIES.slice(a, b), s = r.pick(S), q = r.pick(s.q); return pick(r, {h: q[0], say: ['Olvasd el a mesét, és válaszolj!', q[0]], v: {t: 'story', s: s.t}, help: s.t, sk: 'storyRd'}, Ts(q[1]), r.shuffle(q.slice(2)).map(Ts), 3); };
const riddleRd = () => (r, c) => { const [t, w] = r.pick(D.RIDDLES), o = D.BY[w], h = 'Olvasd el a találós kérdést!'; return pick(r, {h, say: [h], v: {t: 'text', s: [t]}, help: [t], fin: [w], sk: 'riddleRd'}, T(w), [...r.shuffle(plain.filter(x => x.g === o.g && x.sticker && far(o)(x))).slice(0, 1), ...r.shuffle(plain.filter(x => x.g !== o.g && far(o)(x))).slice(0, 5)].map(x => T(x.w)), c.opts); };
const ABC = [['Az első betűk','🍎'],['Eper és sapka','🍓'],['Vonatfütty','🚂'],['Ökörszem','🐂'],['Gomba és zebra','🍄'],['Csigaház','🐌'],['Gyertyafény','🕯️'],['Tyúkanyó','🐔']];
const LETTER_UNITS = [
 ...NEW.map((nw, i) => [...ABC[i], [[sameL(), find(), trL(), starts()], [find(), sameL(), starts(), trL(), pairLP()], [find(), starts(), cases(), first(), pairLP(), trL()]][i] || [find(), first(), cases(), starts(), pairLP(), trL()], {nw}]),
 ['Tó és ló','🐴',[blend(),syl(),blend(),find()]],
 ['Lámpafény','💡',[syl(),blend(),first(),syl()]],
 ['Házikó','🏠',[syl(),rdPic(),blend(),rdPic()]],
 ['Őzike','🦌',[rdPic(),syl(),picRd(),hearW()]],
 ['Zsiráfnyak','🦒',[rdPic(),picRd(),hearW(),pairWP(),syl()]],
 ['Rövid vagy hosszú?','📏',[hearW(3,5,1),hearW(3,5,1),rdPic(2,4),syl()]],
 ['Rövid szavak','🐾',[rdPic(2,4),picRd(2,4),hearW(2,4),pairWP(2,4)]],
 ['Hasonló betűk','👀',[hearW(3,5),find(),picRd(3,5),hearW(3,5,1)]],
 ['Négybetűs szavak','🍀',[rdPic(4,4),picRd(4,4),pairWP(3,4),hearW(4,5)]],
 ['Igaz vagy nem?','🤔',[yesNo(),rdPic(3,5),yesNo(),hearW(4,5)]],
 ['Tapsoló szótagok','👏',[split(2),missSyl(2),rdPic(4,5),picRd(4,5)]],
 ['Ötbetűs szavak','🖐️',[rdPic(5,5),picRd(5,5),pairWP(4,5),split(2)]],
 ['Első mondatok','💬',[sentPic(2,3),sentPic(3,3),yesNo(),rdPic(4,6)]],
 ['Szótagvonat','🚂',[missSyl(2),split([2,3]),sentPic(2,3),hearW(5,6)]],
 ['Hosszabb szavak','🦒',[rdPic(5,7),picRd(5,7),missSyl([2,3]),pairWP(5,6)]],
 ['Hosszú hangok','🎺',[hearW(4,7,1),hearW(5,7,1),rdPic(6,7),sentPic(3,3)]],
 ['Mondatkák','🧩',[sentPic(3,4),yesNo(),fillRd(),rdPic(5,7)]],
 ['Három szótag','🥁',[split(3),missSyl(3),rdPic(6,8),sentPic(3,4)]],
 ['Mi a vége?','🏁',[fillRd(),fillRd(),sentPic(3,5),picRd(6,8)]],
 ['Nagy szavak','🐘',[rdPic(7,9),picRd(7,9),pairWP(6,8),split([3,4])]],
 ['Olvasó róka','🦊',[sentPic(4,5),fillRd(),rdPic(6,9),hearW(6,8)]],
 ['Négy szótag','🐛',[split(4),missSyl(4),split([3,4]),rdPic(7,10)]],
 ['Hosszabb mondatok','🛤️',[sentPic(4,6),fillRd(),picRd(7,10),missSyl([3,4])]],
 ['Olvasott rejtvény','❓',[riddleRd(),sentPic(4,6),riddleRd(),hearW(6,9)]],
 ['Első mesék','📖',[storyRd(0,5),storyRd(0,6),sentPic(5,6),riddleRd()]],
 ['Mesés rét','🌼',[storyRd(2,8),fillRd(),storyRd(4,9),sentPic(5,7)]],
 ['Betűdetektív','🕵️',[hearW(6,10,1),hearW(6,10),storyRd(4,10),riddleRd()]],
 ['Hosszú mondatok','🐍',[sentPic(5,8),sentPic(6,8),storyRd(6,12),fillRd()]],
 ['Mesés tél','⛄',[storyRd(8,14),storyRd(9,15),riddleRd(),split([3,4])]],
 ['Találós erdő','🌲',[riddleRd(),riddleRd(),storyRd(10,16),sentPic(5,8)]],
 ['Állatmesék','🐢',[storyRd(11,18),storyRd(12,19),fillRd(),hearW(7,10)]],
 ['Mesés tenger','🌊',[storyRd(14,20),sentPic(6,8),storyRd(15,21),riddleRd()]],
 ['Olvasó sas','🦅',[sentPic(6,8),storyRd(16,22),riddleRd(),missSyl([3,4])]],
 ['Barátságos mesék','🤝',[storyRd(18,24),storyRd(18,25),fillRd(),sentPic(6,8)]],
 ['Bátor mesék','🦁',[storyRd(20,26),storyRd(21,27),riddleRd(),hearW(8,11,1)]],
 ['Tanulságos mesék','💡',[storyRd(22,28),storyRd(23,29),sentPic(6,8),fillRd()]],
 ['Űrmesék','🪐',[storyRd(24,30),storyRd(25,31),riddleRd(),split(4)]],
 ['Nagy mesekönyv','📚',[storyRd(26,32),storyRd(26,33),storyRd(20,34),riddleRd()]],
 ['Figyelmes olvasó','🔍',[storyRd(28,34),storyRd(27,34),hearW(8,11),riddleRd()]],
 ['Mesemondó','🎙️',[storyRd(24,34),storyRd(28,34),sentPic(6,8),riddleRd()]],
 ['Könyvmoly','🐛',[storyRd(20,34),storyRd(29,34),riddleRd(),fillRd()]],
 ['Olvasóbajnok','🏆',[storyRd(16,34),storyRd(24,34),riddleRd(),sentPic(6,8),hearW(8,11,1),split(4)]]
];

/* ===== SZÓKIRAKÓ (szóépítés, helyesírás) ===== */
const distr = (r, ls, n) => { const pool = [...new Set([...ls.map(l => LONG[l]), ...ls.map(l => NEAR[l]), ...r.shuffle(LORD.slice(0, 30))])].filter(x => x && !ls.includes(x) && x !== 'dz' && x !== 'dzs'); return r.shuffle(pool.slice(0, 8)).slice(0, n); };
const noTrivial = (r, tiles, a) => { let t = r.shuffle(tiles); for (let i = 0; i < 6 && a.length > 1 && t.slice(0, a.length).join('|') === a.join('|'); i++) t = r.shuffle(tiles); while (a.length > 1 && t.slice(0, a.length).join('|') === a.join('|')) t = [...t.slice(1), t[0]]; return t; };
/* Az első szavaknál a minta végig látszik, csak utána kell fejből. */
const copy = (a, b) => (r, c) => { const o = r.pick(wl(a, b)), ls = tok(o.w); return {k: 'build', h: GHOST, say: [GHOST, o.w], v: {t: 'pic', e: o.e, w: o.w}, ghost: 1, tiles: noTrivial(r, ls, ls), a: ls, names: 1, sep: '', fin: [o.w], sk: 'copy'}; };
const sameW = (a, b) => (r, c) => { const pool = wl(a, b), o = r.pick(pool), h = 'Keresd meg ugyanezt a szót!'; return pick(r, {h, say: [h, o.w], v: {t: 'pic', e: o.e, w: o.w, s: o.w}, fin: [o.w], sk: 'sameW'}, T(o.w), r.shuffle(pool.filter(x => x !== o && x.w[0] !== o.w[0])).map(x => T(x.w)), c.opts); };
const bld = (a, b, ex, dict) => (r, c) => { const o = r.pick(wl(a, b)), ls = tok(o.w), h = dict ? 'Hallgasd meg, és írd le a szót!' : 'Rakd ki a szót!'; return {k: 'build', h, say: [h, o.w], v: dict ? {t: 'ear'} : {t: 'pic', e: o.e, w: o.w}, tiles: noTrivial(r, [...ls, ...distr(r, ls, ex)], ls), a: ls, sep: '', fin: [o.w], ear: dict ? 1 : 0, sk: dict ? 'dict' : 'bld'}; };
const missL = (a, b) => (r, c) => { const o = r.pick(wl(a, b)), t = tok(o.w), i = r.int(0, t.length - 1), h = 'Melyik betű hiányzik?'; return pick(r, {h, say: [h, o.w], v: {t: 'pic', e: o.e, s: t.map((x, j) => j === i ? '_' : x).join(' ')}, fin: [o.w], sk: 'missL'}, T(t[i]), [...(c.p > .4 && c.n > 100 ? [LONG[t[i]], NEAR[t[i]]] : []), ...r.shuffle(LORD.slice(0, 32))].filter(x => x && x !== t[i] && (c.p > .4 && c.n > 100 || !alike(x, t[i]))).map(x => T(x)), c.opts); };
const edge = last => (r, c) => { const end = o => { const t = tok(o.w); return last ? t[t.length - 1] : t[0]; }, o = r.pick(wl(2, c.n < 200 ? 5 : 8)), l = end(o), h = last ? 'Melyik betűre végződik?' : 'Melyik betűvel kezdődik?'; return pick(r, {h, say: [h, o.w], v: {t: 'pic', e: o.e, w: o.w}, fin: [o.w], sk: last ? 'last' : 'edge'}, T(l), r.shuffle(LORD.slice(0, 34)).filter(x => x !== l && x !== LONG[l] && x !== NEAR[l]).map(x => T(x)), c.opts); };
const sylB = (n, ex = 0) => (r, c) => { const o = r.pick(sylPool(n).filter(x => len(x.w) > 2 && new Set(syll(x.w)).size > 1)), s = syll(o.w), h = 'Rakd ki a szótagokat!'; const more = r.shuffle(sylPool([2, 3])).flatMap(x => syll(x.w)).filter(x => !s.includes(x)).slice(0, ex); return {k: 'build', h, say: [h, o.w], v: {t: 'pic', e: o.e, w: o.w}, tiles: noTrivial(r, [...s, ...more], s), a: s, sep: '', wide: 1, fin: [o.w], sk: 'sylB'}; };
const spell = (a, b, vow) => (r, c) => { const o = r.pick(wl(a, b)), h = 'Hogyan írjuk helyesen?'; return pick(r, {h, say: [h, o.w], v: {t: 'pic', e: o.e}, fin: [o.w], sk: 'spell'}, T(o.w), mutants(r, o.w, 5, vow).map(x => T(x)), c.opts); };
const jly = () => (r, c) => { const [w, l] = r.pick(D.JLY), full = w.replace('_', l), h = 'Pontos jé, vagy elipszilon?'; return pick(r, {h, say: [h, full], v: {t: 'word', s: w}, fin: [full], sk: 'jly'}, T(l), [], 2, [T('j'), T('ly')]); };
const sentB = (a, b) => (r, c) => { const s = r.pick(sents(a, b))[0], ws = s.replace(/\.$/, '').split(' '), h = 'Rakd sorba a szavakat!'; return {k: 'build', h, say: [h, s], tiles: noTrivial(r, ws, ws), a: ws, sep: ' ', wide: 1, dot: 1, fin: [s], sk: 'sentB'}; };
const comp = () => (r, c) => { const [a, b] = r.pick(D.COMPOUNDS), full = a + b, h = 'Mi lesz, ha összerakod a két szót?'; return pick(r, {h, say: [h, a, b], v: {t: 'expr', s: `${a} + ${b}`}, fin: [full], sk: 'comp'}, T(full), [T(b + a), ...r.shuffle(D.COMPOUNDS.filter(x => x[0] !== a)).map(x => T(x[0] + x[1]))], 3); };
const plur = bldMode => (r, c) => { const [s, m] = r.pick(D.PLURALS), h = 'Hogyan mondjuk, ha több van belőle?'; if (bldMode) { const t = tok(m); return {k: 'build', h, say: [h, s], v: {t: 'text', s: [`egy ${s}, sok …`]}, tiles: noTrivial(r, [...t, ...distr(r, t, 1)], t), a: t, sep: '', fin: [m], sk: 'plurB'}; } const st = m.slice(0, -2); return pick(r, {h, say: [h, s], v: {t: 'text', s: [`egy ${s}, sok …`]}, fin: [m], sk: 'plur'}, T(m), r.shuffle(['ak', 'ok', 'ek', 'ök', 'ák', 'ék', 'ik']).map(x => T(st + x)), 3); };
const Es = o => ({e: o.e, w: o.w, s: o.w});
const TWIN = plain.filter(o => plain.some(x => x !== o && tok(x.w)[0] === tok(o.w)[0]));
const same1 = () => (r, c) => { const o = r.pick(TWIN), l = tok(o.w)[0], a = r.pick(plain.filter(x => x !== o && tok(x.w)[0] === l)), h = 'Melyik kezdődik ugyanazzal a hanggal?'; return pick(r, {h, say: [h, o.w], v: {t: 'pic', e: o.e}, fin: [a.w], sk: 'same1'}, Es(a), r.shuffle(plain.filter(x => { const f = tok(x.w)[0]; return f !== l && f !== LONG[l] && f !== NEAR[l]; })).map(Es), c.opts); };
const WORD_UNITS = [
 ['Kétbetűs kincsek','🐴',[copy(2,2),sameW(2,3),copy(2,3),edge(0)]],
 ['Pici szavak','🐣',[copy(2,3),bld(2,2,0),same1(),sameW(3,3)]],
 ['Három betű','🐟',[bld(2,3,0),copy(3,3),missL(2,3),edge(0)]],
 ['Három meg egy','➕',[bld(3,3,0),missL(3,3),bld(2,3,1),edge(0)]],
 ['Mi az eleje?','🚪',[edge(0),bld(3,3,1),missL(3,4),bld(3,3,0)]],
 ['Ravasz betűk','🦊',[bld(3,3,2),missL(3,4),bld(3,4,1),edge(0)]],
 ['Négybetűs lyukak','🧀',[missL(4,4),bld(4,4,0),bld(3,4,1),edge(1)]],
 ['Mi a vége?','🏁',[edge(1),bld(4,4,1),missL(4,4),edge(1)]],
 ['Négy meg egy','🚗',[bld(4,4,1),bld(4,4,1),missL(4,5),edge(1)]],
 ['Szótagkocka','🧱',[sylB(2),sylB(2),bld(4,4,1),missL(4,5)]],
 ['Csak a fülemre','👂',[bld(2,3,1,1),bld(3,3,1,1),sylB(2),bld(4,4,2)]],
 ['Négy meg kettő','🍐',[bld(4,4,2),missL(4,5),bld(3,3,1,1),sylB(2,1)]],
 ['Ötbetűs lyukak','🎈',[missL(5,5),bld(5,5,0),bld(4,4,2),sylB(2,1)]],
 ['Ötbetűs szavak','⭐',[bld(5,5,0),bld(5,5,1),missL(5,5),bld(3,4,1,1)]],
 ['Rövid vagy hosszú','📏',[spell(3,4,1),spell(3,5,1),bld(5,5,1),sylB(2,1)]],
 ['Öt meg egy','🐸',[bld(5,5,1),spell(4,5,1),missL(5,6),bld(4,4,1,1)]],
 ['Három szótag','🥁',[sylB(3),sylB(3),bld(5,5,1),spell(4,5,1)]],
 ['Öt meg kettő','🦋',[bld(5,5,2),sylB(3),missL(5,6),bld(4,4,2,1)]],
 ['Szavakból mondat','🚂',[sentB(3,3),sentB(2,3),bld(5,5,2),spell(4,5)]],
 ['Diktálós négyes','✏️',[bld(4,4,1,1),bld(4,5,1,1),sentB(3,3),sylB(3,1)]],
 ['Hatbetűs lyukak','🍩',[missL(6,6),bld(6,6,0),sentB(3,3),bld(4,5,2,1)]],
 ['Hatbetűs szavak','🚀',[bld(6,6,1),missL(6,6),spell(5,6,1),sylB(3,1)]],
 ['Helyesen írom','✅',[spell(4,6),spell(5,6),bld(6,6,1),sentB(3,4)]],
 ['Szóvarázsló','🪄',[comp(),comp(),spell(5,6),bld(6,6,2)]],
 ['Hat meg kettő','🎁',[bld(6,6,2),comp(),sentB(3,4),bld(5,5,1,1)]],
 ['Diktálós ötös','🖊️',[bld(5,5,1,1),bld(5,5,2,1),sylB([3,4]),spell(5,7,1)]],
 ['Egy alma, sok alma','🍎',[plur(0),plur(0),bld(6,6,2),sentB(4,4)]],
 ['Négyszavas mondat','💬',[sentB(4,4),sentB(3,4),plur(0),bld(5,6,1,1)]],
 ['Hosszú szótagvonat','🚃',[sylB([3,4]),sylB(4),sentB(4,4),spell(6,7)]],
 ['Hétbetűs szavak','🌈',[bld(7,7,0),bld(7,7,1),missL(7,8),plur(0)]],
 ['Pontos jé, elipszilon','🦉',[jly(),jly(),bld(7,7,1),spell(5,7)]],
 ['Hét meg kettő','🐘',[bld(7,7,2),jly(),sentB(4,5),bld(5,6,2,1)]],
 ['Diktálós hatos','📝',[bld(6,6,1,1),bld(6,6,2,1),jly(),comp()]],
 ['Többet építek','🏗️',[plur(1),plur(0),bld(7,7,2),sentB(4,5)]],
 ['Ötszavas mondat','🐛',[sentB(5,5),sentB(4,5),plur(1),bld(6,6,2,1)]],
 ['Nyolcbetűs szavak','🐙',[bld(8,8,0),bld(8,8,1),spell(6,8),sentB(5,5)]],
 ['Szótagkígyó','🐍',[sylB(4),sylB([3,4],2),bld(8,8,1),plur(1)]],
 ['Helyesírás-őr','💂',[spell(6,8),spell(7,8),jly(),bld(6,7,1,1)]],
 ['Diktálós hetes','🎧',[bld(7,7,1,1),bld(7,7,2,1),sentB(5,6),spell(7,8,1)]],
 ['Mondatműhely','🛠️',[sentB(5,6),sentB(6,6),bld(7,7,2,1),comp()]],
 ['Nyolc meg kettő','🦕',[bld(8,8,2),sentB(5,6),plur(1),spell(7,9)]],
 ['Nagy szavak','🏔️',[bld(8,9,1),bld(9,9,1),jly(),sylB(4,2)]],
 ['Hosszú mondatok','🛤️',[sentB(6,6),sentB(6,7),bld(8,9,2),spell(7,9,1)]],
 ['Diktálós nyolcas','🖋️',[bld(8,8,1,1),bld(7,8,2,1),sentB(6,7),plur(1)]],
 ['Óriásszavak','🗿',[bld(9,11,1),bld(9,11,2),bld(8,8,2,1),spell(8,10)]],
 ['Hétszavas mondat','🎢',[sentB(6,7),sentB(7,8),bld(9,11,2),jly()]],
 ['Szófaragó','🪵',[spell(8,11),comp(),plur(1),bld(8,9,2,1)]],
 ['Diktálós óriás','🦖',[bld(8,10,1,1),bld(9,11,1,1),sentB(7,8),spell(8,11)]],
 ['Mondatmester','🎓',[sentB(7,8),sentB(6,8),bld(9,11,2,1),jly()]],
 ['Szóbajnok','🏆',[bld(9,11,2,1),sentB(6,8),spell(8,11),plur(1),jly(),bld(8,10,3),sylB(4,3)]]
];

/* ===== MESEVÁR (szókincs, ellentétek, rímek, mondatok, mesehallgatás) ===== */
const CATQ = {állat: 'Melyik állat?', gyümölcs: 'Melyik gyümölcs?', zöldség: 'Melyik zöldség?', étel: 'Melyik étel?', jármű: 'Melyik jármű?', ruha: 'Melyiket veheted fel?', hangszer: 'Melyik hangszer?', foglalkozás: 'Melyik egy foglalkozás?', testrész: 'Melyik testrész?'};
const EDIBLE = new Set(['gyümölcs', 'zöldség', 'étel']);
const clash = (a, b) => a === b || (EDIBLE.has(a) && EDIBLE.has(b));
const inCat = k => D.WORDS.filter(o => o.cat === k);
const outCat = k => D.WORDS.filter(o => o.rawCat && !clash(o.rawCat, k) && o.cat);
const vocab = gs => (r, c) => { const pool = D.WORDS.filter(o => gs.includes(o.g)), o = r.pick(pool), h = 'Hol látod ezt?'; return pick(r, {h, say: [h, o.w], ear: 1, sk: 'vocab'}, E(o), r.shuffle(pool.filter(far(o))).map(E), c.opts); };
const catQ = ks => (r, c) => { const k = r.pick(ks), o = r.pick(inCat(k)); return pick(r, {h: CATQ[k], say: [CATQ[k]], fin: [o.w], sk: 'catQ'}, Es(o), r.shuffle(outCat(k)).map(Es), c.opts); };
const odd = ks => (r, c) => { const k = r.pick(ks), bad = r.pick(outCat(k)), h = 'Melyik nem illik a többi közé?'; return pick(r, {h, say: [h], fin: [bad.w], sk: 'odd'}, Es(bad), r.shuffle(inCat(k)).map(Es), 4); };
const animal = () => (r, c) => { const [s, w] = r.pick(D.SOUNDS), h = `Melyik állat ${s}?`; return pick(r, {h, say: [h], fin: [w], sk: 'animal'}, E(D.BY[w]), r.shuffle(D.SOUNDS.filter(x => x[1] !== w)).map(x => E(D.BY[x[1]])), c.opts); };
const riddle = (a, b) => (r, c) => { const [t, w] = r.pick(D.RIDDLES.slice(a, b)), o = D.BY[w], near = c.p > .4 ? r.shuffle(D.WORDS.filter(x => x.g === o.g && x.sticker && far(o)(x))).slice(0, 1) : []; return pick(r, {h: 'Találd ki, mi ez!', say: ['Találd ki, mi ez!', t], v: {t: 'text', s: [t]}, fin: [w], sk: 'riddle'}, E(o), [...(o.cat === 'állat' || !near.length ? [] : near), ...r.shuffle(D.WORDS.filter(x => x.g !== o.g && far(o)(x)))].map(E), c.opts); };
const color = () => (r, c) => { const [w, k] = r.pick(D.COLOR_OF), h = 'Milyen színű?'; const bad = {piros: ['rózsaszín', 'narancssárga'], narancssárga: ['piros', 'sárga'], sárga: ['narancssárga'], szürke: ['fehér'], fehér: ['szürke'], rózsaszín: ['piros', 'lila'], lila: ['rózsaszín', 'kék']}[k] || []; return pick(r, {h: `Milyen színű? – ${w}`, say: [h, w], v: D.BY[w] ? {t: 'pic', e: D.BY[w].e} : {t: 'word', s: w}, fin: [k], sk: 'color', bw: 1}, {col: k, s: k}, r.shuffle(Object.keys(D.COLORS)).filter(x => !bad.includes(x)).map(x => ({col: x, s: x})), c.opts); };
const opp = (a, b) => (r, c) => { const L = D.OPPOSITES.slice(a, b), [x, y] = r.pick(L), [q, z] = r.ch(.5) ? [x, y] : [y, x], h = 'Mi az ellentéte?'; return pick(r, {h, say: [h, q], v: {t: 'word', s: q}, fin: [z], sk: 'opp'}, Ts(z), r.shuffle(L.filter(p => p[0] !== x).flat()).map(Ts), c.opts); };
const pairOpp = (a, b) => (r, c) => { const h = 'Keresd meg az ellentéteket!'; return {k: 'pair', h, say: [h], p: r.sample(D.OPPOSITES.slice(a, b), 4).map(([x, y]) => [Ts(x), Ts(y)]), sk: 'pairOpp'}; };
const syn = () => (r, c) => { const [x, y] = r.pick(D.SYNONYMS), h = 'Melyik jelenti ugyanazt?'; return pick(r, {h, say: [h, x], v: {t: 'word', s: x}, fin: [y], sk: 'syn'}, Ts(y), r.shuffle(D.SYNONYMS.filter(p => p[0] !== x && p[1] !== x && p[0] !== y).map(p => p[1])).map(Ts), c.opts); };
const pairSyn = () => (r, c) => { const h = 'Melyik szavak jelentik ugyanazt?'; const L = [], used = new Set(); for (const p of r.shuffle(D.SYNONYMS)) if (!used.has(p[0]) && !used.has(p[1])) { used.add(p[0]); used.add(p[1]); L.push(p); if (L.length === 4) break; } return {k: 'pair', h, say: [h], p: L.map(([x, y]) => [Ts(x), Ts(y)]), sk: 'pairSyn'}; };
const rhy = w => w.slice(-2);
const rhyme = () => (r, c) => { const [x, y] = r.pick(D.RHYMES), h = 'Melyik szó rímel erre?'; return pick(r, {h, say: [h, x], v: {t: 'word', s: x}, fin: [y], sk: 'rhyme'}, Ts(y), r.shuffle(D.RHYMES.flat().filter(z => rhy(z) !== rhy(x) && rhy(z) !== rhy(y) && z.slice(-1) !== x.slice(-1))).map(Ts), c.opts); };
const clap = (a, b) => (r, c) => { const o = r.pick(sylPool([1, 2, 3, 4, 5].filter(x => x >= a && x <= b))), n = nSyl(o.w), h = 'Tapsold el! Hány szótag?'; return pick(r, {h, say: [h, o.w], v: {t: 'pic', e: o.e}, fin: [o.w], sk: 'clap', cut: syll(o.w).join('-')}, T(n), [], 4, [T(1), T(2), T(3), T(4)].concat(b > 4 ? [T(5)] : [])); };
const fill = (a, b) => (r, c) => { const f = r.pick(D.FILL.slice(a, b)), h = 'Fejezd be a mondatot!'; return pick(r, {h, say: [h, f[0]], v: {t: 'text', s: [f[0] + ' …']}, fin: [f[1]], sk: 'fill'}, Ts(f[1]), r.shuffle(f.slice(2)).map(Ts), 3); };
const story = (a, b) => (r, c) => { const s = r.pick(D.STORIES.slice(a, b)), q = r.pick(s.q); return pick(r, {h: q[0], say: [...s.t, q[0]], v: {t: 'story', s: s.t}, sk: 'story'}, Ts(q[1]), r.shuffle(q.slice(2)).map(Ts), 3); };
const seqQ = kind => (r, c) => { const [L, h, h2] = kind === 'day' ? [D.DAYS, 'Melyik nap jön ez után?', 'Melyik nap van ez előtt?'] : kind === 'month' ? [D.MONTHS, 'Melyik hónap jön ez után?', 'Melyik hónap van ez előtt?'] : [D.SEASONS, 'Melyik évszak jön ez után?', 'Melyik évszak van ez előtt?'], back = c.p > .5 && r.ch(.4), i = r.int(0, L.length - 1), a = L[(i + (back ? L.length - 1 : 1)) % L.length]; return pick(r, {h: back ? h2 : h, say: [back ? h2 : h, L[i]], v: {t: 'word', s: L[i]}, fin: [a], sk: kind}, Ts(a), r.shuffle(L.filter(x => x !== L[i])).map(Ts), 3); };
const seqB = kind => (r, c) => { const L = kind === 'day' ? D.DAYS : D.MONTHS, k = 4, i = r.int(0, L.length - k), a = L.slice(i, i + k), h = kind === 'day' ? 'Rakd sorba a napokat!' : 'Rakd sorba a hónapokat!'; return {k: 'build', h, say: [h], tiles: noTrivial(r, a, a), a, sep: ' ', wide: 1, sk: 'seqB'}; };
const suffix = () => (r, c) => { const f = r.pick(D.SUFFIX), h = 'Melyik toldalék illik ide?', full = f[0].replace('_', f[1]); return pick(r, {h, say: [h], v: {t: 'text', s: [f[0].replace('_', '___')]}, fin: [full], sk: 'suffix'}, T('-' + f[1]), r.shuffle(f.slice(2)).map(x => T('-' + x)), f.length - 1); };
const wclass = () => (r, c) => { const k = r.int(0, 1), h = k ? 'Melyik szó mondja meg, milyen valami?' : 'Melyik szó mondja meg, mit csinál valaki?', a = r.pick(k ? D.ADJECTIVES : D.VERBS), nouns = r.sample(plain.filter(x => x.sticker && !/[óő]$|^(vár|dob|toll|énekes|orvos)$/.test(x.w)), 3).map(x => x.w); return pick(r, {h, say: [h], fin: [a], sk: 'wclass'}, Ts(a), r.shuffle([...nouns, r.pick(k ? D.VERBS : D.ADJECTIVES)]).map(Ts), c.opts); };
const prov = () => (r, c) => { const [a, b] = r.pick(D.PROVERBS), h = 'Hogyan folytatódik a közmondás?'; return pick(r, {h, say: [h, a], v: {t: 'text', s: [a + ' …']}, fin: [b], sk: 'prov'}, Ts(b), r.shuffle(D.PROVERBS.filter(x => x[1] !== b).map(x => x[1])).map(Ts), 3); };
const pl = () => plur(0);
const TALE_UNITS = [
 ['Tanyasi barátok','🐮',[vocab(['farm']),animal(),catQ(['állat']),vocab(['farm','forest'])]],
 ['Erdei ösvény','🌲',[vocab(['forest','nature']),animal(),catQ(['állat','jármű']),vocab(['wild'])]],
 ['Színes világ','🌈',[color(),vocab(['fruit','veg']),catQ(['gyümölcs','zöldség']),animal()]],
 ['Mi nem illik ide?','🧐',[odd(['állat','jármű']),odd(['ruha','étel']),color(),catQ(['ruha','étel'])]],
 ['Találd ki!','❓',[riddle(0,14),riddle(0,20),odd(['gyümölcs','állat']),vocab(['home','toys'])]],
 ['Kicsi és nagy','🐘',[opp(0,8),opp(0,10),riddle(6,24),color()]],
 ['Tapsolj velem!','👏',[clap(1,3),clap(1,3),opp(0,12),catQ(['hangszer','jármű'])]],
 ['Dzsungelhangok','🦁',[vocab(['wild','sea']),riddle(14,34),clap(1,4),same1()]],
 ['Mit csinál?','🏃',[fill(0,14),fill(0,18),opp(4,16),odd(['hangszer','ruha'])]],
 ['Mesét hallgatok','👂',[story(0,4),story(0,6),fill(4,22),riddle(20,40)]],
 ['Rímek rétje','🎵',[rhyme(),rhyme(),story(1,7),clap(2,4)]],
 ['A hét napjai','📅',[seqQ('day'),seqB('day'),rhyme(),opp(8,20)]],
 ['Kerti rejtvények','🌻',[riddle(24,48),same1(),seqQ('day'),fill(10,28)]],
 ['Ellentétpárok','☯️',[pairOpp(0,16),opp(10,24),story(3,9),rhyme()]],
 ['Négy évszak','🍂',[seqQ('season'),fill(20,36),seqB('day'),riddle(30,54)]],
 ['Házimanók','🏠',[vocab(['home','school']),riddle(44,66),seqQ('season'),pairOpp(4,22)]],
 ['Mesék az udvaron','🌳',[story(5,11),story(6,12),opp(14,28),fill(20,40)]],
 ['Egy és sok','🐑',[pl(),pl(),rhyme(),riddle(40,62)]],
 ['Ha fázom…','🧥',[fill(28,44),fill(24,46),pl(),clap(2,4)]],
 ['Mesterek utcája','👩‍🚒',[vocab(['jobs']),catQ(['foglalkozás','hangszer']),riddle(66,84),story(8,14)]],
 ['Hónapok tánca','🗓️',[seqQ('month'),seqQ('day'),fill(30,50),pairOpp(10,28)]],
 ['Ugyanaz másképp','🪞',[syn(),syn(),opp(18,34),pl()]],
 ['Tengeri mesék','🌊',[story(10,16),story(11,17),syn(),riddle(50,76)]],
 ['Rímfaragó','🪵',[rhyme(),same1(),seqQ('month'),syn()]],
 ['Udvarias szavak','💐',[fill(48,60),fill(40,60),story(12,18),pairOpp(16,36)]],
 ['Toldalékbolt','🧷',[suffix(),suffix(),pl(),rhyme()]],
 ['Városi séta','🏙️',[vocab(['city','cars']),riddle(76,96),suffix(),seqB('month')]],
 ['Bátor kérdések','🦸',[story(13,19),opp(24,42),riddle(60,96),fill(36,60)]],
 ['Ikerszavak','👯',[pairSyn(),syn(),suffix(),story(14,20)]],
 ['Mit csinál, milyen?','🎭',[wclass(),wclass(),pairSyn(),opp(28,46)]],
 ['Mesék a barátságról','🤝',[story(16,22),story(17,23),wclass(),suffix()]],
 ['Bölcs bagoly','🦉',[prov(),prov(),syn(),riddle(0,96)]],
 ['Merre? Hová?','🧭',[suffix(),opp(24,46),prov(),story(18,24)]],
 ['Naptármester','📆',[seqB('month'),seqQ('month'),wclass(),pairOpp(24,46)]],
 ['Téli mesék','❄️',[story(19,25),story(20,26),prov(),fill(30,60)]],
 ['Szavak kincsesládája','🧰',[syn(),pairSyn(),opp(34,56),rhyme()]],
 ['Mondatok végén','🏁',[fill(24,60),suffix(),story(21,27),wclass()]],
 ['Ki mit tud?','🎪',[riddle(0,96),clap(3,5),pairOpp(30,52),prov()]],
 ['Mesék a bátorságról','🦁',[story(22,28),story(23,29),syn(),suffix()]],
 ['Ellentét-óriás','⛰️',[opp(36,60),pairOpp(36,60),wclass(),riddle(30,96)]],
 ['Közmondások fája','🌳',[prov(),story(24,30),suffix(),pairSyn()]],
 ['Figyelj jól!','🎧',[story(25,31),story(26,32),opp(40,60),fill(20,60)]],
 ['Szóbűvész','🎩',[pl(),wclass(),syn(),prov()]],
 ['Űrkaland','🚀',[story(26,33),riddle(40,96),pairOpp(40,60),seqB('month')]],
 ['Mesék az igazságról','⚖️',[story(27,34),story(28,34),prov(),suffix()]],
 ['Okos fejek','🧠',[syn(),opp(30,60),wclass(),story(20,34)]],
 ['Kérdezz, felelek!','💬',[story(24,34),fill(0,60),pairSyn(),prov()]],
 ['Mesemondó kör','🔥',[story(28,34),story(22,34),riddle(0,96),pairOpp(0,60)]],
 ['Szavak tudósa','🎓',[prov(),syn(),opp(0,60),suffix(),wclass()]],
 ['Mesebajnok','🏆',[story(16,34),story(26,34),prov(),syn(),opp(30,60),suffix(),riddle(40,96)]]
];

/* ===== Témák ===== */
const TOPICS = {
 count:   {name: 'Számország',   desc: 'Számolj velem!',            emoji: '🍎', cls: 'card-count',   units: COUNT_UNITS},
 math:    {name: 'Matekvarázs',  desc: 'Számolj, mint egy varázsló!',emoji: '🧩', cls: 'card-math',    units: MATH_UNITS},
 letters: {name: 'Betűerdő',     desc: 'Betűktől a mesékig',         emoji: '🔤', cls: 'card-letters', units: LETTER_UNITS},
 words:   {name: 'Szókirakó',    desc: 'Rakd ki a szavakat!',        emoji: '🧸', cls: 'card-words',   units: WORD_UNITS},
 tales:   {name: 'Mesevár',      desc: 'Szavak, rejtvények, mesék',  emoji: '🏰', cls: 'card-tales',   units: TALE_UNITS},
 treasure:{name: 'Kincsvadászat',desc: 'Minden egyben!',             emoji: '🏆', cls: 'card-treasure',units: null}
};
const CORE = ['count', 'letters', 'math', 'words', 'tales'];
const ISLES = 'Pálmasziget 🌴,Kagylópart 🐚,Kalózöböl 🏴‍☠️,Majomliget 🐵,Aranyhomok 🏖️,Vulkánhegy 🌋,Papagájfészek 🦜,Rákocska-zátony 🦀,Teknőspart 🐢,Csillagöböl 🌟'.split(',').map(x => { const i = x.lastIndexOf(' '); return [x.slice(0, i), x.slice(i + 1)]; });
TOPICS.treasure.units = Array.from({length: 50}, (_, i) => [ISLES[i % 10][0], ISLES[i % 10][1], []]);

const qId = q => [q.sk, q.say.join('~'), JSON.stringify(q.v || 0).replace(/"e":"[^"]*",?/g, ''), q.k === 'pick' ? oKey(q.o[q.a]) : JSON.stringify(q.a || q.p || q.l)].join('#');
const sizeOf = n => (n <= 100 ? 6 : n <= 500 ? 7 : 8) + (n % 10 === 0 ? 2 : 0);
const optsOf = n => n <= 20 ? 2 : n <= 120 ? 3 : 4;
/* Új betű / szám / forma: lecke → átrajzolás → ugyanilyen → keresd meg két kártya közül. */
const INTRO = {
 letters: (r, c, l) => [lesson(l), traceL(l), sameOf(r, l, false, 2), findOf(r, c, l, 2)],
 count: (r, c, d) => c.S ? [lessonS(d), {...pick(r, {h: `Keresd meg a ${SHAPES[d][0]}!`, say: [`Keresd meg a ${SHAPES[d][0]}!`], sk: 'shape'}, {sh: d, col: r.int(0, 5)}, r.shuffle(Object.keys(SHAPES).slice(0, 3)).map(x => ({sh: x, col: r.int(0, 5)})), 2)}] : d ? [lessonD(d), traceD(d), tapOf(d, 'alma', '🍎'), sameD(d, d)(r, {...c, opts: 2})] : [lessonD(0), traceD(0)],
 math: (r, c, s) => [lessonM(s)]
};
const AGAIN = {letters: (r, c, l) => [lesson(l), traceL(l, true)], count: (r, c, d) => c.S ? [lessonS(d)] : [lessonD(d)], math: (r, c, s) => [lessonM(s)]};
const cache = new Map();

/* Egy szint: ~70% az új tananyagból, ~30% ismétlés a korábbi egységekből. */
function level(topic, n, variant = 0) {
  if (topic === 'treasure') return treasure(n, variant);
  const key = topic + n + '.' + variant;
  if (cache.has(key)) return cache.get(key);
  const units = TOPICS[topic].units, u = Math.floor((n - 1) / PER_UNIT), pos = (n - 1) % PER_UNIT, p = pos / (PER_UNIT - 1);
  const r = rng(`${topic}:${n}:${variant}`), size = sizeOf(n), out = [], ids = new Set(), kinds = [];
  const got = topic === 'letters' ? taught(LETTER_UNITS, n) : null, learned = taught(COUNT_UNITS, n), digits = learned.filter(x => typeof x === 'number');
  const know = ui => topic === 'letters' ? {got: ui < u ? KNOWN[Math.min(ui, KNOWN.length - 1)] : got, nw: units[ui][3] ? units[ui][3].nw.filter(l => got.includes(l)) : null} : {max: digits.includes(0) ? Infinity : Math.max(...digits), shapes: learned.filter(x => typeof x === 'string')};
  const ctxOf = (ui, pp) => ({p: pp, u: ui, n, opts: optsOf(n), ...know(ui), kp: (topic === 'count' || topic === 'math') && n > 300 ? Math.min(.45, (n - 300) / 1200) : 0});
  const meta = units[u][3], put = q => { const id = qId(q); ids.add(id); out.push({...q, u, id}); };
  if (meta) { const c = {...ctxOf(u, p), S: meta.S}, at = AT(u, meta.nw.length), now = meta.nw.filter((_, k) => at[k] === pos), before = meta.nw.filter((_, k) => at[k] === pos - 1); now.forEach(x => INTRO[topic](r, c, x).forEach(put)); if (!now.length) before.forEach(x => AGAIN[topic](r, c, x).forEach(put)); }
  const skills = r.shuffle(units[u][2]);
  for (let i = 0, si = 0; out.length < size && i < 200; i++) {
    const review = u > 0 && out.length % 3 === 1, ui = review ? Math.max(0, u - 1 - Math.floor(r.f() * r.f() * Math.min(u, 12))) : u;
    const sk = review ? r.pick(units[ui][2]) : skills[si++ % skills.length];
    const q = sk(r, ctxOf(ui, review ? 1 : p)), id = qId(q);
    if (i < 150 && (ids.has(id) || (kinds[kinds.length - 1] === q.sk && kinds[kinds.length - 2] === q.sk))) continue;
    ids.add(id); kinds.push(q.sk); out.push({...q, u: ui, id});
  }
  if (cache.size > 400) cache.clear();
  cache.set(key, out);
  return out;
}
const FREE = new Set(['lesson', 'trace', 'tap']);                // ezeket nem lehet elrontani
/* Kincsvadászat és ugrópróba: a már ellenőrzött szintek feladataiból válogat. */
function draw(r, topic, lo, hi, variant, ids) {
  for (let g = 0; g < 30; g++) { const n = r.int(lo, hi), qs = level(topic, n, variant).filter(q => !FREE.has(q.k)), q = r.pick(qs); if (g > 25 || !ids.has(q.id)) { ids.add(q.id); return {...q, topic, lv: n}; } }
}
/* A szavak a teljes ábécé után kezdődnek, ezért a vegyes szintekben is csak onnantól, elölről jönnek. */
const mixed = n => n > ABC_END ? CORE : CORE.filter(t => t !== 'words');
function blendDraw(r, i, lo, hi, v, ids) { const M = mixed(lo), t = M[i % M.length], d = t === 'words' ? ABC_END : 0; return draw(r, t, Math.max(1, lo - d), Math.max(1, hi - d), v, ids); }
function treasure(n, variant) { const r = rng(`treasure:${n}:${variant}`), ids = new Set(), size = sizeOf(n); return Array.from({length: size}, (_, i) => blendDraw(r, i + n, Math.max(1, n - 15), n, variant, ids)); }
function exam(topic, unit, seed) { const r = rng(`exam:${topic}:${unit}:${seed}`), ids = new Set(), hi = unit * PER_UNIT, v = seed % VARIANTS; return Array.from({length: 8}, (_, i) => { const lo = Math.max(1, hi - (i < 3 ? 60 : 20)); return topic === 'treasure' ? blendDraw(r, i, lo, hi, v, ids) : draw(r, topic, lo, hi, v, ids); }); }

/* Minden elhangzó mondat egy kérdésben */
const ISIT = 'Ez itt:', LSK = new Set(['find', 'sameL', 'first', 'missL', 'edge', 'last']);
function nameOf(q, o) {
  if (o.w) return [ISIT, o.w]; if (o.s) return [ISIT, o.s]; if (o.g) return [ISIT, num(o.g[1])]; if (o.sh) return [`Ez egy ${o.sh}.`];
  const t = String(o.t || ''), l = t.toLowerCase();
  if (LSK.has(q.sk) && Lname[l]) return [isL(l)];
  if (/^\d+$/.test(t) && Number(t) <= 20) return [ISIT, num(Number(t))];
  return D.BY[l] ? [ISIT, D.BY[l].w] : [];
}
/* Aki nem tud olvasni, annak a szöveges válaszokat is felolvassuk, sorban, kiemelve. */
const reads = (q, n) => q.k === 'pick' && n <= 600 && !['fillRd', 'storyRd'].includes(q.sk) && q.o.every(o => o.s) && (q.o.every(o => o.t !== undefined) || (n <= 260 && (q.sk === 'starts' || q.sk === 'same1')));
const tileClip = (q, t) => q.names ? Lname[t.toLowerCase()] : q.sk === 'seqB' ? t : null;
function clipsOf(q) { const s = [...(q.say || []), ...(q.fin || []), ...(q.help || [])]; if (q.k === 'pick') q.o.forEach(o => s.push(...nameOf(q, o))); if (q.k === 'build') q.tiles.forEach(t => { const c = tileClip(q, t); if (c) s.push(c); }); (q.o || []).forEach(o => o.s && s.push(o.s)); (q.p || []).forEach(p => p.forEach(o => o.s && s.push(o.s))); return s; }
/* A hangfájl neve a szövegből számolt ujjlenyomat (cyrb53). */
function clipId(str) { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); }

root.KL = {ABC_END, nameOf, reads, tileClip, FREE, taught: n => ({letters: taught(LETTER_UNITS, n), count: taught(COUNT_UNITS, n)}), LEVELS, PER_UNIT, VARIANTS, TOPICS, CORE, level, exam, clipsOf, clipId, num, numA, tok, syll, timeTxt, rng, oKey, SHAPES};
if (typeof module !== 'undefined') module.exports = root.KL;
})(typeof globalThis !== 'undefined' ? globalThis : this);
