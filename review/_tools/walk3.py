#!/usr/bin/env python3
"""Fast sweep: badge fit (real shell clicks, panel open/closed), cut values, and a dead-click sweep of every visible
clickable element in the Odoo frame (navigation by PROTO_API, real mouse click). Writes review/walk3.json as it goes."""
import json
import pathlib
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
URL = (ROOT / 'prototype_myrent_irisbox_v5.html').as_uri()
OUTJ = ROOT / 'review' / 'walk3.json'
FD = "document.getElementById('odoo').contentDocument"
LOG = {'requests': [], 'console': [], 'pageerrors': [], 'fit': [], 'clicks': []}
FIT_JS = f"""(()=>{{const d={FD};const line=d.querySelector('.o_yr_al_line');const sheet=d.querySelector('.o_form_sheet');
 if(!line||!sheet)return null;const R=sheet.getBoundingClientRect();
 return {{n:line.children.length,more:!!line.querySelector('[data-more]'),cut:Array.from(line.children).filter(e=>e.getBoundingClientRect().right>R.right-1).map(e=>e.innerText)}}}})()"""
CUT_JS = f"""(()=>{{const d={FD};const out=[];d.querySelectorAll('.o_form_sheet .o_field_widget span, .o_form_sheet input, .o_form_statusbar button').forEach(e=>{{
 if(!e.offsetParent)return;const t=(e.value||e.innerText||'').trim();if(!t)return;if(e.scrollWidth>e.clientWidth+2)out.push(((e.closest('[name]')||e).getAttribute('name')||'')+':'+t.slice(0,30))}});return out.slice(0,12)}})()"""
SEL = "button, a, .nav-link, tr.o_data_row, .o_kanban_record, .o_field_many2one, .o_field_yr_address"


def save():
    OUTJ.write_text(json.dumps(LOG, indent=1, ensure_ascii=False))


with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True)
    pg = b.new_context(viewport={'width': 1440, 'height': 900}).new_page()
    pg.on('request', lambda r: LOG['requests'].append(r.url[:160]) if not r.url.startswith('data:') else None)
    pg.on('console', lambda m: LOG['console'].append(f'{m.type}: {m.text[:300]}'))
    pg.on('pageerror', lambda e: LOG['pageerrors'].append(str(e)[:300]))
    pg.goto(URL); pg.wait_for_timeout(1500)
    screens = pg.evaluate("Object.fromEntries(Object.entries(C.SCREENS).map(([k,s])=>[k,s.cases.map(c=>[c.k,Object.keys(c.tabs)])]))")

    def panel(open_):
        isopen = pg.evaluate("document.body.classList.contains('vp-on')")
        if open_ != isopen:
            sel = '[data-a=vpanel][data-v=open]' if open_ else '[data-a=vpanel][data-v=close]'
            if pg.locator(sel).count():
                pg.locator(sel).first.click(); pg.wait_for_timeout(200)

    def navclick(scene, k, mode):
        pg.click(f'#screen_row [data-a=go][data-v={scene}]'); pg.wait_for_timeout(120)
        pg.click(f'#screen_row [data-a=case][data-v={k}]'); pg.wait_for_timeout(120)
        pg.click(f'#screen_row [data-a=mode][data-v={mode}]'); pg.wait_for_timeout(200)

    pg.click('#screen_row [data-a=go][data-v=lease]'); pg.wait_for_timeout(300)
    for pstate in (True, False):
        panel(pstate)
        for scene, cases in screens.items():
            for k, tabs in cases:
                for mode in ('today', 'prop'):
                    navclick(scene, k, mode)
                    LOG['fit'].append({'panel': pstate, 's': f'{scene}_{k}_{mode}', 'fit': pg.evaluate(FIT_JS), 'cut': pg.evaluate(CUT_JS),
                                       'offpins': pg.evaluate("PROTO_API.pins().filter(p=>p.off).map(p=>p.n+':'+p.key)")})
    save()
    panel(False)

    def nav(scene, k, mode, tab):
        pg.evaluate(f"(()=>{{const A=PROTO_API.A;A.go('{scene}');A.case('{k}');A.mode('{mode}');A.tab('{tab}');}})()")
        pg.evaluate(f"{FD}.querySelectorAll('.o-overlay-container > *').forEach(e=>e.remove())")

    for scene, cases in screens.items():
        for k, tabs in cases:
            for mode in ('today', 'prop'):
                for tab in tabs:
                    nav(scene, k, mode, tab); pg.wait_for_timeout(150)
                    cnt = pg.evaluate(f"Array.from({FD}.querySelectorAll('.o_action_manager :is({SEL})')).filter(e=>e.offsetParent&&!e.closest('[name=alert_items]')).length")
                    for i in range(min(cnt, 60)):
                        try:
                            nav(scene, k, mode, tab)
                            desc = pg.evaluate(f"""(()=>{{const e=Array.from({FD}.querySelectorAll('.o_action_manager :is({SEL})')).filter(e=>e.offsetParent&&!e.closest('[name=alert_items]'))[{i}];if(!e)return null;e.scrollIntoView({{block:'center'}});const r=e.getBoundingClientRect();
                              return {{t:(e.innerText||e.getAttribute('title')||e.getAttribute('aria-label')||e.className).toString().trim().replace(/\\s+/g,' ').slice(0,50),tag:e.tagName,name:e.getAttribute('name')||(e.closest('[name]')?e.closest('[name]').getAttribute('name'):''),x:r.left+r.width/2,y:r.top+r.height/2}}}})()""")
                            if not desc:
                                continue
                            pg.evaluate("document.getElementById('toast').innerHTML=''")
                            before = pg.evaluate(f"{FD}.body.innerHTML.length + '|' + JSON.stringify(PROTO_API.S())")
                            fb = pg.locator('#odoo').bounding_box()
                            pg.mouse.click(fb['x'] + desc['x'], fb['y'] + desc['y']); pg.wait_for_timeout(120)
                            after = pg.evaluate(f"{FD}.body.innerHTML.length + '|' + JSON.stringify(PROTO_API.S())")
                            LOG['clicks'].append({'s': f'{scene}_{k}_{mode}_{tab}', **desc, 'changed': before != after,
                                                  'toast': pg.evaluate("document.getElementById('toast').innerText")[:120]})
                        except Exception as e:
                            LOG['clicks'].append({'s': f'{scene}_{k}_{mode}_{tab}', 'i': i, 'error': str(e)[:120]})
                    save()
    b.close()
save()
print('done', len(LOG['fit']), len(LOG['clicks']))
