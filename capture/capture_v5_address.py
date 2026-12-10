"""Fourth pass: open the property address (yr_address parts) on registrations #3, #4 (and #7 in the fix pass: python capture_v5_address.py <login> <pwd> 7); nothing typed; Escape + Discard."""
import sys
from playwright.sync_api import sync_playwright
import capture_v5 as C

with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True)
    ctx = b.new_context(viewport={"width": 1440, "height": 900}, locale="en-US")
    page = ctx.new_page()
    C.guard(page)
    r = ctx.request.post(f"{C.BASE}/web/session/authenticate", data={"jsonrpc": "2.0", "method": "call",
        "params": {"db": "irisbox191_dev", "login": sys.argv[1], "password": sys.argv[2]}})
    assert r.ok and "error" not in r.json()
    for rid in tuple(int(x) for x in sys.argv[3:]) or (3, 4):
        C.goto_rec(page, C.REG_ACTION, rid)
        C.tab(page, "Registration Data")
        btns = page.locator(".o_form_view .tab-pane.active button.o_yr_addrx_read")
        print(rid, "address buttons:", btns.count())
        # the property address is the one inside the 'Property' section
        target = None
        for i in range(btns.count()):
            sect = btns.nth(i).evaluate("e => (e.closest('.o_yr_sect') || e.closest('.o_group') || {}).innerText || ''")
            if 'PROPERTY' in sect.upper()[:40] or 'Property' in sect[:40]:
                target = btns.nth(i)
        if target is None and btns.count():
            target = btns.nth(btns.count() - 1)
        if target is not None:
            target.click()
            page.wait_for_timeout(1500)
            C.snap(page, f"reg{rid}_address_open", f"Registration #{rid}, property address parts open (yr_address)")
            page.keyboard.press("Escape")
            page.wait_for_timeout(500)
        C.discard(page)
    b.close()
print("blocked RPCs:", len(C.blocked))
