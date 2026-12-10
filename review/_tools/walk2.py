#!/usr/bin/env python3
"""Review walk 2: real shell clicks (no #run hash), panel open (default) and closed. Badges, +n more, pins, dead clicks,
scroll capture of the real scroller (.o_form_sheet_bg), mode switch scroll, pages. Writes review/walk2.json + shots/."""
import json
import pathlib
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
URL = (ROOT / 'prototype_myrent_irisbox_v5.html').as_uri()
OUT = ROOT / 'review' / 'shots2'
OUT.mkdir(parents=True, exist_ok=True)
LOG = {'requests': [], 'console': [], 'pageerrors': [], 'fit': [], 'badges': [], 'pins': [], 'clicks': [], 'scrollkeep': [], 'cut': []}
FD = "document.getElementById('odoo').contentDocument"
FIT_JS = f"""(()=>{{const d={FD};const line=d.querySelector('.o_yr_al_line');const sheet=d.querySelector('.o_form_sheet');
 if(!line||!sheet)return null;const R=sheet.getBoundingClientRect();
 const items=Array.from(line.children).map(e=>{{const r=e.getBoundingClientRect();return {{t:e.innerText,right:Math.round(r.right),cut:r.right>R.right-1}}}});
 return {{sheetRight:Math.round(R.right),items,total:(window.PROTO_API&&PROTO_API.OF)?null:null}}}})()"""
CUT_JS = f"""(()=>{{const d={FD};const out=[];d.querySelectorAll('.o_form_sheet .o_field_widget, .o_form_sheet .o_form_label, .o_form_sheet input, .o_form_sheet span.text-truncate').forEach(e=>{{
 if(!e.offsetParent)return;const t=(e.value||e.innerText||'').trim();if(!t)return;if(e.scrollWidth>e.clientWidth+2)out.push({{n:(e.closest('[name]')||e).getAttribute('name'),t:t.slice(0,40),sw:e.scrollWidth,cw:e.clientWidth}})}});return out.slice(0,15)}})()"""


