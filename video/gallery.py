import asyncio
from playwright.async_api import async_playwright
W,H=1500,1000
async def done(p): await p.wait_for_function("document.querySelector('#analyzeBtn span').textContent==='Analyze with AI'", timeout=90000)
async def top(p,sel,off): await p.evaluate("([s,o])=>scrollTo(0,document.querySelector(s).getBoundingClientRect().top+scrollY-o)",[sel,off]); await p.wait_for_timeout(700)
async def main():
    async with async_playwright() as pw:
        b=await pw.chromium.launch(); p=await b.new_page(viewport={'width':W,'height':H},device_scale_factor=1)
        await p.add_init_script("document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='::-webkit-scrollbar{display:none}';document.head.append(s)})")
        await p.goto('http://127.0.0.1:3000/'); await p.wait_for_selector('#aiChip.ready',timeout=180000)
        await p.wait_for_timeout(1500); await p.screenshot(path='gallery/1_hero.png')
        await p.click('[data-sample=bank]'); await p.click('#analyzeBtn'); await done(p)
        await top(p,'#analyze',20); await p.screenshot(path='gallery/2_scam_result.png')
        await top(p,'#signals',60); await p.screenshot(path='gallery/3_explainable.png')
        await top(p,'#result',20); await p.click('#assistGo')
        await p.wait_for_selector('#chatTools:not(.hidden)',timeout=120000)
        await p.click('[data-q^="I already clicked"]'); await p.wait_for_timeout(1500)
        await p.wait_for_function("!document.querySelector('#chat .caret') && !document.querySelector('#chat .thinking')",timeout=120000)
        await top(p,'#assist',40); await p.screenshot(path='gallery/4_ai_assistant.png')
        await top(p,'#analyze',20); await p.click('[data-sample=vi]'); await p.click('#analyzeBtn'); await done(p)
        await top(p,'#analyze',20); await p.screenshot(path='gallery/5_vietnamese.png')
        await top(p,'#dojo',20); await p.wait_for_timeout(500); await p.screenshot(path='gallery/6_scam_dojo.png')
        await b.close()
asyncio.run(main())
