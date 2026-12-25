"""Шлях дитини, яка не знає жодної букви: python tools/start_test.py http://localhost:8123
Щоразу тисне велику кнопку на головній і дивиться, що гра пропонує: слова мають з'явитися лише після всього алфавіту,
а кожна тема має йти рівень за рівнем. Окремо перевіряє замки, повтор після вгадування та перехід зі старого збереження."""
import json, sys
from playwright.sync_api import sync_playwright
url = sys.argv[1]; bad = []
def ok(name, cond, info=''):
    print(('✔ ' if cond else '✘ ') + name, info); bad.append(name) if not cond else None
with sync_playwright() as p:
    b = p.chromium.launch(); c = b.new_context(viewport={'width': 390, 'height': 800}, has_touch=True, is_mobile=True, service_workers='block'); g = c.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e))); g.goto(url); g.wait_for_function('window.__kaland')
    r = g.evaluate("""() => { const K = __kaland, seen = {}, out = [], order = []; let firstWord = 0, abcAt = 0;
      for (let i = 1; i <= 1500; i++) { K.home(); const b = document.querySelector('.hero [data-do=play]'), t = b.dataset.t, n = +b.dataset.n; if (i <= 14) order.push(t + n);
        if (K.need(t, n)) out.push('велика кнопка веде на замок: ' + t + n); if (n !== (seen[t] || 0) + 1) out.push('пропуск рівня ' + t + n); seen[t] = n;
        if (t === 'words' && !firstWord) { firstWord = i; if (K.P.lv.letters <= KL.ABC_END) out.push('слова раніше за алфавіт'); }
        if (t === 'letters' && n === KL.ABC_END) abcAt = i; K.set({lv: {...K.P.lv, [t]: n + 1}}); }
      return {out: out.slice(0, 5), order, firstWord, abcAt, seen}; }""")
    ok('порядок без пропусків, слова лише після алфавіту', not r['out'] and r['firstWord'] > r['abcAt'] > 0, json.dumps(r, ensure_ascii=False))
    g.evaluate("localStorage.clear()"); g.reload(); g.wait_for_function('window.__kaland')
    g.click('.game-card[data-t=words]'); ok('нова дитина: Szókirakó зачинено, підсвічено букви', g.evaluate("__kaland.view==='home' && !!document.querySelector('.game-card[data-t=letters].look')") and g.locator('.game-card[data-t=words].locked').count() == 1)
    g.evaluate("__kaland.set({lv:{letters:KL.ABC_END}});__kaland.home()"); g.click('.game-card[data-t=words]'); ok('на останній букві ще зачинено', g.evaluate("__kaland.view") == 'home')
    WIN = """async (guess) => { const K = __kaland, W = ms => new Promise(r => setTimeout(r, ms)); let g = 0; while (K.view === 'play' && g++ < 40) { const q = K.q; if (KL.FREE.has(q.k)) K.play.i++; else { if (guess && q.k === 'pick' && !q.again) document.querySelector(`.choice:not([data-i="${q.a}"])`).click();
        if (q.k === 'pick') document.querySelector(`.choice[data-i="${q.a}"]`).click(); else if (q.k === 'pair') q.p.forEach((_, k) => [0, 1].forEach(s => document.querySelector(`.pair[data-k="${k}"][data-side="${s}"]`).click())); else return 'незнайоме ' + q.k; K.play.i++; }
        const m = document.querySelector('#foot'); m.innerHTML = '<button data-do="next">x</button>'; K.play.i--; m.firstChild.click(); await W(1); } return K.view; }"""
    g.evaluate("__kaland.start('letters',KL.ABC_END)"); v = g.evaluate(WIN, False); txt = g.inner_text('#screen'); g.evaluate("__kaland.home()"); g.click('.game-card[data-t=words]')
    ok('після останньої букви відчинено', v == 'win' and 'Kinyílt a Szókirakó' in txt and g.evaluate("__kaland.view") == 'map', v)
    g.evaluate("localStorage.clear()"); g.reload(); g.wait_for_function('window.__kaland')
    g.evaluate("__kaland.start('letters',2)"); g.evaluate("__kaland.set({lv:{letters:2}})"); g.evaluate("__kaland.start('letters',2)")
    v1 = g.evaluate(WIN, True); same = g.evaluate("__kaland.P.lv.letters"); g.evaluate("__kaland.start('letters',2)"); v2 = g.evaluate(WIN, True)
    ok('вгадувала: той самий рівень ще раз, на другий раз пускає', (v1, same, v2, g.evaluate("__kaland.P.lv.letters")) == ('again', 2, 'win', 3), (v1, same, v2))
    g.evaluate("""localStorage.setItem('kalandSzigetV2', JSON.stringify({v:2,stars:41,lv:{count:5,letters:4,words:3,math:4,tales:300,treasure:3},st:{count:'3213'},stickers:{kutya:2},gifts:1}))"""); g.reload(); g.wait_for_function('window.__kaland')
    m = g.evaluate("({lv:__kaland.P.lv,s:__kaland.P.stars,k:__kaland.P.stickers.kutya})"); ok('старе збереження: легкий початок, зірки й наклейки цілі', m['lv']['letters'] == m['lv']['words'] == m['lv']['count'] == 1 and m['lv']['tales'] == 300 and m['s'] == 41 and m['k'] == 2, json.dumps(m))
    g.evaluate("__kaland.set({lv:{count:9}})"); g.reload(); g.wait_for_function('window.__kaland'); ok('вдруге прогрес не скидається', g.evaluate("__kaland.P.lv.count") == 9)
    ok('без помилок скриптів', not err, err[:3]); b.close()
sys.exit(bool(bad))
