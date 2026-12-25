"""Автоматичне проходження гри: python tools/play.py http://localhost:8123 count 360x740 [частина 1/3] [папка_знімків]
Бот відповідає через справжній інтерфейс (третину завдань спершу навмисно неправильно), відкриває подарунки
і ловить помилки скриптів, відсутні файли, завислі екрани та все, що вилазить за край."""
import json, sys
from playwright.sync_api import sync_playwright
url, topic, size = sys.argv[1:4]; part = sys.argv[4] if len(sys.argv) > 4 else '1/1'; shots = sys.argv[5] if len(sys.argv) > 5 else None; W, H = map(int, size.split('x'))
LV = [1, 2, 3, 4, 5, 7, 8, 12, 20, 21, 29, 41, 43, 61, 88, 104, 131, 157, 180, 203, 222, 246, 267, 285, 310, 334, 356, 379, 401, 428, 455, 480, 503, 547, 571, 599, 622, 640, 668, 700, 721, 745, 777, 800, 826, 850, 881, 905, 933, 960, 984, 1000]
k, m = map(int, part.split('/')); LV = LV[k - 1::m]
BOT = r"""async ([topic, n, badShare]) => { const K = window.__kaland, W = ms => new Promise(r => setTimeout(r, ms)), c = s => document.querySelector(s);
 const wide = where => { const out = wide.out; const de = document.documentElement; if (de.scrollWidth > innerWidth + 1) out.push(where + ' ширше за екран: ' + de.scrollWidth); document.querySelectorAll('.choice,.tile,.slot,.pair,.key,.expr,.word,.obj,.node').forEach(e => { const r = e.getBoundingClientRect(); if (r.width && (r.left < -1 || r.right > innerWidth + 1)) out.push(where + ' за краєм: ' + e.className + ' ' + e.textContent.slice(0, 20)); if (!e.matches('.node,.hit') && e.scrollWidth > e.clientWidth + 3 && e.clientWidth) out.push(where + ' текст не вліз: ' + e.className + ' ' + e.textContent.slice(0, 24)); }); };
 const run = async depth => { const out = [], seen = {}; if (!depth) K.set({lv: {...K.P.lv, [topic]: n}, easy: {}}); K.start(topic, n); let guard = 0, i = 0; wide.out = out;
 while (K.view === 'play' && guard++ < 60) { const q = K.q, S = K.S, at = `${topic} ${n} ${q.sk}`; wide(at); seen[q.sk] = 1; const bad = (i++ * 7 + n) % 10 < badShare * 10;
  if (q.k === 'lesson') { c('[data-do=next]').click(); continue; }
  if (q.k === 'trace') { const cv = c('#trace'), r = cv.getBoundingClientRect(), ev = (t, x, y) => cv.dispatchEvent(new PointerEvent(t, {bubbles: true, cancelable: true, pointerId: 1, pointerType: 'touch', buttons: 1, pressure: .5, clientX: r.left + x * r.width, clientY: r.top + y * r.height})); if (r.width < 180 || r.right > innerWidth + 1) out.push(at + ' полотно не влізло: ' + r.width);
   ev('pointerdown', .5, .02); ev('pointerup', .5, .02); if (S.done) out.push(at + ' зараховано одним дотиком'); ev('pointerdown', 0, 0); for (let y = 0; y <= 1; y += .06) { ev('pointermove', 0, y); ev('pointermove', 1, y); } ev('pointerup', 1, 1); }
  else if (q.k === 'tap') { [...document.querySelectorAll('.obj')].forEach(x => x.click()); }
  else if (q.k === 'pick') { if (bad) { const w = [...document.querySelectorAll('.choice')].filter((_, j) => j !== q.a); w.slice(0, 2).forEach(x => x.click()); if (S.bad !== Math.min(2, w.length)) out.push(at + ' помилка не зарахована'); } c(`.choice[data-i="${q.a}"]`).click(); }
  else if (q.k === 'build') { const put = v => { const t = [...document.querySelectorAll('.tile')].find((x, j) => q.tiles[j] === v && !S.sel.includes(j)); t.click(); }; if (bad) { const o = [...q.tiles.keys()].slice(0, q.a.length); if (o.map(j => q.tiles[j]).join('|') !== q.a.join('|')) { o.forEach(j => document.querySelectorAll('.tile')[j].click()); await W(1000); if (S.lock || S.bad < 1 || (S.bad > 1 && !q.ghost)) out.push(at + ' збірка зависла'); if (q.ghost && S.sel.some((j, x) => q.tiles[j] !== q.a[x])) out.push(at + ' зразок прийняв не ту літеру'); } } for (let j = S.sel.length; j < q.a.length; j++) put(q.a[j]); }
  else if (q.k === 'pair') { if (bad) { c('.pair[data-k="0"][data-side="0"]').click(); c('.pair[data-k="1"][data-side="1"]').click(); } q.p.forEach((_, k) => { c(`.pair[data-k="${k}"][data-side="0"]`).click(); c(`.pair[data-k="${k}"][data-side="1"]`).click(); }); }
  else { if (bad) { c('.key[data-n="9"]').click(); c('.key[data-n="9"]').click(); c('.key[data-n="9"]').click(); c('.key[data-n="ok"]').click(); } String(q.a).split('').forEach(d => c(`.key[data-n="${d}"]`).click()); c('.key[data-n="ok"]').click(); }
  if (!S.done) { out.push(at + ' правильну відповідь не прийнято'); return {out, seen}; } wide(at + ' після'); c('#foot [data-do=next]').click(); if (i % 6 === 0) await W(5); }
 if (K.view === 'again') { seen.again = 1; wide(`${topic} ${n} ще раз`); if (K.P.lv[topic] !== n) out.push(`${topic} ${n}: рівень відкрився, хоча дитина вгадувала`); if (depth) out.push(`${topic} ${n}: другий раз не пускає далі`); else { const r2 = await run(1); r2.out.push(...out); Object.assign(r2.seen, seen); return r2; } }
 if (K.view !== 'win') { out.push(`${topic} ${n}: рівень не завершився`); return {out, seen}; }
 let g; while ((g = c('.giftbox'))) g.click(); await W(20); if (!c('#after [data-do=play]')) out.push(`${topic} ${n}: немає кнопки далі`); wide(`${topic} ${n} перемога`); if (K.P.lv[topic] !== n + 1) out.push(`${topic} ${n}: рівень не відкрився`); const m = c('#modal'); if (!m.hidden) m.querySelector('[data-do]').click(); await W(1600 * !!K.pg); K.map(topic, Math.floor((n - 1) / 20)); wide(`${topic} ${n} карта`); return {out, seen}; }; return run(0); }"""
