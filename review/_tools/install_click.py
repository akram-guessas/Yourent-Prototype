import pathlib, json
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]
URL = (ROOT / 'prototype_myrent_irisbox_v5.html').as_uri()
OUT = ROOT / 'review' / 'shots3'
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True)
    pg = b.new_context(viewport={'width': 1440, 'height': 900}).new_page()
    pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    pg.on('console', lambda m: errs.append(m.type + ': ' + m.text[:200]) if m.type in ('error', 'warning') else None)
    pg.goto(URL); pg.wait_for_timeout(1200)
    pg.locator('main#scene [data-a=go][data-v=install]').first.click(); pg.wait_for_timeout(600)
    pg.screenshot(path=str(OUT / 'guide_install_click.png'))
    st = pg.evaluate('JSON.stringify(PROTO_API.S())')
    # Escape inside a dialog, then pin popup on lease
    pg.evaluate("PROTO_API.A.go('myrent')"); pg.wait_for_timeout(500)
    fr = pg.frame_locator('#odoo')
    print('panel', pg.evaluate("document.body.classList.contains('vp-on')"))
    # toggle mode on a scrolled sheet
    pg.evaluate("PROTO_API.A.case('sent')"); pg.wait_for_timeout(400)
    fr.locator('.o_notebook .nav-link', has_text='Registration Data').first.click(); pg.wait_for_timeout(300)
    pg.evaluate("document.getElementById('odoo').contentDocument.querySelector('.o_form_sheet_bg').scrollTop=700"); pg.wait_for_timeout(200)
    pg.click('#screen_row [data-a=mode][data-v=today]'); pg.wait_for_timeout(400)
    after = pg.evaluate("document.getElementById('odoo').contentDocument.querySelector('.o_form_sheet_bg').scrollTop")
    tab = pg.evaluate("document.getElementById('odoo').contentDocument.querySelector('.o_notebook .nav-link.active').innerText")
    print(json.dumps({'install_state': st, 'errs': errs, 'scroll_after_mode_switch': after, 'tab_after_mode_switch': tab}))
    b.close()
