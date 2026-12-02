import asyncio, base64, json, os, math, shutil, time
MARKS = {}
from playwright.async_api import async_playwright
OUT = 'd:/buildchallenge4.0/video/clips'
INIT = r"""
window.addEventListener('DOMContentLoaded', () => {
  const st = document.createElement('style');
  st.textContent = `::-webkit-scrollbar{display:none} html{scroll-behavior:auto!important}
  #fc{position:fixed;left:0;top:0;z-index:99999;pointer-events:none;width:30px;height:30px;transform:translate(-100px,-100px);filter:drop-shadow(0 3px 6px rgba(0,0,0,.6))}
  #fr{position:fixed;z-index:99998;pointer-events:none;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;border:3px solid #22d3ee;opacity:0}
  #fr.go{animation:fr .5s ease-out}
  @keyframes fr{0%{transform:scale(.3);opacity:1}100%{transform:scale(1.6);opacity:0}}`;
  document.head.appendChild(st);
  const c = document.createElement('div'); c.id='fc';
  c.innerHTML = '<svg viewBox="0 0 24 24" width="30" height="30"><path d="M4 2l15 11-6.5 1.2L16 21l-3 1.4-3.4-6.9L4 20z" fill="#fff" stroke="#000" stroke-width="1.3" stroke-linejoin="round"/></svg>';
  const r = document.createElement('div'); r.id='fr';
  document.body.append(c, r);
  addEventListener('mousemove', e => { c.style.transform = `translate(${e.clientX-4}px,${e.clientY-2}px)`; }, true);
  addEventListener('mousedown', e => { r.style.left=e.clientX+'px'; r.style.top=e.clientY+'px'; r.classList.remove('go'); void r.offsetWidth; r.classList.add('go'); }, true);
});
Object.defineProperty(navigator, 'share', { value: undefined });
"""

class Rec:
    def __init__(s, page, cdp): s.page, s.cdp, s.frames, s.on = page, cdp, [], False
    async def handler(s, ev):
        await s.cdp.send('Page.screencastFrameAck', {'sessionId': ev['sessionId']})
        if s.on: s.frames.append((ev['metadata']['timestamp'], ev['data']))
    def mark(s, label):
        MARKS.setdefault(s.name, {})[label] = round(time.time() - s.t0, 2)
    async def start(s, name):
        s.name, s.frames, s.on = name, [], True
        s.t0 = time.time()
        await s.cdp.send('Page.startScreencast', {'format': 'jpeg', 'quality': 90, 'maxWidth': 1920, 'maxHeight': 1080, 'everyNthFrame': 1})
    async def stop(s):
        await s.page.wait_for_timeout(150)
        s.on = False
        await s.cdp.send('Page.stopScreencast')
        d = f'{OUT}/{s.name}'; shutil.rmtree(d, ignore_errors=True); os.makedirs(d)
        t0 = s.frames[0][0]; end = s.frames[-1][0]
        off = t0 - s.t0  # screencast epoch vs wall clock start
        MARKS.setdefault(s.name, {})['_first_frame_offset'] = round(off, 2)
        # resample to 30 fps
        n = int((end - t0) * 30) + 1; j = 0
        for i in range(n):
            t = t0 + i / 30
            while j + 1 < len(s.frames) and s.frames[j + 1][0] <= t: j += 1
            open(f'{d}/{i:05d}.jpg', 'wb').write(base64.b64decode(s.frames[j][1]))
        print(s.name, 'frames', len(s.frames), '->', n, f'({n/30:.1f}s)')
        return n

