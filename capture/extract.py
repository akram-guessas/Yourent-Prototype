"""Cut the raw body snapshots (raw/*.html) into the fragments the prototype uses, and write src/data/dom.js + src/data/img.js.

- navbar: header.o_navbar (one copy)
- snaps[name]: innerHTML of .o_action_manager (control panel + form + chatter), one per captured screen/tab
- pop[name]: .o_popover outerHTML (hover card, "+n more" list), dd[name]: many2one dropdown <ul>
- dlg[name]: .o_dialog outerHTML (Odoo FormViewDialog)
Images (/web/image..., /web/static/...png|svg) are fetched once from the local server (when reachable) and stored in
img.js as data URIs; the prototype swaps them at render time.
Usage: python extract.py [login password]   (images need the server on http://localhost:8400)
"""
import base64
import json
import re
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
RAW = HERE / "raw"
DATA = HERE.parent / "src" / "data"
DATA.mkdir(parents=True, exist_ok=True)
BASE = "http://localhost:8400"

SNAPS = ["lease21_contract", "lease21_onboarding", "lease2_onboarding", "lease23_onboarding",
         "reg3_registration_data", "reg3_property_details", "reg4_registration_info", "reg4_registration_data",
         "reg4_property_details", "reg5_registration_info", "reg5_registration_data", "reg7_registration_data",
         "reg6_registration_data", "new_myrent_registration_data", "new_irisbox_registration_data",
         "new_irisbox_property_details", "new_myrent_manual_registration_info", "new_irisbox_manual_registration_info",
         "reg3_address_open", "reg4_address_open", "reg7_address_open", "lease19_onboarding"]
POPS = {"hovercard": "lease21_hovercard", "morelist": "lease21_more_list"}
DLGS = {"lease_dates": "dlg_lease_dates", "counter_new": "dlg_counter_new", "landlord": "dlg_landlord",
        "tenant_reg3": "dlg_tenant_reg3", "tenant_reg5": "dlg_tenant_reg5", "tenant_reg7_0": "dlg_tenant_reg7_0",
        "tenant_reg7_1": "dlg_tenant_reg7_1", "tenant_reg7_2": "dlg_tenant_reg7_2", "document_reg4": "dlg_document_reg4",
        "document_reg5": "dlg_document_reg5"}

JS_CLEAN = """(root) => {
  root.querySelectorAll('script, .o_notification_manager .o_notification').forEach(e => e.remove());
  // keep the markup, drop live ids of OWL portals that point nowhere
  return root;
}"""


def squeeze(html):
    html = re.sub(r"<!--.*?-->", "", html, flags=re.S)
    html = re.sub(r">\s+<", "><", html)
    return html


# Privacy (fix pass): no server address in the bundle, and the IRISbox test-server document references (40 hex
# characters) replaced by an obvious placeholder. Only the two test references of the registrations stay.
DOC_REF = "TEST-DOC-REF-PLACEHOLDER"


def privacy(html):
    html = html.replace(BASE, "")
    return re.sub(r"\b[0-9a-f]{40}\b", DOC_REF, html)


def main():
    out = {"navbar": "", "snaps": {}, "pop": {}, "dd": {}, "dlg": {}}
    imgs = set()
    with sync_playwright() as p:
        b = p.chromium.launch(channel="chrome", headless=True)
        ctx = b.new_context()
        page = ctx.new_page()
        page.route("**/*", lambda r: r.abort() if not r.request.url.startswith("data:") else r.continue_())

        def load(name):
            page.set_content("<body class='o_web_client'>" + (RAW / f"{name}.html").read_text() + "</body>",
                             wait_until="domcontentloaded")
            page.evaluate("() => document.querySelectorAll('script').forEach(e => e.remove())")

        load("lease21_contract")
        out["navbar"] = page.evaluate("() => document.querySelector('header.o_navbar').outerHTML")
        for n in SNAPS:
            load(n)
            out["snaps"][n] = page.evaluate("() => document.querySelector('.o_action_manager').innerHTML")
        for k, n in POPS.items():
            load(n)
            out["pop"][k] = page.evaluate("() => { const e = document.querySelector('.o-overlay-container .o_popover'); return e ? e.outerHTML : ''; }")
        load("m2o_dropdown")
        out["dd"]["m2o_create"] = page.evaluate("() => document.querySelector('ul.o-autocomplete--dropdown-menu').outerHTML")
        for k, n in DLGS.items():
            load(n)
            out["dlg"][k] = page.evaluate("() => { const e = document.querySelector('.o-overlay-container .o_dialog') || document.querySelector('.o_dialog'); return e ? e.outerHTML : ''; }")
            if not out["dlg"][k]:
                print("no dialog in", n)
        b.close()

    def walk(v):
        if isinstance(v, dict):
            return {k: walk(x) for k, x in v.items()}
        return privacy(squeeze(v))
    out = walk(out)
    for s in json.dumps(out).split('src=\\"')[1:]:
        u = s.split('\\"')[0]
        if not u.startswith("data:"):
            imgs.add(u.replace("&amp;", "&"))
    (DATA / "dom.js").write_text("/* Captured from the local 19.1 test instance, see ../README.md. */\nwindow.DOM = "
                                 + json.dumps(out, ensure_ascii=False) + ";\n")
    print("dom.js", (DATA / "dom.js").stat().st_size, "bytes;", len(out["snaps"]), "snaps;", len(imgs), "images")

    imap = {}
    if len(sys.argv) >= 3:
        with sync_playwright() as p:
            b = p.chromium.launch(channel="chrome", headless=True)
            ctx = b.new_context()
            r = ctx.request.post(f"{BASE}/web/session/authenticate", data={"jsonrpc": "2.0", "method": "call",
                "params": {"db": "irisbox191_dev", "login": sys.argv[1], "password": sys.argv[2]}})
            assert r.ok
            for u in sorted(imgs):
                full = BASE + u if u.startswith("/") else None
                if not full:
                    continue
                resp = ctx.request.get(full)
                if not resp.ok:
                    print("img fail", u, resp.status)
                    continue
                ct = resp.headers.get("content-type", "image/png").split(";")[0]
                body = resp.body()
                imap[u] = f"data:{ct};base64," + base64.b64encode(body).decode()
                print("img", u, ct, len(body))
            b.close()
        (DATA / "img.js").write_text("window.ODOO_IMG = " + json.dumps(imap) + ";\n")


if __name__ == "__main__":
    main()
