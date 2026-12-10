"""V5 read-only DOM + CSS capture (irisbox191_dev, http://localhost:8400 only).

Same safety as v5_step1/capture_v5_step1.py:
- every request that is not http://localhost:8400 is aborted;
- every RPC to web_save / create / write / unlink and every MyRent / IRISbox action method is aborted;
- no header button is clicked; dialogs are closed with Discard / x; unsaved forms are discarded.
Output: raw/<name>.html (body innerHTML at that moment), raw/meta.json, css/*.css (compiled bundles), fonts.
Usage: python capture_v5.py <login> <password>
"""
import json
import re
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE = "http://localhost:8400"
OUT = Path(__file__).resolve().parent
RAW = OUT / "raw"
CSS = OUT / "css"
RAW.mkdir(exist_ok=True)
CSS.mkdir(exist_ok=True)
LOGIN, PWD = sys.argv[1], sys.argv[2]
REG_ACTION = "realty_tenancy_myrent.realty_tenancy_myrent_action"
LEASE_ACTION = "realty_tenancy.realty_tenancy_action_form"
log = []
blocked = []


def guard(page):
    def handler(route):
        body = route.request.post_data or ""
        if '"method"' in body and re.search(
            r'"method":\s*"(action_register_lease|action_register_irixbox_lease|action_finalise_irisbox_registration|'
            r'irisbox_check_status|myrent_check_status|irisbox_upload_[a-z_]+|action_irisbox_delete_document|'
            r'action_delete_document|register_amendment|web_save|create|write|unlink|action_[a-z_]*irisbox[a-z_]*|'
            r'action_[a-z_]*myrent[a-z_]*send[a-z_]*)"', body):
            # action_new_myrent / action_new_irisbox only return a window action: allowed explicitly below
            if re.search(r'"method":\s*"action_new_(myrent|irisbox)"', body):
                return route.continue_()
            blocked.append(body[:200])
            print("BLOCKED RPC:", body[:200], flush=True)
            return route.abort()
        return route.continue_()
    page.route(re.compile(r"^http://localhost:8400/web/dataset/call_(kw|button).*"), handler)
    page.context.route(re.compile(r"^(?!http://localhost:8400).*"), lambda r: r.abort())


def settle(page, t=2500):
    page.wait_for_load_state("load")
    page.wait_for_selector(".o_action_manager .o_view_controller", timeout=60000)
    page.wait_for_timeout(t)


def clean_notifs(page):
    page.evaluate("() => document.querySelectorAll('.o_notification_manager .o_notification').forEach(n => n.remove())")


def freeze_values(page):
    """Copy live input values / checked states into attributes, so the outerHTML shows what the screen shows."""
    page.evaluate("""() => {
        document.querySelectorAll('input, textarea, select').forEach(e => {
            if (e.type === 'checkbox' || e.type === 'radio') { if (e.checked) e.setAttribute('checked', ''); else e.removeAttribute('checked'); }
            else if (e.tagName === 'TEXTAREA') { e.textContent = e.value; }
            else if (e.tagName === 'SELECT') { Array.from(e.options).forEach(o => { if (o.selected) o.setAttribute('selected', ''); else o.removeAttribute('selected'); }); }
            else if (e.type !== 'file') { e.setAttribute('value', e.value); }
        });
    }""")


def snap(page, name, note):
    clean_notifs(page)
    freeze_values(page)
    html = page.evaluate("() => document.body.innerHTML")
    (RAW / f"{name}.html").write_text(html)
    log.append({"name": name, "note": note, "url": page.url})
    print("snap", name, "|", note, flush=True)


def tab(page, label):
    links = page.locator(".o_form_view .o_notebook .nav-link")
    for i in range(links.count()):
        if links.nth(i).inner_text().strip() == label and links.nth(i).is_visible():
            links.nth(i).click()
            page.wait_for_timeout(800)
            return True
    return False


def tab_names(page):
    links = page.locator(".o_form_view .o_notebook .nav-link")
    return [links.nth(i).inner_text().strip() for i in range(links.count()) if links.nth(i).is_visible()]


def slug(s):
    return re.sub(r"[^a-z0-9]+", "_", s.lower()).strip("_")


def close_dialog(page):
    dlg = page.locator(".modal:visible").last
    for label in ("Discard", "Close", "Cancel"):
        b = dlg.locator(f".modal-footer button:visible:has-text('{label}')")
        if b.count():
            b.first.click()
            page.wait_for_timeout(700)
            return label
    dlg.locator(".btn-close").first.click()
    page.wait_for_timeout(700)
    return "x"


def discard(page):
    d = page.locator(".o_form_button_cancel")
    if d.count() and d.first.is_visible():
        d.first.click()
        page.wait_for_timeout(700)


