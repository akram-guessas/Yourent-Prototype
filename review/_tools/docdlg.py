import pathlib
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]
URL = (ROOT / 'prototype_myrent_irisbox_v5.html').as_uri()
OUT = ROOT / 'review' / 'shots3'
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True)
    pg = b.new_context(viewport={'width': 1440, 'height': 900}).new_page()
    pg.goto(URL + '#run=vpanel:close'); pg.wait_for_timeout(1200)
    fr = pg.frame_locator('#odoo')
    for scene, case, mode in (('myrent', 'sent', 'today'), ('irisbox', 'sent', 'today'), ('myrent', 'refused', 'prop')):
        pg.evaluate(f"PROTO_API.A.go('{scene}');PROTO_API.A.case('{case}');PROTO_API.A.mode('{mode}')"); pg.wait_for_timeout(500)
        fr.locator('.o_kanban_record:not(.o_kanban_ghost)').first.click(); pg.wait_for_timeout(500)
        pg.screenshot(path=str(OUT / f'docdlg_{scene}_{case}_{mode}.png'))
    b.close()
