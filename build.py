#!/usr/bin/env python3
"""Builds index.html (a single self-contained page: the TCMB terminal) from src/, vendor/ and data/.

data/ holds raw EVDS answers (markdown tables). They are kept current by scripts/update.py,
which merges small recent-window fetches into them; see that file for the series codes.
"""
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent
IDS = ['cb_ab', 'cb_res', 'cb_irfcl', 'cb_liqd', 'mc_gdp', 'mc_sec', 'mc_lab', 'mc_fis', 'bp_ca', 'bp_fin', 'bp_trd', 'bp_px', 'bp_ext', 'bp_iip', 'bp_st']


def read(p):
    return (ROOT / p).read_text(encoding='utf-8')


def main():
    raw = {}
    for i in IDS:
        f = ROOT / 'data' / f'{i}.txt'
        raw[i] = f.read_text(encoding='utf-8') if f.exists() else ''
    # sanity checks so a bad fetch never replaces a good page
    for i, n in (('cb_ab', 50), ('cb_res', 50), ('cb_liqd', 50), ('cb_irfcl', 12), ('mc_gdp', 20), ('mc_sec', 20), ('mc_lab', 24), ('mc_fis', 24), ('bp_ca', 24), ('bp_fin', 24), ('bp_trd', 24), ('bp_px', 24), ('bp_ext', 12), ('bp_iip', 12), ('bp_st', 24)):
        if raw[i].count('\n|') < n:
            sys.exit(f'{i}.txt looks empty or malformed; not building')
    asof = read('data/asof.txt').strip()

    part = read('src/template.html').replace('__ASOF__', asof)
    style_start, style_end = part.index('<style>'), part.index('</style>') + len('</style>')
    style, body = part[style_start:style_end], (part[:style_start] + part[style_end:]).strip()
    data_js = 'window.TT_ASOF = ' + json.dumps(asof) + ';\nwindow.TT_RAW = ' + json.dumps(raw, ensure_ascii=False) + ';'
    safe = lambda s: s.replace('</script', '<\\/script')

    html = f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="refresh" content="1800">
<title>Ağababa Terminal · TCMB · Makro · Dış Sektör</title>
{style}
<script>{read('vendor/d3.min.js')}</script>
<script>{safe(data_js)}</script>
<script>{read('src/shim.js')}</script>
</head>
<body>
<div id="dash-root">
{body}
</div>
<script>{read('src/charts.js')}</script>
<script>{read('src/logic.js')}</script>
<script>{read('src/clock.js')}</script>
<script>{read('src/cbrt.js')}</script>
<script>{read('src/macro.js')}</script>
<script>{read('src/bop.js')}</script>
<script>{read('src/nav.js')}</script>
</body>
</html>
'''
    (ROOT / 'index.html').write_text(html, encoding='utf-8')
    print('index.html built,', len(html), 'bytes, as of', asof)


if __name__ == '__main__':
    main()
