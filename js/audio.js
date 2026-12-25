/* KalandSziget – hang.
   Minden mondat kész mp3 (audio/v), ezért nem függ attól, van-e magyar beszédhang az eszközön.
   Védelmek az „eltűnő hang” ellen:
   - az első érintés feloldja a lejátszókat (iPhone / Android / Chrome szabály);
   - két beszédlejátszó van: ha az egyik beragad, a másik veszi át;
   - ha a lap háttérből jön vissza, a következő érintés újra feloldja őket;
   - a némítás csak az aktuális játékra szól, újraindításkor a hang mindig bekapcsol;
   - ha egy fájl nem tölthető be, végső esetben az eszköz magyar hangja szólal meg. */
(function (root) {
'use strict';
const id = root.KL.clipId, WEB = /^https?:$/.test(location.protocol);
const SILENT = 'data:audio/wav;base64,UklGRkQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSAAAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==';
const mk = () => { const a = new Audio(); a.preload = 'auto'; a.setAttribute('playsinline', ''); return a; };
const voices = [mk(), mk()], fx = [mk(), mk(), mk()];
const urls = new Map(), pending = new Map();
let cur = 0, token = 0, ready = false, timer = null, fxi = 0;
const A = {on: true, rate: 1, busy: false, played: 0, failed: 0, lastError: '', onstate: () => {}, onblocked: () => {}};

function unlock() {
  if (ready) return; ready = true;
  [...voices, ...fx].forEach(a => { if (!a.paused) return; a.src = SILENT; const p = a.play(); if (p) p.catch(() => {}); });
}
['pointerup', 'touchend', 'click', 'keydown'].forEach(e => document.addEventListener(e, unlock, true));
document.addEventListener('visibilitychange', () => { if (document.hidden) A.stop(); else ready = false; });
root.addEventListener('pageshow', () => { ready = false; });

/* Letöltés egyszer, utána memóriából; így lassú neten sem akad el mondat közben. */
function load(path) {
  if (!WEB) return Promise.resolve(path);
  if (urls.has(path)) { const u = urls.get(path); urls.delete(path); urls.set(path, u); return Promise.resolve(u); }   // a frissen használt marad tovább
  if (pending.has(path)) return pending.get(path);
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 8000);
  const p = fetch(path, {signal: ctl.signal}).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.blob(); })
    .then(b => { const u = URL.createObjectURL(b); urls.set(path, u); if (urls.size > 500) { const [k, v] = urls.entries().next().value; urls.delete(k); setTimeout(() => URL.revokeObjectURL(v), 60000); } return u; })
    .finally(() => { clearTimeout(t); pending.delete(path); });
  pending.set(path, p); return p;
}
const file = t => `audio/v/${id(t)}.mp3`;

/* Egy fájl lejátszása; „ok” ha tényleg szólt. */
function playOn(a, url, my) {
  return new Promise(done => {
    let started = false, over = false;
    const end = r => { if (over) return; over = true; clearTimeout(timer); a.onended = a.onerror = a.onplaying = a.ontimeupdate = null; done(r); };
    a.onended = () => end('ok'); a.onerror = () => end('error');
    a.ontimeupdate = () => { if (!started && a.currentTime > 0) { started = true; clearTimeout(timer); const left = isFinite(a.duration) ? a.duration / A.rate * 1000 + 1500 : 15000; timer = setTimeout(() => end('ok'), left); } };
    clearTimeout(timer); timer = setTimeout(() => end('stuck'), 2500);
    a.src = url; a.playbackRate = a.defaultPlaybackRate = A.rate;
    const p = a.play(); if (p) p.catch(e => { A.lastError = e.name; end(my !== token ? 'cancel' : e.name === 'NotAllowedError' ? 'blocked' : 'error'); });
  });
}
function deviceVoice(text) {
  return new Promise(done => {
    try {
      const S = root.speechSynthesis, v = S && S.getVoices().find(x => /^hu([-_]|$)/i.test(x.lang)); if (!v) return done(false);
      const u = new SpeechSynthesisUtterance(text); u.lang = 'hu-HU'; u.voice = v; u.rate = .85; A.utt = u; u.onend = () => done(true); u.onerror = () => done(false); S.speak(u); setTimeout(() => done(true), 9000);
    } catch (e) { done(false); }
  });
}
async function sayOne(text, my) {
  let url; try { url = await load(file(text)); } catch (e) { A.lastError = String(e.message || e); try { url = await load(file(text)); } catch (e2) { url = null; } }
  if (my !== token) return 'cancel';
  for (let k = 0; url && k < 2; k++) {
    const r = await playOn(voices[cur], url, my);
    if (my !== token || r === 'ok' || r === 'blocked' || r === 'cancel') return r;
    try { voices[cur].pause(); } catch (e) {} cur = 1 - cur;       // beragadt: másik lejátszó
  }
  return await deviceVoice(text) ? 'ok' : 'error';
}
/* Mondatok egymás után. force: a hangszóró gomb némítás után is visszakapcsol. each(i): az i. mondat kezdődik. */
A.say = async function (list, force, each) {
  A.stop(); if (force && !A.on) { A.on = true; A.onstate(); } if (!A.on) return false;
  const my = token, L = [].concat(list).filter(Boolean); L.forEach(t => load(file(t)).catch(() => {}));
  A.busy = true; A.onstate(); let ok = true;
  for (const [i, t] of L.entries()) {
    if (each) each(i);
    const r = await sayOne(t, my); if (my !== token) return false;
    if (r === 'ok') A.played++; else { ok = false; A.failed++; if (r === 'blocked') { ready = false; A.onblocked(); break; } }
  }
  A.busy = false; A.onstate(); if (!ok) A.onblocked(); return ok;
};
A.stop = function () { token++; clearTimeout(timer); A.busy = false; voices.forEach(a => { try { a.pause(); } catch (e) {} }); try { if (root.speechSynthesis && root.speechSynthesis.speaking) root.speechSynthesis.cancel(); } catch (e) {} A.onstate(); };
A.fx = function (name, vol = .55) { if (!A.on) return; const a = fx[fxi = (fxi + 1) % fx.length]; load(`audio/sfx/${name}.mp3`).then(u => { a.src = u; a.volume = vol; const p = a.play(); if (p) p.catch(() => {}); }).catch(() => {}); };
A.preload = list => { if (WEB) [...new Set(list)].forEach((t, i) => setTimeout(() => load(file(t)).catch(() => {}), i * 25)); };
A.preloadFx = names => { if (WEB) names.forEach(n => load(`audio/sfx/${n}.mp3`).catch(() => {})); };
A.toggle = () => { A.on = !A.on; if (!A.on) A.stop(); A.onstate(); };
/* Minden hang letöltése internet nélküli játékhoz. */
A.downloadAll = async function (progress) {
  const ids = await (await fetch('audio/list.json')).json(); let done = 0, bad = 0, i = 0;
  const work = async () => { while (i < ids.length) { const p = ids[i++]; try { const r = await fetch('audio/' + p); if (!r.ok) throw 0; await r.arrayBuffer(); } catch (e) { bad++; } if (++done % 25 === 0 || done === ids.length) progress(done, ids.length, bad); } };
  await Promise.all(Array.from({length: 8}, work)); return bad;
};
root.KA = A;
})(window);
