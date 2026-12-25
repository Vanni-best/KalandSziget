/* Minden szint ellenőrzése: node tools/check.js [--topic count] [--clips fájl.json] [--list audio/list.json] [--audio]
   --topic nélkül a hat témát egyszerre, külön folyamatokban futtatja. */
'use strict';
const fs = require('fs'), path = require('path');
const D = require('../js/data.js'), L = require('../js/levels.js');
const opt = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const only = opt('--topic');
const errs = [], clips = new Set(), kinds = {}, stats = {};
let total = 0;
const bad = (w, m, q) => { if (errs.length < 40) errs.push(`${w}: ${m} ${q ? JSON.stringify(q).slice(0, 260) : ''}`); else errs.push(''); };
/* A számtani feladatokat a játéktól függetlenül újraszámoljuk. */
const val = s => Function(`"use strict";return (${s.replace(/−/g, '-').replace(/·/g, '*').replace(/:/g, '/')})`)();
function expr(w, q) {
  const s = q.v && q.v.s; if (typeof s !== 'string' || !/[=?]/.test(s) || /[a-zá]/i.test(s)) return;
  if (q.k === 'lesson') { const [l, r] = s.split('='); if (val(l) !== val(r)) bad(w, 'lecke számolás', q); return; }
  const nm = o => o.g ? String(o.g[1]) : o.t, a = q.k === 'key' ? String(q.a) : nm(q.o[q.a]);
  if (/^(Igaz|Hamis)$/.test(a)) { const [l, r] = s.split('='); if ((val(l) === Number(r)) !== (a === 'Igaz')) bad(w, 'igaz/hamis', q); return; }
  if (/[<>=]/.test(a)) { const [l, r] = s.split('?').map(val); if ((l < r ? '<' : l > r ? '>' : '=') !== a) bad(w, 'reláció', q); return; }
  const [l, r] = s.replace('?', a).split('='); if (val(l) !== val(r)) bad(w, 'számolás', q);
  if (q.k === 'pick') q.o.forEach((o, i) => { if (i !== q.a) { const [x, y] = s.replace('?', nm(o)).split('='); if (val(x) === val(y)) bad(w, 'két jó válasz', q); } });
}
const word = o => D.BY[o.w];
function visual(w, q) {
  const v = q.v; if (!v || q.k === 'lesson') return; const a = q.k === 'key' || q.k === 'tap' ? q.a : q.k === 'pick' ? (q.o[q.a].g ? q.o[q.a].g[1] : q.o[q.a].t) : null;
  const eq = n => { if (Number(a) !== n) bad(w, 'kép és válasz', q); };
  if (v.t === 'objs' || v.t === 'blk') eq(v.n);
  if (v.t === 'coins') eq(v.a.reduce((x, y) => x + y));
  if (v.t === 'clock') { if (a !== L.timeTxt(v.h, v.m)) bad(w, 'óra', q); }
  if (v.t === 'shape') eq(L.SHAPES[v.s][1]);
  if (v.t === 'seq' && typeof a !== 'undefined' && a !== null && !isNaN(Number(a))) { const s = v.a.map(x => x === '?' ? Number(a) : x), d = s[1] - s[0]; if (s.length > 2 && s.some((x, i) => i && x - s[i - 1] !== d)) bad(w, 'sorozat', q); }
}
function question(w, q) {
  total++; kinds[q.k] = (kinds[q.k] || 0) + 1;
  if (!q.h || !q.say || !q.say.length) bad(w, 'nincs szöveg', q);
  L.clipsOf(q).forEach(c => { if (typeof c !== 'string' || !c.trim() || /undefined|NaN|_|\{/.test(c)) bad(w, 'hibás hang: ' + c, q); clips.add(c); });
  if (/undefined|NaN/.test(JSON.stringify(q))) bad(w, 'undefined', q);
  if (q.k === 'pick') { const ks = q.o.map(L.oKey); if (q.o.length < 2 || new Set(ks).size !== ks.length || q.a < 0 || !q.o[q.a]) bad(w, 'opciók', q); const lv = q.lv || Number((w.match(/ (\d+)\./) || [])[1]) || 999; if (q.o.length < 3 && lv > 20 && !['tf', 'yesNo', 'jly', 'suffix', 'find', 'sameL', 'sameD', 'shape'].includes(q.sk)) bad(w, 'kevés opció', q); expr(w, q); visual(w, q); }
  else if (q.k === 'key') { if (!Number.isInteger(q.a) || q.a < 0) bad(w, 'billentyűs', q); expr(w, q); visual(w, q); }
  else if (q.k === 'build') { const t = q.tiles.slice(); for (const x of q.a) { const i = t.indexOf(x); if (i < 0) { bad(w, 'hiányzó lapka', q); break; } t.splice(i, 1); } if (q.a.length < 2 || q.tiles.slice(0, q.a.length).join('|') === q.a.join('|')) bad(w, 'kész sorrend', q); if (q.sk === 'ord') { const n = q.a.map(Number); if (new Set(n).size !== n.length) bad(w, 'sor', q); } }
  else if (q.k === 'pair') { const l = q.p.map(x => L.oKey(x[0])), r = q.p.map(x => L.oKey(x[1])); if (q.p.length < 3 || new Set(l).size !== l.length || new Set(r).size !== r.length) bad(w, 'párok', q); }
  else if (q.k === 'lesson') { if (!q.l || !(q.e || q.v)) bad(w, 'lecke', q); } else if (q.k === 'trace') { if (!q.ch) bad(w, 'átrajzolás', q); } else if (q.k === 'tap') { if (!(q.a > 0 && q.a <= 10)) bad(w, 'koppintás', q); } else bad(w, 'ismeretlen típus', q);
}
/* A legfontosabb szabály: a gyereket csak olyasmiről kérdezzük, amit egy lecke már megmutatott,
   szótag és szó pedig csak a teljes ábécé után jöhet. A leckékből számoljuk ki, nem a generátor nyilvántartásából. A Szókirakó saját szintjeit a játék zárja (tools/start_test.py). */
const LETTER = new Set(D.LETTERS.map(l => l[0])), LEARN = {}, ABC_ONLY = new Set(['lesson', 'trace', 'sameL', 'find', 'starts', 'pairLP', 'cases', 'first']);
function learned(src) {
  if (LEARN[src]) return LEARN[src]; const at = {};
  for (let n = 1; n <= 300; n++) L.level(src, n, 0).forEach((q, i) => { if (q.k === 'lesson' && !(q.l in at)) at[q.l] = n * 100 + i; });
  return LEARN[src] = at;
}
function fair(topic, n, v) {
  const qs = L.level(topic, n, v), w = `${topic} ${n}.${v}`, LT = learned('letters'), DG = learned('count');
  if (n === 1 && v === 0) { const miss = [...LETTER].filter(l => !(LT[l] < (L.ABC_END + 1) * 100)); if (miss.length) bad(w, 'nincs lecke az ábécé végéig: ' + miss); }
  qs.forEach((q, i) => {
    const mix = topic === 'treasure', tp = q.topic || topic, now = n * 100 + (tp === topic && (tp === 'letters' || tp === 'count') ? i : 99), okL = l => LT[l.toLowerCase()] <= now, okD = d => DG[String(d)] <= now;
    const txt = (q.o || []).map(o => o.t).filter(t => t !== undefined), ls = [];
    if (n <= L.ABC_END) {
      if (mix && tp === 'words') bad(w, 'szavas feladat az ábécé vége előtt', q);
      if (tp === 'letters') { if (!ABC_ONLY.has(q.sk)) bad(w, 'szótag vagy szó az ábécé vége előtt', q);
        if (q.sk === 'find' || q.sk === 'first') ls.push(...txt); if (q.sk === 'starts') ls.push(q.v.s); if (q.k === 'pair') q.p.forEach(p => p.forEach(o => o.t && ls.push(o.t)));
        const no = ls.filter(l => !okL(l)); if (no.length) bad(w, 'még nem tanult betű: ' + no, q); }
    }
    if (q.sk === 'starts') { const f = o => L.tok(o.w)[0] === q.v.s.toLowerCase(); q.o.forEach((o, k) => { if (f(o) !== (k === q.a)) bad(w, 'nem ezzel a betűvel kezdődik: ' + o.w, q); }); }
    if (n <= 140 && (tp === 'count' || tp === 'math')) { const a = q.k === 'pick' ? q.o[q.a].t : null; if (/^\d+$/.test(a || '') && !okD(a)) bad(w, 'még nem tanult szám: ' + a, q); if (q.sk === 'pairN') q.p.forEach(p => { if (!okD(p[0].t)) bad(w, 'még nem tanult szám', q); }); if (q.k === 'key') bad(w, 'billentyűzet túl korán', q); }
    /* Olvasni nem tudó gyereknek szöveges válasz csak felolvasva adható. */
    if (n <= 260 && tp === 'tales' && q.k === 'pick' && txt.some(t => !/^\d+$/.test(t)) && !L.reads(q, n)) bad(w, 'felolvasatlan szöveg', q);
    if (n === 1 && q.k === 'pick' && q.o.length > 2) bad(w, 'az első szinten két választás legyen', q);
  });
}
const need = n => (n <= 100 ? 6 : n <= 500 ? 7 : 8) + (n % 10 ? 0 : 2);
function run(topic) {

  if (L.TOPICS[topic].units.length * L.PER_UNIT !== L.LEVELS) bad(topic, 'egységek száma ' + L.TOPICS[topic].units.length);
  const seen = new Set(); let same = 0; stats[topic] = [];
  for (let n = 1; n <= L.LEVELS; n++) for (let v = 0; v < L.VARIANTS; v++) {
    const w = `${topic} ${n}.${v}`, qs = L.level(topic, n, v);
    if (qs.length !== need(n)) bad(w, `${qs.length} feladat ${need(n)} helyett`);
    if (new Set(qs.map(q => q.id || q.l)).size < qs.length - 1) bad(w, 'ismétlődés a szinten belül');
    qs.forEach(q => question(w, q)); if (n <= 260) fair(topic, n, v);
    if (v === 0) { const k = qs.map(q => q.id || q.l).join(); if (seen.has(k)) same++; seen.add(k);
      const b = Math.floor((n - 1) / 200), st = stats[topic][b] = stats[topic][b] || {num: 0, nn: 0, txt: 0, nt: 0};
      qs.forEach(q => { const t = JSON.stringify([q.v && q.v.s, q.v && q.v.n, q.v && q.v.a, q.k === 'key' ? q.a : (q.o || []).map(o => o.t)]); (t.match(/\d+/g) || []).forEach(x => { st.num += +x; st.nn++; }); const s = q.k === 'build' ? q.a.join(q.sep) : (t.match(/[a-záéíóöőúüű]{1,}/gi) || []).filter(x => x !== 'null').join(''); if (s) { st.txt += s.length; st.nt++; } }); }
  }
  if (same) bad(topic, `${same} teljesen egyforma szint`);
}
function exams(t) { for (let un = 1; un < 50; un++) for (let s = 0; s < 6; s++) { const e = L.exam(t, un, s); if (e.length !== 8) bad('exam', t + un); e.forEach(q => question('exam ' + t + un, q)); } }
if (only) { run(only); exams(only); process.stdout.write(JSON.stringify({total, kinds, stats, errs, clips: [...clips]})); process.exit(0); }
const {execFile} = require('child_process');
Promise.all(Object.keys(L.TOPICS).map(t => new Promise(ok => execFile(process.execPath, [__filename, '--topic', t], {maxBuffer: 1 << 28}, (e, o, er) => { if (e) bad(t, er); else { const d = JSON.parse(o); total += d.total; for (const k in d.kinds) kinds[k] = (kinds[k] || 0) + d.kinds[k]; Object.assign(stats, d.stats); errs.push(...d.errs); d.clips.forEach(c => clips.add(c)); } ok(); })))).then(finish);
function finish() {
D.LETTERS.forEach(l => clips.add(l[1])); D.WORDS.forEach(w => clips.add(w.w)); for (let i = 0; i <= 20; i++) clips.add(L.num(i));
[...D.PRAISE, ...D.RETRY, ...Object.values(D.UI)].forEach(x => clips.add(x));
Object.values(L.TOPICS).forEach(t => { clips.add(t.name); t.units.forEach(x => clips.add(x[0])); }); D.GROUPS.forEach(g => clips.add(g.name));
const ids = new Map(); clips.forEach(c => { const i = L.clipId(c); if (ids.has(i)) bad('clipId', 'ütközés ' + c + ' / ' + ids.get(i)); ids.set(i, c); });
console.log(`Feladat: ${total}, típusok: ${JSON.stringify(kinds)}, hangok: ${clips.size}, betű: ${[...clips].join('').length}`);
console.log('Nehézség 200 szintenként (átlagos szám | átlagos szöveghossz):');
for (const t in stats) console.log('  ' + t.padEnd(9), stats[t].map(s => `${(s.num / (s.nn || 1)).toFixed(0)}|${(s.txt / (s.nt || 1)).toFixed(0)}`).join('  →  '));
if (opt('--clips')) fs.writeFileSync(opt('--clips'), JSON.stringify(Object.fromEntries(ids)));
if (opt('--list')) fs.writeFileSync(opt('--list'), JSON.stringify([...[...ids.keys()].sort().map(i => `v/${i}.mp3`), ...fs.readdirSync(path.join(__dirname, '../audio/sfx')).map(f => 'sfx/' + f)]));
if (process.argv.includes('--audio')) { const dir = path.join(__dirname, '../audio/v'), have = new Set(fs.readdirSync(dir)); let small = 0; ids.forEach((c, i) => { if (!have.has(i + '.mp3')) bad('hang', 'nincs fájl: ' + c); else if (fs.statSync(path.join(dir, i + '.mp3')).size < 700) { small++; bad('hang', 'túl kicsi: ' + c); } }); have.forEach(f => { if (!ids.has(f.replace('.mp3', ''))) bad('hang', 'felesleges fájl: ' + f); }); console.log(`Hangfájl: ${have.size}, hiányzó vagy hibás: ${errs.filter(e => e.startsWith('hang')).length}`); }
/* Az oldal és az offline mód ugyanazokat a fájlokat kérje, verziószámmal együtt: frissítéskor így nem keveredik régi és új. */
{ const rd = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), sw = rd('sw.js'), used = [...rd('index.html').matchAll(/(?:href|src)="(\.\/(?:css|js)\/[^"]+)"/g)].map(m => m[1]); if (used.length < 6) bad('index.html', 'hiányzó fájl'); used.forEach(f => { if (!/\?v=\d+$/.test(f) || !sw.includes(`'${f}'`)) bad('sw.js', 'más verzió: ' + f); }); }
console.log(errs.length ? `HIBA: ${errs.length}\n` + errs.filter(Boolean).slice(0, 25).join('\n') : 'Minden rendben.');
process.exit(errs.length ? 1 : 0);
}
