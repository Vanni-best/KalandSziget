"""Перевірка звуку в справжньому браузері: python tools/sound_test.py http://localhost:8123
Ламає звук навмисно (завислий програвач, згорнута вкладка, вимкнений звук, немає інтернету, немає файлу) і дивиться, чи гра відновлюється."""
import sys
from concurrent.futures import ThreadPoolExecutor
from playwright.sync_api import sync_playwright
url = sys.argv[1]
def case(name):
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--autoplay-policy=user-gesture-required']); c = b.new_context(viewport={'width': 390, 'height': 800}, service_workers='allow'); g = c.new_page()
        g.goto(url); g.wait_for_function('window.__kaland'); st = lambda: g.evaluate('({played:KA.played,failed:KA.failed,on:KA.on,busy:KA.busy,err:KA.lastError})')
        quiet = lambda ms=15000: g.wait_for_function('!KA.busy', timeout=ms); ok = False; note = ''
        if name == 'перший дотик':
            g.click('[data-do=play]'); g.wait_for_timeout(300); quiet(); s = st(); ok = s['played'] >= 2 and s['failed'] == 0; note = s
        elif name == 'завислий програвач':
            g.evaluate("""() => { const o = HTMLMediaElement.prototype.play; let n = 0; HTMLMediaElement.prototype.play = function () { if (/^blob/.test(this.src) && !this.volume_ && n++ < 1) return new Promise(() => {}); return o.call(this); }; }""")
            g.click('.hero-art'); g.wait_for_timeout(300); quiet(25000); s = st(); ok = s['played'] >= 1; note = s
        elif name == 'згорнута вкладка':
            g.click('.hero-art'); g.wait_for_timeout(400); g.evaluate("() => { Object.defineProperty(document, 'hidden', {value: true, configurable: true}); document.dispatchEvent(new Event('visibilitychange')); }"); stopped = not st()['busy']
            g.evaluate("() => { Object.defineProperty(document, 'hidden', {value: false, configurable: true}); document.dispatchEvent(new Event('visibilitychange')); }"); a = st()['played']; g.click('.hero-art'); g.wait_for_timeout(300); quiet(); s = st(); ok = stopped and s['played'] > a; note = s
        elif name == 'вимкнений звук':
            g.click('#soundToggle'); off = not st()['on']; g.click('[data-do=play]'); g.wait_for_timeout(300); silent = st()['played'] == 0; g.click('.audio'); g.wait_for_timeout(300); quiet(); back = st()['on'] and st()['played'] > 0
            g.click('#soundToggle'); g.reload(); g.wait_for_function('window.__kaland'); ok = off and silent and back and st()['on']; note = [off, silent, back, st()['on']]
        elif name == 'без інтернету':
            g.wait_for_function('navigator.serviceWorker.controller', timeout=15000); g.reload(); g.wait_for_function('window.__kaland'); g.click('.hero-art'); g.wait_for_timeout(300); quiet(); c.set_offline(True); g.reload(); g.wait_for_function('window.__kaland'); g.click('.hero-art'); g.wait_for_timeout(300); quiet(); s = st(); ok = s['played'] >= 1 and s['failed'] == 0; note = s
        elif name == 'немає файлу':
            c.close(); c = b.new_context(service_workers='block'); g = c.new_page(); g.route('**/audio/v/**', lambda r: r.abort()); g.goto(url); g.wait_for_function('window.__kaland'); g.click('[data-do=play]'); g.wait_for_function("document.querySelector('.audio.call')", timeout=15000); g.click('[data-do=next]'); ok = g.evaluate("window.__kaland.play.i") == 1; note = 'кнопка звуку блимає, гра йде далі'
        elif name == 'кожен екран озвучений':
            n = 0
            for sel in ['[data-do=map][data-t=count]', '.node.now', '!', '[data-do=album]', '[data-do=closet]', '[data-do=scene]']:
                if sel == '!': g.click('[data-do=quit]'); g.click('.back[data-do=home]'); continue      # вихід навмисно мовчазний
                a = st()['played']; g.locator(sel).first.click(); g.wait_for_function(f'KA.played > {a}', timeout=12000); n += 1 if st()['played'] > a else 0
            ok = n == 5; note = n
        b.close(); return name, ok, note
def safe(n):
    try: return case(n)
    except Exception as e: return n, False, str(e)[:200]
N = ['перший дотик', 'завислий програвач', 'згорнута вкладка', 'вимкнений звук', 'без інтернету', 'немає файлу', 'кожен екран озвучений']
with ThreadPoolExecutor(4) as ex: R = list(ex.map(safe, N))
for n, ok, note in R: print('✅' if ok else '❌', n, '' if ok and not isinstance(note, str) else note)
sys.exit(not all(r[1] for r in R))
