"""Second pass: new unsaved MyRent / IRISbox registration switched to 'Manual' (onchange only, then Discard).
Same guard as capture_v5.py. Usage: python capture_v5_manual.py <login> <password>"""
import json
import sys
from playwright.sync_api import sync_playwright
import capture_v5 as C


def main():
    with sync_playwright() as p:
        b = p.chromium.launch(channel="chrome", headless=True)
        ctx = b.new_context(viewport={"width": 1440, "height": 900}, locale="en-US")
        page = ctx.new_page()
        C.guard(page)
        r = ctx.request.post(f"{C.BASE}/web/session/authenticate", data={"jsonrpc": "2.0", "method": "call",
            "params": {"db": "irisbox191_dev", "login": sys.argv[1], "password": sys.argv[2]}})
        assert r.ok and "error" not in r.json()
        for kind, method in (("myrent", "action_new_myrent"), ("irisbox", "action_new_irisbox")):
            C.goto_rec(page, C.LEASE_ACTION, 21)
            page.evaluate("""async (m) => {
                const env = odoo.__WOWL_DEBUG__.root.env;
                const a = await env.services.orm.call('realty.tenancy', m, [[21]]);
                await env.services.action.doAction(a);
            }""", method)
            C.settle(page, 3500)
            page.locator(".o_form_view [name='registration_mode'] input").first.click()
            page.wait_for_timeout(800)
            if kind == "myrent":
                C.snap(page, "select_menu_open", "Registration mode select menu open")
            page.locator(".o_select_menu_item:has-text('Manual'), .dropdown-item:has-text('Manual')").first.click()
            page.wait_for_timeout(2000)
            for nm in C.tab_names(page):
                C.tab(page, nm)
                C.snap(page, f"new_{kind}_manual_{C.slug(nm)}", f"New unsaved {kind} registration, manual mode, tab {nm}")
            C.discard(page)
            if page.locator(".modal:visible").count():
                C.close_dialog(page)
        b.close()
    print("blocked RPCs:", len(C.blocked), C.blocked)
    (C.RAW / "meta_manual.json").write_text(json.dumps({"log": C.log, "blocked": C.blocked}, indent=1))


if __name__ == "__main__":
    main()