def main():
    with sync_playwright() as p:
        b = p.chromium.launch(channel='chrome', headless=True)
        ctx = b.new_context(viewport={'width': 1440, 'height': 900}, accept_downloads=True)
        pg = ctx.new_page()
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
                    pg.locator(sel).first.click(); pg.wait_for_timeout(300)

        def nav(scene, k, mode, tab=None):
            pg.click(f'#screen_row [data-a=go][data-v={scene}]'); pg.wait_for_timeout(250)
            pg.click(f'#screen_row [data-a=case][data-v={k}]'); pg.wait_for_timeout(250)
            pg.click(f'#screen_row [data-a=mode][data-v={mode}]'); pg.wait_for_timeout(350)
            if tab:
                fr = pg.frame_locator('#odoo')
                t = fr.locator('.o_notebook .nav-link', has_text=tab)
                if t.count():
                    t.first.click(); pg.wait_for_timeout(350)

        fr = pg.frame_locator('#odoo')
        # A. badge fit + cut values, both panel states, real clicks
        for pstate in (True, False):
            panel(pstate)
            for scene, cases in screens.items():
                for k, tabs in cases:
                    for mode in ('today', 'prop'):
                        nav(scene, k, mode)
                        LOG['fit'].append({'panel': pstate, 's': f'{scene}_{k}_{mode}', 'fit': pg.evaluate(FIT_JS), 'cut': pg.evaluate(CUT_JS),
                                           'offpins': pg.evaluate("PROTO_API.pins().filter(p=>p.off).map(p=>p.n+':'+p.key)")})
                        if pstate:
                            pg.screenshot(path=str(OUT / f'panel_{scene}_{k}_{mode}.png'))
        panel(False)
        # B. full scroll capture per state/tab, panel closed
        for scene, cases in screens.items():
            for k, tabs in cases:
                for mode in ('today', 'prop'):
                    for tab in tabs:
                        nav(scene, k, mode, tab)
                        sh = pg.evaluate(f"(()=>{{const s={FD}.querySelector('.o_form_sheet_bg');return s?[s.scrollHeight,s.clientHeight]:[0,0]}})()")
                        y, n = 0, 0
                        while True:
                            pg.evaluate(f"{FD}.querySelector('.o_form_sheet_bg').scrollTop={y}"); pg.wait_for_timeout(200)
                            pg.screenshot(path=str(OUT / f"{scene}_{k}_{mode}_{tab.replace(' ', '')}_{n}.png")); n += 1
                            if y + sh[1] >= sh[0] or n > 5:
                                break
                            y += sh[1] - 100
        # C. scroll kept when switching mode?
        nav('myrent', 'sent', 'prop', 'Registration Data')
        pg.evaluate(f"{FD}.querySelector('.o_form_sheet_bg').scrollTop=600"); pg.wait_for_timeout(200)
        pg.click('#screen_row [data-a=mode][data-v=today]'); pg.wait_for_timeout(400)
        LOG['scrollkeep'].append(pg.evaluate(f"{FD}.querySelector('.o_form_sheet_bg').scrollTop"))
        # D. badges: hover / click / save, +n more rows
        for scene in ('myrent', 'irisbox'):
            for k, tabs in screens[scene]:
                pg.click('[data-a=reset]'); pg.wait_for_timeout(300)
                nav(scene, k, 'prop')
                keys = pg.evaluate(f"Array.from({FD}.querySelectorAll('.o_yr_al_line [data-pi]')).map(e=>e.dataset.pv)")
                for i, key in enumerate(keys):
                    try:
                        pg.click('[data-a=reset]'); pg.wait_for_timeout(300)
                        nav(scene, k, 'prop')
                        loc = fr.locator(f'.o_yr_al_line [data-pv="{key}"]').first
                        loc.hover(timeout=3000); pg.wait_for_timeout(300)
                        card = pg.evaluate(f"(()=>{{const c={FD}.querySelector('.o_popover[data-kind=card]');return c?c.innerText:null}})()")
                        pg.screenshot(path=str(OUT / f'badge_{scene}_{k}_{key}_hover.png'))
                        loc.click(timeout=3000); pg.wait_for_timeout(700)
                        dlg = pg.evaluate(f"(()=>{{const d={FD}.querySelector('.o_dialog');return d?d.innerText.slice(0,300):null}})()")
                        toast = pg.evaluate("document.getElementById('toast').innerText")
                        pg.screenshot(path=str(OUT / f'badge_{scene}_{k}_{key}_click.png'))
                        rec = {'s': f'{scene}_{k}', 'key': key, 'card': card, 'dialog': dlg, 'toast': toast,
                               'tab': pg.evaluate(f"(()=>{{const a={FD}.querySelector('.o_notebook .nav-link.active');return a?a.innerText:null}})()")}
                        if dlg:
                            sv = fr.locator('.o_dialog .modal-footer .btn-primary').first
                            if sv.count():
                                sv.click(); pg.wait_for_timeout(600)
                                pg.screenshot(path=str(OUT / f'badge_{scene}_{k}_{key}_save.png'))
                                rec['after_save'] = {'toast': pg.evaluate("document.getElementById('toast').innerText"),
                                                     'badges': pg.evaluate(f"Array.from({FD}.querySelectorAll('.o_yr_al_line > *')).map(e=>e.innerText)"),
                                                     'deadline': pg.evaluate(f"(()=>{{const f={FD}.querySelector('[name=registration_deadline]');return f?f.innerText:null}})()")}
                        if key == 'meter':
                            m = fr.locator('.o_field_widget[name=electric_counter]').first
                            if m.count():
                                m.click(); pg.wait_for_timeout(400)
                                pg.screenshot(path=str(OUT / f'badge_{scene}_{k}_meter_dropdown.png'))
                                ce = fr.locator('.o_m2o_dropdown_option_create_edit').first
                                if ce.count():
                                    ce.click(); pg.wait_for_timeout(500)
                                    pg.screenshot(path=str(OUT / f'badge_{scene}_{k}_meter_create_dialog.png'))
                                    rec['meter_dialog'] = pg.evaluate(f"(()=>{{const d={FD}.querySelector('.o_dialog');return d?d.innerText.slice(0,300):null}})()")
                        LOG['badges'].append(rec)
                    except Exception as e:
                        LOG['badges'].append({'s': f'{scene}_{k}', 'key': key, 'error': str(e)[:200]})
                # +n more
                pg.click('[data-a=reset]'); pg.wait_for_timeout(300)
                nav(scene, k, 'prop')
                if fr.locator('[data-more]').count():
                    fr.locator('[data-more]').first.click(); pg.wait_for_timeout(400)
                    pg.screenshot(path=str(OUT / f'more_{scene}_{k}.png'))
                    rows = pg.evaluate(f"Array.from({FD}.querySelectorAll('.o_popover[data-kind=more] .o_yr_alrow')).map(e=>e.innerText.replace(/\\s+/g,' '))")
                    LOG['badges'].append({'s': f'{scene}_{k}', 'more_rows': rows})
                    for j in range(len(rows)):
                        try:
                            nav(scene, k, 'prop')
                            fr.locator('[data-more]').first.click(); pg.wait_for_timeout(300)
                            fr.locator('.o_popover[data-kind=more] .o_yr_alrow').nth(j).click(timeout=3000); pg.wait_for_timeout(600)
                            dlg = pg.evaluate(f"(()=>{{const d={FD}.querySelector('.o_dialog');return d?d.innerText.slice(0,150):null}})()")
                            pg.screenshot(path=str(OUT / f'more_{scene}_{k}_row{j}.png'))
                            LOG['badges'].append({'s': f'{scene}_{k}', 'more_row': j, 'dialog': dlg, 'toast': pg.evaluate("document.getElementById('toast').innerText")})
                        except Exception as e:
                            LOG['badges'].append({'s': f'{scene}_{k}', 'more_row': j, 'error': str(e)[:200]})
        # E. pins (chips + pin buttons)
        pg.click('[data-a=reset]'); pg.wait_for_timeout(300)
        for scene, cases in screens.items():
            for k, tabs in cases:
                nav(scene, k, 'prop')
                keys = pg.evaluate("PROTO_API.pins().map(p=>p.key)")
                for key in keys:
                    nav(scene, k, 'prop')
                    pg.locator(f'#chg [data-a=pinchip][data-v="{key}"]').click(); pg.wait_for_timeout(500)
                    pop = pg.evaluate("(()=>{const p=document.getElementById('pinpop');if(!p)return null;const r=p.getBoundingClientRect();return {t:p.innerText.slice(0,60),x:Math.round(r.left),y:Math.round(r.top),w:Math.round(r.width),h:Math.round(r.height)}})()")
                    off = pg.evaluate(f"PROTO_API.pins().find(p=>p.key=='{key}').off")
                    pg.screenshot(path=str(OUT / f'pin_{scene}_{k}_{key}.png'))
                    LOG['pins'].append({'s': f'{scene}_{k}', 'key': key, 'pop': pop, 'pin_off_after_show': off})
        # F. dead-click sweep (panel closed)
        SEL = "button, a, .nav-link, tr.o_data_row, .o_kanban_record, .o_field_many2one, .o_field_yr_address"
        for scene, cases in screens.items():
            for k, tabs in cases:
                for mode in ('today', 'prop'):
                    for tab in tabs:
                        nav(scene, k, mode, tab)
                        cnt = pg.evaluate(f"Array.from({FD}.querySelectorAll('.o_action_manager :is({SEL})')).filter(e=>e.offsetParent&&!e.closest('[name=alert_items]')).length")
                        for i in range(min(cnt, 50)):
                            try:
                                nav(scene, k, mode, tab)
                                pg.evaluate(f"{FD}.querySelectorAll('.o-overlay-container > *').forEach(e=>e.remove())")
                                desc = pg.evaluate(f"""(()=>{{const e=Array.from({FD}.querySelectorAll('.o_action_manager :is({SEL})')).filter(e=>e.offsetParent&&!e.closest('[name=alert_items]'))[{i}];if(!e)return null;e.scrollIntoView({{block:'center'}});const r=e.getBoundingClientRect();
                                  return {{t:(e.innerText||e.getAttribute('title')||e.getAttribute('aria-label')||e.className).toString().trim().replace(/\\s+/g,' ').slice(0,50),tag:e.tagName,name:e.getAttribute('name')||'',x:r.left+r.width/2,y:r.top+r.height/2}}}})()""")
                                if not desc:
                                    continue
                                pg.evaluate("document.getElementById('toast').innerHTML=''")
                                before = pg.evaluate(f"{FD}.body.innerHTML.length + '|' + JSON.stringify(PROTO_API.S())")
                                fb = pg.locator('#odoo').bounding_box()
                                pg.mouse.click(fb['x'] + desc['x'], fb['y'] + desc['y']); pg.wait_for_timeout(300)
                                after = pg.evaluate(f"{FD}.body.innerHTML.length + '|' + JSON.stringify(PROTO_API.S())")
                                LOG['clicks'].append({'s': f'{scene}_{k}_{mode}_{tab}', **desc, 'changed': before != after,
                                                      'toast': pg.evaluate("document.getElementById('toast').innerText")[:120]})
                            except Exception as e:
                                LOG['clicks'].append({'s': f'{scene}_{k}_{mode}_{tab}', 'i': i, 'error': str(e)[:120]})
        # G. pages
        for page in ('guide', 'decisions', 'senddec', 'synth'):
            pg.click(f'#rev_nav [data-a=go][data-v={page}]') if pg.locator(f'#rev_nav [data-a=go][data-v={page}]').count() else None
            pg.wait_for_timeout(300); pg.screenshot(path=str(OUT / f'page_{page}.png'), full_page=True)
        for page in ('pm', 'info'):
            pg.click(f'#annex_nav [data-a=go][data-v={page}]'); pg.wait_for_timeout(300)
            pg.screenshot(path=str(OUT / f'page_{page}.png'), full_page=True)
        (ROOT / 'review' / 'walk2.json').write_text(json.dumps(LOG, indent=1, ensure_ascii=False))
        b.close()


main()
print('done')
