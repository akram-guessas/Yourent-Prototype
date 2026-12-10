import pathlib, json
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]
URL = (ROOT / 'prototype_myrent_irisbox_v5.html').as_uri()
OUT = ROOT / 'review' / 'shots'
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True)
    ctx = b.new_context(viewport={'width': 1440, 'height': 900})
    pg = ctx.new_page()
    pg.goto(URL); pg.wait_for_timeout(1200)
    # real clicks path
    pg.click('#screen_row [data-a=go][data-v=myrent]'); pg.wait_for_timeout(600)
    pg.screenshot(path=str(OUT / 'nav_click_myrent_blocked.png'))
    print(pg.evaluate("Array.from(document.getElementById('odoo').contentDocument.querySelectorAll('.o_yr_al_line > *')).map(e=>e.innerText)"))
    info = pg.evaluate("""(()=>{const d=document.getElementById('odoo').contentDocument;const out=[];d.querySelectorAll('*').forEach(e=>{if(e.scrollHeight>e.clientHeight+20&&['auto','scroll'].includes(getComputedStyle(e).overflowY))out.push([e.className.toString().slice(0,60),e.scrollHeight,e.clientHeight])});return {out, de:[d.documentElement.scrollHeight,d.documentElement.clientHeight], ifr:document.getElementById('odoo').getBoundingClientRect().height}})()""")
    print(json.dumps(info))
    pg.click('#screen_row [data-a=case][data-v=refused]'); pg.wait_for_timeout(600)
    pg.click('#screen_row [data-a=case][data-v=blocked]'); pg.wait_for_timeout(600)
    print(pg.evaluate("Array.from(document.getElementById('odoo').contentDocument.querySelectorAll('.o_yr_al_line > *')).map(e=>e.innerText)"))
    pg.click('#screen_row [data-a=mode][data-v=today]'); pg.wait_for_timeout(400)
    pg.click('#screen_row [data-a=mode][data-v=prop]'); pg.wait_for_timeout(400)
    print(pg.evaluate("Array.from(document.getElementById('odoo').contentDocument.querySelectorAll('.o_yr_al_line > *')).map(e=>e.innerText)"))
    pg.screenshot(path=str(OUT / 'nav_click_myrent_blocked_after_toggle.png'))
    pg.click('#screen_row [data-a=go][data-v=irisbox]'); pg.wait_for_timeout(600)
    print(pg.evaluate("Array.from(document.getElementById('odoo').contentDocument.querySelectorAll('.o_yr_al_line > *')).map(e=>e.innerText)"))
    pg.screenshot(path=str(OUT / 'nav_click_irisbox_blocked.png'))
    b.close()
