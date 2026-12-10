#!/usr/bin/env python3
"""Bundle src/ into one self-contained file: prototype_myrent_irisbox_v5.html.
It opens by double-click (file://) or from any static server: CSS, fonts, icons, images and data are all inline.
Usage: python3 build.py
"""
import pathlib
import re

HERE = pathlib.Path(__file__).resolve().parent
SRC = HERE / 'src'
OUT = HERE / 'prototype_myrent_irisbox_v5.html'
DATA = {'odoo/odoo_css.js', 'data/dom.js', 'data/img.js', 'data/shell_img.js'}  # generated data (JSON strings)

html = (SRC / 'index.html').read_text(encoding='utf-8')
html = re.sub(r'<link rel="stylesheet" href="([^"]+)">',
              lambda m: '<style>\n' + (SRC / m.group(1)).read_text(encoding='utf-8') + '\n</style>', html)


def js(m):
    name = m.group(1)
    code = (SRC / name).read_text(encoding='utf-8')
    if '</script' in code.lower():
        if name not in DATA:
            raise SystemExit(f'{name} contains </script')
        # inside JSON strings "<\/" is the same text as "</"
        code = re.sub(r'</(script)', r'<\\/\1', code, flags=re.I)
    return '<script>\n' + code + '\n</script>'


html = re.sub(r'<script src="([^"]+)"></script>', js, html)
if re.search(r'(src|href)="(?!data:|#|https?:)[^"]+\.(js|css|png|jpg|woff2?)"', html):
    raise SystemExit('a local file reference is left in the bundle')
OUT.write_text(html, encoding='utf-8')
print(f'{OUT.name} - {OUT.stat().st_size / 1024 / 1024:.2f} MB')
