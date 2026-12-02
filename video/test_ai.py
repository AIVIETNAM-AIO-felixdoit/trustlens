import time
from playwright.sync_api import sync_playwright
S='C:/Users/DELL/AppData/Local/Temp/claude/0dce64bdbf602487/fa02b699-b0c9-4e3a-be54-561da2f6888d/scratchpad'
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1600,'height':1000})
    pg.on('pageerror', lambda e: print('ERR',e))
    pg.goto('http://127.0.0.1:3000/'); pg.wait_for_selector('#aiChip.ready', timeout=120000)
    pg.click('[data-sample=vi]'); pg.click('#analyzeBtn'); pg.wait_for_selector('#assist:not(.hidden)', timeout=20000)
    t=time.time(); pg.click('#assistGo')
    pg.wait_for_selector('#chatTools:not(.hidden)', timeout=90000)
    print('explain', round(time.time()-t,1),'s:', pg.inner_text('#chat .msg.ai'))
    t=time.time(); pg.click('[data-q^="I already clicked"]')
    pg.wait_for_function("document.querySelectorAll('#chat .msg.ai').length==2 && !document.querySelector('#chat .caret') && !document.querySelector('#chat .thinking')", timeout=90000)
    print('\nfollowup', round(time.time()-t,1),'s:', pg.inner_text('#chat .msg.ai:last-child'))
    pg.locator('#report').screenshot(path=S+'/ai.png')
    b.close()
