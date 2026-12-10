import pathlib
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]
URL = (ROOT / 'prototype_myrent_irisbox_v5.html').as_uri()
OUT = ROOT / 'review' / 'shots3'; OUT.mkdir(exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True)
    pg = b.new_context(viewport={'width': 1440, 'height': 900}, accept_downloads=True).new_page()
    pg.goto(URL); pg.wait_for_timeout(1200)
    pg.screenshot(path=str(OUT / 'page_guide.png'), full_page=True)
    open(OUT / 'guide.txt', 'w').write(pg.locator('main#scene').inner_text())
    for page in ('pm', 'info'):
        pg.click(f'#annex_nav [data-a=go][data-v={page}]'); pg.wait_for_timeout(400)
        pg.screenshot(path=str(OUT / f'page_{page}.png'), full_page=True)
    pg.click('#rev_nav [data-a=go][data-v=senddec]'); pg.wait_for_timeout(400)
    pg.screenshot(path=str(OUT / 'page_senddec.png'), full_page=True)
    # P3 today image zoom
    pg.click('#rev_nav [data-a=go][data-v=decisions]'); pg.wait_for_timeout(300)
    pg.click('[data-a=vexpall][data-v="1"]'); pg.wait_for_timeout(300)
    z = pg.locator('main#scene img.vthumb')
    if z.count():
        z.first.click(); pg.wait_for_timeout(400); pg.screenshot(path=str(OUT / 'p3_today_zoom.png'))
    # 1280 and 1920 widths, myrent blocked proposed, panel default
    for w in (1280, 1920):
        pg.set_viewport_size({'width': w, 'height': 900}); pg.wait_for_timeout(300)
        pg.click('.zoom_bg') if pg.locator('.zoom_bg').count() else None
        pg.click('#screen_row [data-a=go][data-v=myrent]') if pg.locator('#screen_row [data-a=go][data-v=myrent]').count() else pg.evaluate("PROTO_API.A.go('myrent')")
        pg.wait_for_timeout(600); pg.screenshot(path=str(OUT / f'myrent_blocked_{w}.png'))
    # Escape key in dialog + pin popup placement on lease
    pg.set_viewport_size({'width': 1440, 'height': 900})
    b.close()