errs, sk = [], {}
with sync_playwright() as p:
    b = p.chromium.launch(); c = b.new_context(viewport={'width': W, 'height': H}, has_touch=W < 800, is_mobile=W < 800, service_workers='block'); g = c.new_page()
    g.on('pageerror', lambda e: errs.append('СКРИПТ: ' + str(e))); g.on('console', lambda m: errs.append('КОНСОЛЬ: ' + m.text) if m.type == 'error' else None)
    g.on('response', lambda r: errs.append(f'{r.status} {r.url}') if r.status >= 400 else None)
    g.goto(url); g.wait_for_function('window.__kaland')
    for i, n in enumerate(LV):
        r = g.evaluate(BOT, [topic, n, .33]); errs += r['out']; sk.update(r['seen'])
        if shots and i % 6 == 3: g.evaluate('([t,n])=>window.__kaland.start(t,n)', [topic, n]); g.wait_for_timeout(500); g.screenshot(path=f'{shots}/{topic}-{n}-{W}.png')
    st = g.evaluate('({s:Object.keys(window.__kaland.P.stickers).length,p:window.__kaland.P.pages.length,played:KA.played,failed:KA.failed})'); b.close()
u = list(dict.fromkeys(errs)); print(f'{topic} {size}: рівнів {len(LV)}, типів завдань {len(sk)}, {json.dumps(st)}, проблем {len(u)}'); print('\n'.join(u[:14])); sys.exit(bool(u))
