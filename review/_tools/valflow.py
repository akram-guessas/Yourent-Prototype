#!/usr/bin/env python3
"""Validation flow by real clicks: name, 5 answers (one through the side panel, others on the decisions page), a comment,
JSON download, reload, persistence; screen state after reload. Download goes to review/_tools/dl/."""
import json
import pathlib
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
URL = (ROOT / 'prototype_myrent_irisbox_v5.html').as_uri()
OUT = ROOT / 'review' / 'shots2'
OUT.mkdir(parents=True, exist_ok=True)
DL = ROOT / 'review' / '_tools' / 'dl'
DL.mkdir(exist_ok=True)
res = {'requests': [], 'errors': []}
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True)
    ctx = b.new_context(viewport={'width': 1440, 'height': 900}, accept_downloads=True)
    pg = ctx.new_page()
    pg.on('request', lambda r: res['requests'].append(r.url[:120]) if not r.url.startswith('data:') else None)
    pg.on('pageerror', lambda e: res['errors'].append(str(e)[:200]))
    pg.on('console', lambda m: res['errors'].append(m.text[:200]) if m.type in ('error', 'warning') else None)
    pg.goto(URL); pg.wait_for_timeout(1500)
    pg.screenshot(path=str(OUT / 'val_00_landing.png'), full_page=True)
    res['landing_scene'] = pg.evaluate('PROTO_API.S().scene')
    pg.fill('input[data-vn=name]', 'Relecteur Test'); pg.keyboard.press('Tab'); pg.wait_for_timeout(300)
    # start the walk
    if pg.locator('[data-a=vstart]').count():
        pg.click('[data-a=vstart]'); pg.wait_for_timeout(600)
        pg.screenshot(path=str(OUT / 'val_01_start.png'))
        res['after_start_scene'] = pg.evaluate('JSON.stringify(PROTO_API.S())')
    # every "Voir dans le prototype" from the decisions page
    pg.click('#rev_nav [data-a=go][data-v=decisions]'); pg.wait_for_timeout(400)
    pg.click('[data-a=vexpall][data-v="1"]'); pg.wait_for_timeout(400)
    pg.screenshot(path=str(OUT / 'val_02_decisions_expanded.png'), full_page=True)
    res['decisions_text'] = pg.locator('main#scene').inner_text()[:6000]
    for pid in ('P1', 'P2', 'P3', 'P5'):
        pg.click('#rev_nav [data-a=go][data-v=decisions]'); pg.wait_for_timeout(300)
        pg.click('[data-a=vexpall][data-v="1"]'); pg.wait_for_timeout(300)
        pg.locator(f'main#scene [data-a=vgo][data-v={pid}]').first.click(); pg.wait_for_timeout(900)
        pg.screenshot(path=str(OUT / f'val_vgo_{pid}.png'))
        res[f'vgo_{pid}'] = pg.evaluate("JSON.stringify(PROTO_API.S())") + ' pins=' + json.dumps(pg.evaluate('PROTO_API.pins()'))
    # answer P1 in the side panel
    pg.locator('.vbadge[data-v=P1]').first.click() if pg.locator('.vbadge[data-v=P1]').count() else None
    pg.wait_for_timeout(300)
    pg.screenshot(path=str(OUT / 'val_03_panel_card.png'))
    # answers on the decisions page
    pg.click('#rev_nav [data-a=go][data-v=decisions]'); pg.wait_for_timeout(300)
    ans = {'P1': 'oui', 'P2': 'non', 'P3': 'oui', 'P4': 'oui', 'P5': 'non'}
    for pid, v in ans.items():
        loc = pg.locator(f'main#scene [data-a=vdec][data-v="{pid}|{v}"]')
        if loc.count():
            loc.first.click(); pg.wait_for_timeout(250)
        else:
            res.setdefault('missing_buttons', []).append(pid)
    # a comment on P2
    pg.click('[data-a=vexpall][data-v="1"]'); pg.wait_for_timeout(300)
    ta = pg.locator('main#scene textarea').first
    res['textareas'] = pg.locator('main#scene textarea').count()
    if res['textareas']:
        ta.fill('Commentaire de test : la région peut être vide.'); ta.press('Tab'); pg.wait_for_timeout(300)
    pg.screenshot(path=str(OUT / 'val_04_answered.png'), full_page=True)
    pg.click('#rev_nav [data-a=go][data-v=senddec]'); pg.wait_for_timeout(400)
    pg.screenshot(path=str(OUT / 'val_05_send.png'), full_page=True)
    with pg.expect_download() as dl:
        pg.click('main#scene [data-a=vdl]')
    f = DL / dl.value.suggested_filename
    dl.value.save_as(str(f))
    data = json.loads(f.read_text())
    res['download_name'] = dl.value.suggested_filename
    res['json_keys'] = list(data.keys())
    res['json_points'] = [{k: x.get(k) for k in ('id', 'decision', 'comment', 'title')} for x in data.get('points', [])]
    res['json_reviewer'] = data.get('reviewer')
    # go to a screen, reload
    pg.click('#screen_row [data-a=go][data-v=irisbox]') if pg.locator('#screen_row [data-a=go][data-v=irisbox]').count() else None
    pg.wait_for_timeout(300)
    res['before_reload'] = pg.evaluate('JSON.stringify(PROTO_API.S())')
    pg.reload(); pg.wait_for_timeout(1500)
    res['after_reload_state'] = pg.evaluate('JSON.stringify(PROTO_API.S())')
    res['after_reload_answers'] = pg.evaluate('JSON.stringify(VALAPI.answers())')[:1500]
    res['progress'] = pg.locator('[data-prog]').first.inner_text()
    pg.screenshot(path=str(OUT / 'val_06_after_reload.png'))
    # synthesis import of own answers
    pg.click('#rev_nav [data-a=go][data-v=synth]') if pg.locator('#rev_nav [data-a=go][data-v=synth]').count() else pg.evaluate("PROTO_API.A.go('synth')")
    pg.wait_for_timeout(300)
    if pg.locator('[data-a=vsself]').count():
        pg.click('[data-a=vsself]'); pg.wait_for_timeout(400)
    pg.screenshot(path=str(OUT / 'val_07_synth.png'), full_page=True)
    b.close()
(ROOT / 'review' / 'valflow.json').write_text(json.dumps(res, indent=1, ensure_ascii=False))
print(json.dumps({k: v for k, v in res.items() if k != 'decisions_text'}, indent=1, ensure_ascii=False)[:5000])
