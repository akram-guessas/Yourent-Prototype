#!/usr/bin/env python3
"""Independent review walk of the V5 bundle (file://, headless, 1440 px). Writes screenshots + walk.json into review/."""
import hashlib
import json
import pathlib
import sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
URL = (ROOT / 'prototype_myrent_irisbox_v5.html').as_uri()
OUT = ROOT / 'review' / 'shots'
OUT.mkdir(parents=True, exist_ok=True)
LOG = {'requests': [], 'console': [], 'pageerrors': [], 'states': [], 'badges': [], 'clicks': [], 'pins': [], 'overflow': []}

OVERFLOW_JS = r"""
() => {
  const d = document.getElementById('odoo').contentDocument; const out = [];
  d.querySelectorAll('.o_form_sheet *, .o_dialog *, .o-mail-Chatter *, .o_form_statusbar *').forEach(e => {
    if (!e.offsetParent || !e.textContent.trim() || e.children.length > 3) return;
    const cs = getComputedStyle(e);
    if ((cs.overflow === 'hidden' || cs.textOverflow === 'ellipsis' || cs.overflowX === 'hidden') && e.scrollWidth > e.clientWidth + 1)
      out.push({ tag: e.tagName, cls: e.className.toString().slice(0, 60), name: (e.closest('[name]') || {}).getAttribute ? e.closest('[name]').getAttribute('name') : '', text: e.textContent.trim().slice(0, 60), sw: e.scrollWidth, cw: e.clientWidth });
  });
  /* sheet overflow: elements whose right edge passes the sheet */
  const sh = d.querySelector('.o_form_sheet'); const over = [];
  if (sh) { const R = sh.getBoundingClientRect(); sh.querySelectorAll('*').forEach(e => { const r = e.getBoundingClientRect(); if (r.width && r.right > R.right + 2 && e.offsetParent) over.push({ cls: e.className.toString().slice(0, 50), name: (e.closest('[name]') || {getAttribute(){return ''}}).getAttribute('name'), by: Math.round(r.right - R.right) }); }); }
  const req = Array.from(d.querySelectorAll('label, .o_form_label')).filter(l => /\*/.test(l.textContent)).map(l => l.textContent.trim());
  const pins = Array.from(document.querySelectorAll('#pins .pin:not(.off)')).map(p => { const r = p.getBoundingClientRect(); return { n: p.textContent, x: r.left, y: r.top, w: r.width, h: r.height }; });
  const ovp = []; for (let i = 0; i < pins.length; i++) for (let j = i + 1; j < pins.length; j++) { const a = pins[i], b = pins[j]; if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) ovp.push([a.n, b.n]); }
  const offPins = Array.from(document.querySelectorAll('#pins .pin.off')).map(p => p.textContent);
  return { cut: out.slice(0, 20), beyondSheet: over.slice(0, 10), asterisks: req, pinOverlap: ovp, offPins };
}
"""


def h(pg):
    return hashlib.md5(pg.evaluate("document.getElementById('odoo').contentDocument.body.innerHTML.length + '|' + document.getElementById('toast').innerText + '|' + JSON.stringify(PROTO_API.S())").encode()).hexdigest()


