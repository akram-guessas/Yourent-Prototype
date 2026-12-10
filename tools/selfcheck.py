#!/usr/bin/env python3
"""Self-check of the bundle (revision 2): opens prototype_myrent_irisbox_v5.html headless at 1440 px (file://).
For every point V-xx and every screen of the point: screenshot in Proposed and Today mode into check/, and measure
the V markers (the point's own marker is visible; no marker covers the content of its target; no marker on another).
Points without a screen: screenshot of their page. Also the guide and the decisions page.
Every request that is not file:// or data: is aborted and counted (must stay 0). Console errors are printed.
Usage: ~/.cache/yrv-venv/bin/python tools/selfcheck.py [url]
"""
import json
import pathlib
import sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = sys.argv[1] if len(sys.argv) > 1 else (ROOT / 'prototype_myrent_irisbox_v5.html').as_uri()
OUT = ROOT / 'check'
OUT.mkdir(exist_ok=True)
ext, errors, report = [], [], []

MEASURE = """(() => {
  const ms = PROTO_API.marks().filter(m => !m.off);
  const inter = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  const out = ms.map(m => { const tb = PROTO_API.box(m.sel), mr = { left: m.x, right: m.x + m.w, top: m.y, bottom: m.y + m.h };
    return { id: m.id, sel: m.sel, covers: Math.round(inter(mr, tb)), onContent: !PROTO_API.free(m.x, m.y, m.w, m.h) }; });
  let overlap = 0; for (let i = 0; i < ms.length; i++) for (let j = i + 1; j < ms.length; j++) if (inter(ms[i].rect, ms[j].rect) > 0) overlap++;
  return { marks: out, overlap, pins: document.querySelectorAll('.pin, .chip .n').length };
})()"""

with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True)
    pg = b.new_page(viewport={'width': 1440, 'height': 900})

    def route(r):
        u = r.request.url
        if u.startswith(('file:', 'data:', 'about:', 'blob:')) or u.startswith(URL.split('#')[0]):
            return r.continue_()
        ext.append(u); r.abort()
    pg.route('**/*', route)
    pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.goto(URL); pg.wait_for_timeout(1500)
    pts = pg.evaluate("VAL.points.map(p => [p.id, (p.screens || []).length])")
    n = 0
    for pid, ns in pts:
        if not ns:
            pg.evaluate(f"PROTO_API.A.point('{pid}')"); pg.wait_for_timeout(500)
            pg.screenshot(path=str(OUT / f'{pid}_page.png'), full_page=True); n += 1
            report.append({'id': pid, 'page': pg.evaluate(f"!!document.getElementById('vc-g-{pid}')")})
            continue
        for i in range(ns):
            pg.evaluate(f"PROTO_API.A.point('{pid}|{i}')"); pg.wait_for_timeout(900)
            m = pg.evaluate(MEASURE)
            own = [x for x in m['marks'] if x['id'] == pid]
            report.append({'id': pid, 'screen': i, 'own_visible': len(own), 'covering': [x for x in m['marks'] if x['covers'] > 0 or x['onContent']], 'overlap': m['overlap'], 'pins': m['pins']})
            pg.screenshot(path=str(OUT / f'{pid}_s{i}_prop.png')); n += 1
            pg.evaluate("PROTO_API.A.mode('today')"); pg.wait_for_timeout(700)
            pg.screenshot(path=str(OUT / f'{pid}_s{i}_today.png')); n += 1
    for page in ('guide', 'decisions'):
        pg.evaluate(f"PROTO_API.A.go('{page}')"); pg.wait_for_timeout(600)
        pg.screenshot(path=str(OUT / f'page_{page}.png'), full_page=True); n += 1
    b.close()

bad = [r for r in report if ('own_visible' in r and (not r['own_visible'] or r['covering'] or r['overlap'] or r['pins'])) or ('page' in r and not r['page'])]
print(json.dumps({'screenshots': n, 'external_requests': ext, 'console_errors': errors[:20], 'problems': bad, 'checked': len(report)}, indent=1, ensure_ascii=False))
(OUT / 'selfcheck_results.json').write_text(json.dumps(report, indent=1, ensure_ascii=False))
