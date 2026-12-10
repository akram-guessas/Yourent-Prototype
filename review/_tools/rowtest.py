import pathlib, json
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]
URL = (ROOT / 'prototype_myrent_irisbox_v5.html').as_uri()
OUT = ROOT / 'review' / 'shots3'
FD = "document.getElementById('odoo').contentDocument"
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True)
    pg = b.new_context(viewport={'width': 1440, 'height': 900}).new_page()
    pg.goto(URL + '#run=vpanel:close'); pg.wait_for_timeout(1200)
    fr = pg.frame_locator('#odoo')
    for mode in ('today', 'prop'):
        pg.evaluate(f"(()=>{{const A=PROTO_API.A;A.go('myrent');A.case('blocked');A.mode('{mode}');A.tab('Registration Data');}})()"); pg.wait_for_timeout(300)
        row = fr.locator('[name=tenant_ids] tr.o_data_row').first
        row.scroll_into_view_if_needed(); pg.wait_for_timeout(200)
        bb = row.bounding_box()
        el = pg.evaluate(f"(()=>{{const r={FD}.querySelector('[name=tenant_ids] tr.o_data_row').getBoundingClientRect();const e={FD}.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return e.tagName+'.'+e.className+' | '+(e.closest('[name]')||{{getAttribute(){{return ''}}}}).getAttribute('name')}})()")
        top = pg.evaluate(f"(()=>{{const r={FD}.querySelector('[name=tenant_ids] tr.o_data_row').getBoundingClientRect();const f=document.getElementById('odoo').getBoundingClientRect();const e=document.elementFromPoint(f.left+r.left+r.width/2,f.top+r.top+r.height/2);return e.tagName+'#'+e.id+'.'+e.className}})()")
        row.click(); pg.wait_for_timeout(400)
        dlg = pg.evaluate(f"!!{FD}.querySelector('.o_dialog')")
        pg.screenshot(path=str(OUT / f'rowtest_{mode}.png'))
        print(mode, bb, el, '| top:', top, '| dialog:', dlg)
    b.close()