with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True)
    ctx = b.new_context(viewport={'width': 1440, 'height': 900}, accept_downloads=True)
    pg = ctx.new_page()
    pg.on('request', lambda r: LOG['requests'].append(r.url[:200]) if not r.url.startswith('data:') else None)
    pg.on('console', lambda m: LOG['console'].append(f'{m.type}: {m.text[:300]}'))
    pg.on('pageerror', lambda e: LOG['pageerrors'].append(str(e)[:300]))
    ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(('file:', 'data:', 'blob:', 'about:')) else r.abort())
    pg.goto(URL); pg.wait_for_timeout(1500)
    pg.screenshot(path=str(OUT / '000_landing.png'))

    def go(run):
        pg.evaluate(f"location.hash='#x'"); pg.evaluate(f"location.hash='#run={run}'"); pg.wait_for_timeout(600)

    screens = pg.evaluate("Object.fromEntries(Object.entries(C.SCREENS).map(([k,s])=>[k,s.cases.map(c=>[c.k,Object.keys(c.tabs)])]))")
    # 1. every screen x case x mode x tab, top and scrolled
    for scene, cases in screens.items():
        for k, tabs in cases:
            for mode in ('today', 'prop'):
                for tab in tabs:
                    go(f'vpanel:close;go:{scene};case:{k};mode:{mode};tab:{tab}')
                    base = f"{scene}_{k}_{mode}_{tab.replace(' ', '')}"
                    pg.evaluate("PROTO_API.OF.setScroll(0)"); pg.wait_for_timeout(200)
                    pg.evaluate("window.dispatchEvent(new Event('resize'))"); pg.wait_for_timeout(150)
                    pg.screenshot(path=str(OUT / f'{base}_a.png'))
                    info = pg.evaluate(OVERFLOW_JS)
                    sh = pg.evaluate("(()=>{const s=document.getElementById('odoo').contentDocument.querySelector('.o_action_manager .o_content');return s?[s.scrollHeight,s.clientHeight]:[0,0]})()")
                    n = 1; y = 0
                    while sh[0] > y + sh[1] and n < 5:
                        y += sh[1] - 120; pg.evaluate(f"PROTO_API.OF.setScroll({y})"); pg.wait_for_timeout(250)
                        pg.screenshot(path=str(OUT / f'{base}_{chr(97 + n)}.png')); n += 1
                    LOG['states'].append({'s': base, 'scroll': sh, 'shots': n, **info})
    # 2. badges: hover + click, +n more
    for scene, cases in screens.items():
        if scene == 'lease':
            continue
        for k, tabs in cases:
            go(f'vpanel:close;go:{scene};case:{k};mode:prop')
            nb = pg.evaluate("document.getElementById('odoo').contentDocument.querySelectorAll('.o_yr_al_line [data-pi]').length")
            more = pg.evaluate("!!document.getElementById('odoo').contentDocument.querySelector('[data-more]')")
            fr = pg.frame_locator('#odoo')
            for i in range(nb):
                go(f'vpanel:close;go:{scene};case:{k};mode:prop'); pg.evaluate('PROTO_API.OF.setScroll(0)'); pg.wait_for_timeout(150)
                loc = fr.locator('.o_yr_al_line [data-pi]').nth(i)
                txt = loc.inner_text()
                loc.hover(); pg.wait_for_timeout(300)
                card = pg.evaluate("(()=>{const c=document.getElementById('odoo').contentDocument.querySelector('.o_popover[data-kind=card]');return c?c.innerText:null})()")
                pg.screenshot(path=str(OUT / f'badge_{scene}_{k}_{i}_hover.png'))
                h0 = h(pg)
                loc.click(); pg.wait_for_timeout(700)
                dlg = pg.evaluate("(()=>{const d=document.getElementById('odoo').contentDocument.querySelector('.o_dialog');return d?d.innerText.slice(0,200):null})()")
                toast = pg.evaluate("document.getElementById('toast').innerText")
                pg.screenshot(path=str(OUT / f'badge_{scene}_{k}_{i}_click.png'))
                LOG['badges'].append({'s': f'{scene}_{k}', 'i': i, 'text': txt, 'card': card, 'dialog': dlg, 'toast': toast, 'changed': h0 != h(pg)})
                if dlg:  # try save in the dialog
                    sv = fr.locator('.o_dialog .btn-primary').first
                    if sv.count():
                        sv.click(); pg.wait_for_timeout(600)
                        pg.screenshot(path=str(OUT / f'badge_{scene}_{k}_{i}_save.png'))
                        LOG['badges'][-1]['after_save_toast'] = pg.evaluate("document.getElementById('toast').innerText")
                        LOG['badges'][-1]['after_save_badges'] = pg.evaluate("Array.from(document.getElementById('odoo').contentDocument.querySelectorAll('.o_yr_al_line [data-pi], [data-more]')).map(e=>e.innerText)")
            if more:
                go(f'vpanel:close;go:{scene};case:{k};mode:prop'); pg.evaluate('PROTO_API.OF.setScroll(0)')
                fr.locator('[data-more]').click(); pg.wait_for_timeout(400)
                pg.screenshot(path=str(OUT / f'more_{scene}_{k}.png'))
                rows = pg.evaluate("Array.from(document.getElementById('odoo').contentDocument.querySelectorAll('.o_popover[data-kind=more] [data-pi], .o_popover[data-kind=more] .list-group-item, .o_popover[data-kind=more] li')).map(e=>e.innerText.trim())")
                LOG['badges'].append({'s': f'{scene}_{k}', 'more_rows': rows})
                nrows = pg.evaluate("document.getElementById('odoo').contentDocument.querySelectorAll('.o_popover[data-kind=more] [data-pi]').length")
                for j in range(nrows):
                    go(f'vpanel:close;go:{scene};case:{k};mode:prop'); pg.evaluate('PROTO_API.OF.setScroll(0)')
                    fr.locator('[data-more]').click(); pg.wait_for_timeout(300)
                    fr.locator('.o_popover[data-kind=more] [data-pi]').nth(j).hover(); pg.wait_for_timeout(200)
                    fr.locator('.o_popover[data-kind=more] [data-pi]').nth(j).click(); pg.wait_for_timeout(600)
                    dlg = pg.evaluate("(()=>{const d=document.getElementById('odoo').contentDocument.querySelector('.o_dialog');return d?d.innerText.slice(0,120):null})()")
                    pg.screenshot(path=str(OUT / f'more_{scene}_{k}_row{j}.png'))
                    LOG['badges'].append({'s': f'{scene}_{k}', 'more_row': j, 'dialog': dlg, 'toast': pg.evaluate("document.getElementById('toast').innerText")})
    # 3. pins: each chip in proposed mode
    for scene, cases in screens.items():
        for k, tabs in cases:
            go(f'vpanel:close;go:{scene};case:{k};mode:prop')
            keys = pg.evaluate("PROTO_API.pins().map(p=>p.key)")
            for key in keys:
                go(f'vpanel:close;go:{scene};case:{k};mode:prop')
                pg.locator(f'#chg [data-a=pinchip][data-v="{key}"]').click(); pg.wait_for_timeout(500)
                pop = pg.evaluate("(()=>{const p=document.getElementById('pinpop');if(!p)return null;const r=p.getBoundingClientRect();return {t:p.innerText.slice(0,80),x:r.left,y:r.top,w:r.width,h:r.height}})()")
                st = pg.evaluate("PROTO_API.pins()")
                pg.screenshot(path=str(OUT / f'pin_{scene}_{k}_{key}.png'))
                LOG['pins'].append({'s': f'{scene}_{k}', 'key': key, 'pop': pop, 'off': [x['key'] for x in st if x['off']]})
    # 4. dead-click sweep inside the frame
    SEL = "button, a, .nav-link, tr.o_data_row, .o_kanban_record, .o_field_many2one input, .o_field_yr_address, .o_statusbar_status button"
    for scene, cases in screens.items():
        for k, tabs in cases:
            for mode in ('today', 'prop'):
                for tab in tabs:
                    run = f'vpanel:close;go:{scene};case:{k};mode:{mode};tab:{tab}'
                    go(run)
                    cnt = pg.evaluate(f"Array.from(document.getElementById('odoo').contentDocument.querySelectorAll('.o_action_manager :is({SEL})')).filter(e=>e.offsetParent).length")
                    for i in range(min(cnt, 60)):
                        go(run)
                        desc = pg.evaluate(f"(()=>{{const e=Array.from(document.getElementById('odoo').contentDocument.querySelectorAll('.o_action_manager :is({SEL})')).filter(e=>e.offsetParent)[{i}];if(!e)return null;e.scrollIntoView({{block:'center'}});const r=e.getBoundingClientRect();return {{t:(e.innerText||e.value||e.getAttribute('name')||e.className).trim().replace(/\\s+/g,' ').slice(0,50),tag:e.tagName,name:e.getAttribute('name')||(e.closest('[name]')||{{getAttribute(){{return ''}}}}).getAttribute('name'),x:r.left+r.width/2,y:r.top+r.height/2}}}})()")
                        if not desc:
                            continue
                        pg.evaluate("document.getElementById('toast').innerHTML=''")
                        h0 = h(pg); u0 = pg.url
                        fb = pg.locator('#odoo').bounding_box()
                        try:
                            pg.mouse.click(fb['x'] + desc['x'], fb['y'] + desc['y']); pg.wait_for_timeout(350)
                        except Exception as e:
                            desc['err'] = str(e)[:80]
                        ch = h0 != h(pg)
                        ov = pg.evaluate("(()=>{const d=document.getElementById('odoo').contentDocument;return !!d.querySelector('.o-overlay-container .o_popover, .o-overlay-container .o_dialog, .o-autocomplete--dropdown-menu')})()")
                        LOG['clicks'].append({'s': f'{scene}_{k}_{mode}_{tab}', **desc, 'effect': ch or ov, 'toast': pg.evaluate("document.getElementById('toast').innerText")[:120], 'url_changed': u0 != pg.url})
    # 5. info pages + validation pages
    for page in ('guide', 'decisions', 'senddec', 'synth', 'pm', 'info'):
        go(f'go:{page}'); pg.wait_for_timeout(300)
        pg.screenshot(path=str(OUT / f'page_{page}.png'), full_page=True)
    (ROOT / 'review' / 'walk.json').write_text(json.dumps(LOG, indent=1, ensure_ascii=False))
    b.close()
print(len(LOG['states']), len(LOG['badges']), len(LOG['clicks']), len(LOG['pins']), len(set(LOG['requests'])), len(LOG['pageerrors']))
