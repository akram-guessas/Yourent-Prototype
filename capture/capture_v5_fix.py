"""Fix-pass capture (read-only, same guard as capture_v5.py):
- lease 19 (Liège, "to enter") tab Onboarding: source of the "non-residential" lease case (another lease than lease 23);
- lease 21 tab Onboarding at 1200 px: reference of the 19.1 layout with the chatter under the form (check only).
Usage: python capture_v5_fix.py <login> <password>
"""
import sys
from playwright.sync_api import sync_playwright
import capture_v5 as C

with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True)
    for w, lid, name in ((1440, 19, "lease19_onboarding"), (1200, 21, "lease21_onboarding_narrow")):
        ctx = b.new_context(viewport={"width": w, "height": 900}, locale="en-US")
        page = ctx.new_page()
        C.guard(page)
        r = ctx.request.post(f"{C.BASE}/web/session/authenticate", data={"jsonrpc": "2.0", "method": "call",
            "params": {"db": "irisbox191_dev", "login": sys.argv[1], "password": sys.argv[2]}})
        assert r.ok and "error" not in r.json()
        C.goto_rec(page, C.LEASE_ACTION, lid)
        C.tab(page, "Onboarding")
        page.wait_for_timeout(1500)
        C.snap(page, name, f"Lease {lid}, tab Onboarding, {w} px")
        page.screenshot(path=str(C.RAW / f"{name}.png"))
        C.discard(page)
        ctx.close()
    b.close()
print("blocked RPCs:", len(C.blocked))
