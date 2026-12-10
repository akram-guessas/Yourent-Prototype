"""Third pass: tenant dialogs of registration #7 (3 tenants), opened then Discard/x. Same guard."""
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
    C.goto_rec(page, C.REG_ACTION, 7)
    for i in range(3):
        row = page.locator(".o_form_view [name='tenant_ids'] tr.o_data_row").nth(i).locator("td.o_data_cell").first
        row.click()
        page.wait_for_timeout(1500)
        C.snap(page, f"dlg_tenant_reg7_{i}", f"Registration #7, tenant dialog row {i}")
        C.close_dialog(page)
    C.discard(page)
    b.close()
print("blocked RPCs:", len(C.blocked))