def goto_rec(page, action, rid):
    page.goto(f"{BASE}/odoo/action-{action}/{rid}")
    settle(page)


def open_dialog_js(page, model, res_id=None, ctx=None, title=None):
    page.evaluate("""async ([model, resId, ctx, title]) => {
        const env = odoo.__WOWL_DEBUG__.root.env;
        const {FormViewDialog} = odoo.loader.modules.get('@web/views/view_dialogs/form_view_dialog');
        env.services.dialog.add(FormViewDialog, {resModel: model, resId: resId || false, context: ctx || {}, title: title || ''});
    }""", [model, res_id, ctx, title])
    page.wait_for_timeout(2000)


def main():
    with sync_playwright() as p:
        b = p.chromium.launch(channel="chrome", headless=True)
        ctx = b.new_context(viewport={"width": 1440, "height": 900}, locale="en-US")
        page = ctx.new_page()
        guard(page)
        r = ctx.request.post(f"{BASE}/web/session/authenticate", data={"jsonrpc": "2.0", "method": "call",
            "params": {"db": "irisbox191_dev", "login": LOGIN, "password": PWD}})
        assert r.ok and "error" not in r.json(), r.text()[:300]

        # ---------- leases, Onboarding tab ----------
        goto_rec(page, LEASE_ACTION, 21)
        meta = page.evaluate("""() => ({html_attrs: Array.from(document.documentElement.attributes).map(a => [a.name, a.value]),
            body_class: document.body.className,
            css: Array.from(document.querySelectorAll('link[rel=stylesheet]')).map(l => l.href),
            inline_css: Array.from(document.querySelectorAll('style')).map(s => s.textContent)})""")
        snap(page, "lease21_contract", "Lease 21, tab Contract (rest)")
        # hover card of the first badge
        pill = page.locator(".o_form_view .o_yr_al_line .o_yr_alpill:not(.o_yr_alpill_more)").first
        pill.hover()
        page.wait_for_timeout(700)
        snap(page, "lease21_hovercard", "Lease 21, hover card of 'Missing information'")
        page.mouse.move(5, 5)
        page.wait_for_timeout(400)
        for lid in (21, 2, 7, 23):
            goto_rec(page, LEASE_ACTION, lid)
            tab(page, "Onboarding")
            snap(page, f"lease{lid}_onboarding", f"Lease {lid}, tab Onboarding")
        # '+n more' list: narrow viewport so the badge line overflows
        goto_rec(page, LEASE_ACTION, 21)
        for w in (700, 600, 520, 460):
            page.set_viewport_size({"width": w, "height": 900})
            page.wait_for_timeout(1200)
            more = page.locator(".o_form_view .o_yr_alpill_more:visible")
            if more.count():
                more.first.click()
                page.wait_for_timeout(900)
                snap(page, "lease21_more_list", f"Lease 21 at {w}px, '+n more' list open")
                page.keyboard.press("Escape")
                break
        page.set_viewport_size({"width": 1440, "height": 900})
        page.wait_for_timeout(800)
        # lease dates dialog (same action as the yr_period widget)
        page.evaluate("""async () => {
            const env = odoo.__WOWL_DEBUG__.root.env;
            const a = await env.services.orm.call('realty.tenancy', 'action_open_dates_wizard', [[21]]);
            await env.services.action.doAction(a);
        }""")
        page.wait_for_timeout(2500)
        snap(page, "dlg_lease_dates", "Lease 21, Lease dates dialog (action_open_dates_wizard)")
        close_dialog(page)
        # many2one dropdown with 'Create and edit...' (an editable many2one of the lease form)
        goto_rec(page, LEASE_ACTION, 21)
        inp = page.locator(".o_form_view .o_field_many2one[name='expert_id'] input, .o_form_view .o_field_widget[name='expert_id'] input")
        if inp.count():
            inp.first.click()
            inp.first.fill("ELEC-3D-002")
            page.wait_for_timeout(1500)
            snap(page, "m2o_dropdown", "Lease 21, many2one dropdown with typed text (Create / Create and edit...)")
            page.keyboard.press("Escape")
            page.wait_for_timeout(300)
            inp.first.fill("")
            page.wait_for_timeout(300)
        discard(page)
        # meter form dialog in create mode (what 'Create and edit...' opens)
        open_dialog_js(page, "realty.counter", None, {"default_name": "ELEC-3D-002"}, "Create Electricity counter")
        snap(page, "dlg_counter_new", "New realty.counter in a FormViewDialog (Create and edit...)")
        close_dialog(page)
        # landlord partner dialog
        open_dialog_js(page, "res.partner", 61, {}, "Open: Landlord")
        snap(page, "dlg_landlord", "Landlord partner 61 in a FormViewDialog")
        close_dialog(page)
        discard(page)

        # ---------- registrations ----------
        for rid, label in [(3, "irisbox_draft"), (4, "irisbox_sent"), (5, "myrent_sent"), (6, "myrent_draft"), (7, "myrent_draft")]:
            goto_rec(page, REG_ACTION, rid)
            names = tab_names(page)
            for nm in names:
                tab(page, nm)
                snap(page, f"reg{rid}_{slug(nm)}", f"Registration #{rid} ({label}), tab {nm}")
                if nm == "Registration Data" and rid in (3, 5):
                    row = page.locator(".o_form_view .tab-pane.active [name='tenant_ids'] tr.o_data_row td.o_data_cell").first
                    if row.count():
                        row.click()
                        page.wait_for_timeout(1500)
                        snap(page, f"dlg_tenant_reg{rid}", f"Registration #{rid}, tenant dialog")
                        close_dialog(page)
                if nm == "Registration Info" and rid in (4, 5):
                    card = page.locator(".o_form_view .tab-pane.active .o_kanban_record:not(.o_kanban_ghost)").first
                    if card.count():
                        card.click(position={"x": 10, "y": 10})
                        page.wait_for_timeout(1500)
                        snap(page, f"dlg_document_reg{rid}", f"Registration #{rid}, document dialog")
                        close_dialog(page)
                if nm == "Property details" and rid == 3:
                    # open the electricity counter dropdown (no_create today)
                    ec = page.locator(".o_form_view [name='electric_counter'] input")
                    if ec.count() and ec.first.is_editable():
                        ec.first.click()
                        page.wait_for_timeout(1200)
                        snap(page, "reg3_counter_dropdown", "Registration #3, electricity counter dropdown (today, no create)")
                        page.keyboard.press("Escape")
                        page.wait_for_timeout(300)
            discard(page)

        # ---------- new unsaved registrations, automatic then manual ----------
        for kind, method in (("myrent", "action_new_myrent"), ("irisbox", "action_new_irisbox")):
            goto_rec(page, LEASE_ACTION, 21)
            page.evaluate("""async (m) => {
                const env = odoo.__WOWL_DEBUG__.root.env;
                const a = await env.services.orm.call('realty.tenancy', m, [[21]]);
                await env.services.action.doAction(a);
            }""", method)
            settle(page, 3500)
            for nm in tab_names(page):
                tab(page, nm)
                snap(page, f"new_{kind}_{slug(nm)}", f"New unsaved {kind} registration, tab {nm}")
            # switch the registration mode to manual (onchange only, nothing saved)
            sel = page.locator(".o_form_view [name='registration_mode'] select")
            if sel.count():
                opts = sel.first.evaluate("s => Array.from(s.options).map(o => [o.value, o.textContent.trim()])")
                manual = [o for o in opts if 'anual' in o[1]]
                if manual:
                    sel.first.select_option(manual[0][0])
                    page.wait_for_timeout(2000)
                    for nm in tab_names(page):
                        tab(page, nm)
                        snap(page, f"new_{kind}_manual_{slug(nm)}", f"New unsaved {kind} registration, manual mode, tab {nm}")
            else:
                print("registration_mode is not a select:", page.locator(".o_form_view [name='registration_mode']").first.inner_html()[:300])
            discard(page)
            dlg = page.locator(".modal:visible")
            if dlg.count():
                close_dialog(page)

        # ---------- compiled CSS + fonts ----------
        for i, href in enumerate(meta["css"]):
            resp = ctx.request.get(href)
            fn = f"bundle_{i}.css"
            (CSS / fn).write_text(resp.text())
            print("css", fn, href, len(resp.text()))
        for i, s in enumerate(meta["inline_css"]):
            (CSS / f"inline_{i}.css").write_text(s)
        fonts = set()
        for f in CSS.glob("bundle_*.css"):
            for u in re.findall(r"url\(([^)]+)\)", f.read_text()):
                u = u.strip("'\" ")
                if re.search(r"\.(woff2?|ttf|otf)(\?|#|$)", u):
                    fonts.add(u)
        fdir = CSS / "fonts"
        fdir.mkdir(exist_ok=True)
        fmap = {}
        for u in sorted(fonts):
            full = u if u.startswith("http") else BASE + (u if u.startswith("/") else "/" + u)
            resp = ctx.request.get(full)
            name = re.sub(r"[^A-Za-z0-9._-]", "_", u.split("/")[-1].split("?")[0].split("#")[0])
            if resp.ok:
                (fdir / name).write_bytes(resp.body())
                fmap[u] = name
        meta["fonts"] = fmap
        (RAW / "meta.json").write_text(json.dumps({"meta": meta, "log": log, "blocked": blocked}, indent=1))
        b.close()
    print("blocked RPCs:", len(blocked))


if __name__ == "__main__":
    main()
