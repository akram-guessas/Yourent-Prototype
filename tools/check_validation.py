#!/usr/bin/env python3
"""Validation-flow check of the bundle under file:// (headless Chrome, real clicks), revision 2:
name typed in the guide, every V-xx point answered on "Toutes les décisions" (alternating Oui / Non) and one comment,
JSON downloaded from "Envoyer mes décisions", page reloaded (answers must stay), synthesis import of the downloaded
file, then VALAPI.checkLinks (each point shows its screen with its marker, or its page) and VALAPI.checkBadges
(each marker opens its card). Also: Oui in the point bar, and the "Signed on" marker (V-08) in the Lease dates dialog.
Usage: ~/.cache/yrv-venv/bin/python tools/check_validation.py
"""
import json
import pathlib
import tempfile
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = (ROOT / 'prototype_myrent_irisbox_v5.html').as_uri()
res = {}
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True)
    ctx = b.new_context(viewport={'width': 1440, 'height': 900}, accept_downloads=True)
    pg = ctx.new_page()
    errs, ext = [], []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.route('**/*', lambda r: r.continue_() if r.request.url.startswith(('file:', 'data:', 'blob:', 'about:')) else (ext.append(r.request.url), r.abort()))
    pg.goto(URL); pg.wait_for_timeout(1200)
    res['storage_key'] = pg.evaluate('VALAPI.key')
    pg.click('[data-a=go][data-v=guide]'); pg.wait_for_timeout(300)
    pg.fill('input[data-vn=name]', 'Testeur Auto'); pg.wait_for_timeout(200)
    pg.screenshot(path=str(ROOT / 'check' / 'validation_guide.png'), full_page=True)
    # point bar: Oui on V-01 from its screen
    pg.click('[data-a=vstart]'); pg.wait_for_timeout(800)
    pg.locator('#chg [data-a=vdec][data-v="V-01|oui"]').click(); pg.wait_for_timeout(200)
    res['bar_answer_V-01'] = pg.evaluate("VALAPI.answers().dec['V-01'].d")
    # Signed on marker in the Lease dates dialog (V-08)
    pg.evaluate("PROTO_API.A.point('V-08')"); pg.wait_for_timeout(800)
    pg.frame_locator('#odoo').locator('.o_yr_al_line [data-pv=signature]').click(); pg.wait_for_timeout(600)
    res['V-08_dialog_marker'] = [m for m in pg.evaluate('PROTO_API.marks()') if m['sel'].startswith('.o_dialog') and not m['off']] != []
    pg.screenshot(path=str(ROOT / 'check' / 'V-08_lease_dates_dialog.png'))
    pg.keyboard.press('Escape'); pg.evaluate("PROTO_API.OF.closeDialog()")
    # all answers on the decisions page
    pg.click('[data-a=go][data-v=decisions]'); pg.wait_for_timeout(400)
    ids = pg.evaluate('VAL.points.map(p => p.id)')
    answers = {pid: ('oui' if i % 2 == 0 else 'non') for i, pid in enumerate(ids)}
    for pid, v in answers.items():
        pg.locator(f'main#scene [data-a=vdec][data-v="{pid}|{v}"]').first.click(); pg.wait_for_timeout(120)
    pg.evaluate("PROTO_API.A.vcom('V-03|Commentaire de test')")
    pg.click('[data-a=go][data-v=decisions]'); pg.wait_for_timeout(300)
    pg.screenshot(path=str(ROOT / 'check' / 'validation_decisions.png'), full_page=True)
    pg.click('[data-a=go][data-v=senddec]'); pg.wait_for_timeout(400)
    with pg.expect_download() as dl:
        pg.click('main#scene [data-a=vdl]')
    path = pathlib.Path(tempfile.mkdtemp()) / dl.value.suggested_filename
    dl.value.save_as(str(path))
    data = json.loads(path.read_text())
    res['download'] = dl.value.suggested_filename
    res['json_version'] = data.get('version')
    res['json_ids'] = [x['id'] for x in data.get('points', [])]
    res['json_ok'] = {x['id']: x['decision'] for x in data['points']} == answers
    res['json_comment_V-03'] = next(x['comment'] for x in data['points'] if x['id'] == 'V-03')
    res['json_has_P_ids'] = any(x['id'].startswith('P') for x in data['points'])
    pg.screenshot(path=str(ROOT / 'check' / 'validation_send.png'))
    pg.reload(); pg.wait_for_timeout(1200)
    a = pg.evaluate('VALAPI.answers()')
    res['after_reload_name'] = a.get('name')
    res['after_reload_ok'] = {k: v.get('d') for k, v in a.get('dec', {}).items()} == answers
    res['progress_text'] = pg.locator('[data-prog]').first.inner_text()
    res['synth_import'] = pg.evaluate(f"VALAPI.importTexts([['{path.name}', {json.dumps(path.read_text())}]])")
    pg.evaluate("PROTO_API.A.go('synth')"); pg.wait_for_timeout(400)
    pg.screenshot(path=str(ROOT / 'check' / 'validation_synth.png'), full_page=True)
    res['checkLinks_failed'] = [x for x in pg.evaluate('VALAPI.checkLinks()') if not x['ok']]
    res['checkBadges_failed'] = [x for x in pg.evaluate('VALAPI.checkBadges()') if not (x.get('marker') and x.get('card'))]
    res['page_errors'] = errs; res['external_requests'] = ext
    b.close()
print(json.dumps(res, indent=1, ensure_ascii=False))
