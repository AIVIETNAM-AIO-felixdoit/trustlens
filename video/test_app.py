import time, json
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width':1600,'height':1000})
    logs=[]
    pg.on('console', lambda m: logs.append(f'{m.type}: {m.text}'))
    pg.on('pageerror', lambda e: logs.append(f'PAGEERROR {e}'))
    pg.goto('http://127.0.0.1:8765/')
    t=time.time()
    pg.wait_for_selector('#aiChip.ready', timeout=180000)
    print('model ready in', round(time.time()-t,1),'s')
    for k in ['bank','parcel','job','family','legit','vi']:
        pg.click(f'[data-sample={k}]'); pg.click('#analyzeBtn')
        pg.wait_for_function("document.querySelector('#analyzeBtn span').textContent==='Analyze with AI'")
        time.sleep(1.3)
        print(k, pg.inner_text('#gNum'), pg.inner_text('#verdict'), '|', pg.eval_on_selector_all('.sig b', 'e=>e.map(x=>x.textContent).join(" ")'), '|', pg.inner_text('.muted') if False else '')
    pg.screenshot(path='C:/Users/DELL/AppData/Local/Temp/claude/0dce64bdbf602487/fa02b699-b0c9-4e3a-be54-561da2f6888d/scratchpad/t1.png', full_page=True)
    print('\n'.join(logs[:20]))
    b.close()
