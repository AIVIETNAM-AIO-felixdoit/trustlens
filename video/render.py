import json, os, sys, time
from playwright.sync_api import sync_playwright
V = 'd:/buildchallenge4.0/video'
meta = json.load(open(f'{V}/vo/meta.json'))
nf = {c: len(os.listdir(f'{V}/clips/{c}')) for c in os.listdir(f'{V}/clips') if os.path.isdir(f'{V}/clips/{c}')}
mode = sys.argv[1]  # 'preview' or 'full'
FPS = 30
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 1920, 'height': 1080})
    pg.add_init_script(f'window.META={json.dumps(meta)};window.NFRAMES={json.dumps(nf)};')
    pg.on('pageerror', lambda e: print('ERR', e))
    pg.goto('http://127.0.0.1:3000/video/compose.html')
    pg.evaluate('document.fonts.ready')
    pg.wait_for_timeout(800)
    end = pg.evaluate('END')
    if mode == 'preview':
        ts = [float(x) for x in sys.argv[2].split(',')]
        os.makedirs(f'{V}/preview', exist_ok=True)
        for t in ts:
            pg.evaluate(f'render({t})'); pg.screenshot(path=f'{V}/preview/p_{t:05.1f}.jpg', type='jpeg', quality=80)
    else:
        out = f'{V}/frames'; os.makedirs(out, exist_ok=True)
        n = int(end * FPS); t0 = time.time()
        for i in range(n):
            pg.evaluate(f'render({i / FPS})')
            pg.screenshot(path=f'{out}/{i:05d}.jpg', type='jpeg', quality=93)
            if i % 300 == 0: print(i, n, round(time.time() - t0), 's', flush=True)
    b.close()
