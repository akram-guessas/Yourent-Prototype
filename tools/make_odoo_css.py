#!/usr/bin/env python3
"""Turn the captured compiled backend CSS (capture/css/bundle_1.css = web.assets_web.min.css of the 19.1 instance)
into src/odoo/odoo_css.js: fonts inlined (woff2 only), other server URLs dropped (they cannot load from file://).

Also writes capture/css/odoo_full_inlined.css (input of tools/purge_css.py, which then rewrites odoo_css.js with
only the rules used by the prototype screens).
Usage: python3 tools/make_odoo_css.py
"""
import base64
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CSS = ROOT / "capture" / "css"
OUT = ROOT / "src" / "odoo"
OUT.mkdir(parents=True, exist_ok=True)

css = (CSS / "bundle_1.css").read_text()
fonts = {
    "fontawesome-webfont.woff2": "font/woff2",
    "odoo_ui_icons.woff2": "font/woff2",
}


def font_face(m):
    block = m.group(0)
    for name, mime in fonts.items():
        if name in block:
            data = base64.b64encode((CSS / "fonts" / name).read_bytes()).decode()
            block = re.sub(r"src:[^;}]*", f"src: url(data:{mime};base64,{data}) format('woff2')", block, count=1)
            return block
    # other @font-face (emojifont, local()) stay as they are
    return block


css = re.sub(r"@font-face\s*\{[^}]*\}", font_face, css)
# server URLs that cannot load offline
css = re.sub(r"url\((['\"]?)/(?!/)[^)'\"]*\1\)", "none", css)
css = re.sub(r"/\*# sourceMappingURL=[^*]*\*/", "", css)

(CSS / "odoo_full_inlined.css").write_text(css)
(OUT / "odoo_css.js").write_text("window.ODOO_CSS = " + json.dumps(css) + ";\n")
print(OUT / "odoo_css.js", round((OUT / "odoo_css.js").stat().st_size / 1024), "KB")