import sys
ONLY_HERO = 'hero' in sys.argv
mx, my = 800, 450
async def move(page, x, y, ms=650):
    global mx, my
    sx, sy = mx, my; steps = max(8, ms // 16)
    for i in range(1, steps + 1):
        k = i / steps; e = 1 - (1 - k) ** 3 if k < 1 else 1
        e = k * k * (3 - 2 * k)
        await page.mouse.move(sx + (x - sx) * e, sy + (y - sy) * e)
        await page.wait_for_timeout(16)
    mx, my = x, y
async def click(page, sel, ms=650, pause=120):
    b = await page.locator(sel).first.bounding_box()
    await move(page, b['x'] + b['width'] / 2, b['y'] + b['height'] / 2, ms)
    await page.wait_for_timeout(pause)
    await page.mouse.down(); await page.wait_for_timeout(70); await page.mouse.up()
async def smooth_scroll(page, y, ms=1200):
    await page.evaluate("""([y,ms]) => new Promise(res => { const s=scrollY, t0=performance.now();
      const f=t=>{const k=Math.min(1,(t-t0)/ms), e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2; scrollTo(0,s+(y-s)*e); k<1?requestAnimationFrame(f):res();}; requestAnimationFrame(f); })""", [y, ms])
async def ytop(page, sel, off=84):
    return await page.evaluate("([s,o]) => document.querySelector(s).getBoundingClientRect().top + scrollY - o", [sel, off])
async def wait_done(page):
    await page.wait_for_function("document.querySelector('#analyzeBtn span').textContent==='Analyze with AI'", timeout=60000)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 1600, 'height': 900}, device_scale_factor=1.2)
        await ctx.grant_permissions(['clipboard-read', 'clipboard-write'], origin='http://127.0.0.1:3000')
        await ctx.add_init_script(INIT)
        page = await ctx.new_page()
        cdp = await ctx.new_cdp_session(page)
        rec = Rec(page, cdp); cdp.on('Page.screencastFrame', rec.handler)
        await page.goto('http://127.0.0.1:3000/')
        await page.wait_for_selector('#aiChip.ready', timeout=180000)
        # prewarm OCR + model
        await page.evaluate("Tesseract.recognize('samples/scam-sms.png','eng')")
        await page.click('[data-sample=legit]'); await page.click('#analyzeBtn'); await wait_done(page)
        await page.reload(); await page.wait_for_selector('#aiChip.ready', timeout=180000)
        await page.mouse.move(mx, my); await page.wait_for_timeout(1500)

        # HERO
        await page.evaluate('scrollTo(0,0)'); await page.wait_for_timeout(600)
        await rec.start('hero'); await page.wait_for_timeout(2600)
        await smooth_scroll(page, await ytop(page, '#analyze', 96), 1600)
        await page.wait_for_timeout(600); await rec.stop()
        if ONLY_HERO: await b.close(); return

        # BANK: type + analyze
        await rec.start('bank')
        await page.wait_for_timeout(300)
        await click(page, '#msg', 700)
        await page.keyboard.type(open('d:/buildchallenge4.0/video/bank.txt', encoding='utf-8').read().strip(), delay=9)
        await page.wait_for_timeout(350)
        rec.mark('typed')
        await click(page, '#analyzeBtn', 650); rec.mark('click')
        await wait_done(page); rec.mark('result'); await page.wait_for_timeout(2200)
        f = await page.locator('.flag.c-link').first.bounding_box()
        await move(page, f['x'] + 40, f['y'] + f['height'] / 2, 700)
        await page.wait_for_timeout(1800); await rec.stop()

        # SCROLL REPORT
        await rec.start('scroll'); await page.wait_for_timeout(200)
        await move(page, 1350, 700, 500)
        await smooth_scroll(page, await ytop(page, '#signals', 140), 1500)
        await page.wait_for_timeout(1800)
        await smooth_scroll(page, await ytop(page, '#reasons', 150), 1500)
        await page.wait_for_timeout(1600); await rec.stop()

        # ASSIST (LLM)
        await rec.start('assist'); await page.wait_for_timeout(200)
        await smooth_scroll(page, await ytop(page, '#result', 100), 1300)
        await page.wait_for_timeout(300)
        await click(page, '#assistGo', 700); rec.mark('ask1')
        await page.wait_for_selector('#chat .caret', timeout=120000); rec.mark('stream1')
        await page.wait_for_selector('#chatTools:not(.hidden)', timeout=120000); rec.mark('done1')
        await page.wait_for_timeout(1500)
        await click(page, '[data-q^="I already clicked"]', 700); rec.mark('ask2')
        await page.wait_for_selector('#chat .caret', timeout=120000); rec.mark('stream2')
        await page.wait_for_function("!document.querySelector('#chat .caret') && !document.querySelector('#chat .thinking')", timeout=120000); rec.mark('done2')
        await page.wait_for_timeout(2000); await rec.stop()

        # OCR
        await page.evaluate("scrollTo(0,0)"); await page.evaluate(f"scrollTo(0,{await ytop(page, '#analyze', 96)})")
        await page.wait_for_timeout(400)
        await rec.start('ocr'); await page.wait_for_timeout(250)
        await click(page, '[data-tab=image]', 600); await page.wait_for_timeout(350)
        await click(page, '#sampleShot', 600); await page.wait_for_timeout(500)
        await click(page, '#analyzeBtn', 600); rec.mark('click')
        await wait_done(page); rec.mark('result'); await page.wait_for_timeout(2600); await rec.stop()

        # LEGIT
        await click(page, '[data-tab=text]', 300); await page.wait_for_timeout(300)
        await rec.start('legit'); await page.wait_for_timeout(250)
        await click(page, '[data-sample=legit]', 600); await page.wait_for_timeout(350)
        await click(page, '#analyzeBtn', 600); rec.mark('click')
        await wait_done(page); rec.mark('result'); await page.wait_for_timeout(2400); await rec.stop()

        # VI + share
        await rec.start('vi'); await page.wait_for_timeout(200)
        await click(page, '[data-sample=vi]', 600); await page.wait_for_timeout(300)
        await click(page, '#analyzeBtn', 600); rec.mark('click')
        await wait_done(page); rec.mark('result'); await page.wait_for_timeout(1800)
        await click(page, '#speakBtn', 650); rec.mark('speak'); await page.wait_for_timeout(1300)
        await click(page, '#shareBtn', 550); rec.mark('share'); await page.wait_for_timeout(2200); await rec.stop()

        # DOJO
        await rec.start('dojo'); await page.wait_for_timeout(200)
        await smooth_scroll(page, await ytop(page, '#dojo', 70), 1400); await page.wait_for_timeout(500)
        await click(page, '.btn-scam', 700); await page.wait_for_timeout(1700)
        await click(page, '#dojoNext', 600); await page.wait_for_timeout(900)
        await click(page, '.btn-legit', 700); await page.wait_for_timeout(1700)
        await click(page, '#dojoNext', 600); await page.wait_for_timeout(900)
        await click(page, '.btn-scam', 700); await page.wait_for_timeout(1500); await rec.stop()

        # TECH section still
        await page.evaluate(f"scrollTo(0,{await ytop(page, '#how', 60)})"); await page.mouse.move(-50, -50)
        await rec.start('how'); await page.wait_for_timeout(1500); await rec.stop()
        await b.close()
        json.dump(MARKS, open('d:/buildchallenge4.0/video/clips/marks.json', 'w'), indent=1)
asyncio.run(main())
