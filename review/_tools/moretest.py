import pathlib, json
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]
URL = (ROOT / 'prototype_myrent_irisbox_v5.html').as_uri()
OUT = ROOT / 'review' / 'shots3'
FD = "document.getElementById('odoo').contentDocument"
res = []
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True)
    pg = b.new_context(viewport={'width': 1440, 'height': 900}).new_page()
    pg.goto(URL); pg.wait_for_timeout(1200)
    fr = pg.frame_locator('#odoo')
    pg.click('#screen_row [data-a=go][data-v=myrent]'); pg.wait_for_timeout(600)  # panel opens: 2 + "+4 more"
    fr.locator('[data-more]').first.click(); pg.wait_for_timeout(400)
    pg.screenshot(path=str(OUT / 'more_list_open.png'))
    rows = pg.evaluate(f"Array.from({FD}.querySelectorAll('.o_popover[data-kind=more] .o_yr_alrow')).map(e=>e.innerText.replace(/\\s+/g,' '))")
    res.append({'rows': rows})
    fr.locator('.o_popover[data-kind=more] .o_yr_alrow').nth(2).click(); pg.wait_for_timeout(500)
    res.append({'after_row2_dialog': pg.evaluate(f"(()=>{{const d={FD}.querySelector('.o_dialog');return d?d.innerText.slice(0,80):null}})()")})
    pg.screenshot(path=str(OUT / 'more_list_row_click.png'))
    b.close()
print(json.dumps(res, ensure_ascii=False, indent=1))
