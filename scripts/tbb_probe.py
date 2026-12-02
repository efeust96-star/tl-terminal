"""Probe v4: value queries of the TBB data query system (JSON API with period KEYs, the pivot endpoint, getExcel). → tbb/probe4/"""
import json, re, ssl, subprocess, pathlib, urllib.request, urllib.parse, time
OUT = pathlib.Path('tbb/probe4'); OUT.mkdir(parents=True, exist_ok=True)
H = 'verisistemi.tbb.org.tr'; ORIG = f'https://{H}'
log = []
def chain_ctx(host):
    ctx = ssl.create_default_context()
    pem0 = subprocess.run(f'echo | openssl s_client -connect {host}:443 -servername {host} 2>/dev/null | openssl x509', shell=True, capture_output=True, text=True).stdout
    txt = subprocess.run(['openssl', 'x509', '-noout', '-text'], input=pem0, capture_output=True, text=True).stdout
    for uri in re.findall(r'CA Issuers - URI:(\S+)', txt):
        der = urllib.request.urlopen(uri, timeout=30).read()
        ctx.load_verify_locations(cadata=subprocess.run(['openssl', 'x509', '-inform', 'DER', '-outform', 'PEM'], input=der, capture_output=True).stdout.decode())
    return ctx
CTX = chain_ctx(H)
BASE = {'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) Chrome/120', 'token': 'asd', 'role': '1', 'LANG': 'tr', 'X-Requested-With': 'XMLHttpRequest', 'Origin': ORIG}
def call(name, url, body, form=False, ref='report_mali'):
    h = dict(BASE); h['Referer'] = f'{ORIG}/index.php?/tbb/{ref}'
    if form: data = urllib.parse.urlencode(body).encode(); h['Content-Type'] = 'application/x-www-form-urlencoded; charset=UTF-8'
    else: data = json.dumps(body).encode(); h['Content-Type'] = 'application/json'
    t = time.time()
    try:
        with urllib.request.urlopen(urllib.request.Request(url, data=data, headers=h, method='POST'), context=CTX, timeout=180) as r:
            b = r.read(); ext = 'xlsx' if b[:2] == b'PK' else 'json' if b[:1] in b'[{' else 'html'
            (OUT / f'{name}.{ext}').write_bytes(b)
            log.append(f'{r.status} {len(b):>9} {time.time()-t:5.1f}s {r.headers.get("Content-Type","")[:40]} {name} -> {b[:400]!r}')
            return b
    except urllib.error.HTTPError as e:
        b = e.read(); log.append(f'HTTP {e.code} {name} -> {b[:300]!r}')
    except Exception as e: log.append(f'ERR {type(e).__name__}: {str(e)[:200]} {name}')
    return b''
API = ORIG + '/api/router'
don = json.loads(call('donemler', API, {'route': 'donemler'}) or b'[]')
don.sort(key=lambda d: (d['YIL'], d['AY']))
last, prev = don[-1], don[-5]
log.append(f'   periods {len(don)}: first {don[0]} last {last}')
K = [last['KEY'], prev['KEY']]
call('donemlerIds', API, {'route': 'donemlerIds', 'donemler': [don[-9]['KEY'], last['KEY']]})
call('donemlerIds_obj', API, {'route': 'donemlerIds', 'donemler': [don[-9], last]})
P = json.loads((pathlib.Path('tbb/probe3/maliTablolarAll.json')).read_text()) if pathlib.Path('tbb/probe3/maliTablolarAll.json').exists() else json.loads(call('maliTablolarAll', API, {'route': 'maliTablolarAll'}))
roots = {}
for p in P: roots.setdefault((p['ROOT_KEY'], p['ROOT_TR_ADI'].strip()), 0); roots[(p['ROOT_KEY'], p['ROOT_TR_ADI'].strip())] += 1
for (k, n), c in sorted(roots.items(), key=lambda x: -x[1]): log.append(f'   root {k} {c:>6} {n}')
# choose the solo (non-consolidated) current-format statements
solo = [p for p in P if 'KONSOL' not in p['ROOT_TR_ADI'].upper()]
root = max({p['ROOT_KEY'] for p in solo}, key=lambda r: sum(1 for p in solo if p['ROOT_KEY'] == r))
mt = [p['UNIQUE_KEY'] for p in P if p['ROOT_KEY'] == root][:30]
log.append(f'   using root {root}: {[p["TR_ADI"] for p in P if p["UNIQUE_KEY"] in mt[:5]]}')
call('maliTablolar', API, {'route': 'maliTablolar', 'donemler': K, 'bankalar': []})
bk = json.loads(call('bankalar', API, {'route': 'bankalar', 'donemler': K, 'maliTablolar': mt}) or b'[]')
gr = json.loads(call('bankaGruplari', API, {'route': 'bankaGruplari', 'donemler': K, 'maliTablolar': mt}) or b'[]')
bids = [b.get('BANKA_KODU', b.get('ID')) for b in bk[:4]] if isinstance(bk, list) else []
log.append(f'   banks {len(bk) if isinstance(bk, list) else bk} sample {bk[:2] if isinstance(bk, list) else ""} · groups sample {gr[:2] if isinstance(gr, list) else gr}')
call('degerler', API, {'route': 'degerler', 'donemler': K, 'maliTablolar': mt, 'bankalar': bids, 'bankaGruplari': []})
call('degerler_grp', API, {'route': 'degerler', 'donemler': K, 'maliTablolar': mt, 'bankalar': [], 'bankaGruplari': [1, 2]})
call('allDegerler', API, {'route': 'allDegerler', 'donemler': K, 'maliTablolar': mt, 'bankalar': bids})
sel = {'TP': True, 'YP': True, 'TOPLAM': True}
call('getExcel', ORIG + '/api/getExcel', {'donemler': K, 'bankalar': bids, 'maliTablolar': mt, 'bankaGruplari': [], 'grups': [], 'olcum': None, 'kkb_terms': [], 'chartId': 1, 'reportType': 1, 'birimVal': 1, 'decimal': 2, 'selected': sel})
pv = {'donems': json.dumps(K), 'bankas': json.dumps(bids), 'tablos': json.dumps([{'UNIQUE_KEY': k} for k in mt[:10]]), 'grups': json.dumps([]), 'olcum': '', 'kkb_terms': json.dumps([]), 'chartId': 1, 'reportType': 1, 'birimVal': 1, 'pivotIndex': 0, 'decimal': 2, 'selected': json.dumps(sel)}
call('pivot_mali', f'{ORIG}/index.php?/tbb/pivot/{int(time.time()*1000)}', pv, form=True)
pv2 = dict(pv); pv2['tablos'] = json.dumps([next(p for p in P if p['UNIQUE_KEY'] == k) for k in mt[:10]])
call('pivot_mali2', f'{ORIG}/index.php?/tbb/pivot/{int(time.time()*1000)}', pv2, form=True)
# regional
BP = json.loads(pathlib.Path('tbb/probe3/blgParametrelerAll.json').read_text())
BR = json.loads(pathlib.Path('tbb/probe3/blgBolgelerAll.json').read_text())
log.append(f'   blg param sample {BP[0]} · region sample {BR[0]}')
uks = sorted({p['PARAMETRE_UK'] for p in BP})[:5]; regs = [r['KEY'] for r in BR[:4]]
call('blgDegerler', API, {'route': 'blgDegerler', 'paramYillar': [2023, 2024], 'paramBolgeler': regs, 'paramParametreler': uks}, ref='report_bolgeler')
call('blgDegerler_uk', API, {'route': 'blgDegerler', 'paramYillar': [2023, 2024], 'paramBolgeler': regs, 'paramParametreler': [p['UNIQUE_KEY'] for p in BP[:5]]}, ref='report_bolgeler')
for nm, par in (('uk', uks[:3]), ('unique', [p['UNIQUE_KEY'] for p in BP[:3]])):
    call(f'pivot_blg_{nm}', f'{ORIG}/index.php?/tbb/pivot/{int(time.time()*1000)}', {'donems': json.dumps([2023, 2024]), 'bankas': json.dumps(regs), 'tablos': json.dumps([{'param': x} for x in par]), 'grups': '[]', 'ranges': '[]', 'kkb_terms': '[]', 'chartId': 3, 'reportType': 3, 'birimVal': 1, 'pivotIndex': 0, 'decimal': 2, 'selected': json.dumps(sel)}, form=True, ref='report_bolgeler')
# Risk Merkezi
KR = json.loads(pathlib.Path('tbb/probe3/kkbRaporAdiAll.json').read_text()); KK = json.loads(pathlib.Path('tbb/probe3/kkbKategorilerAll.json').read_text())
r0 = KR[0]; cats = [k['UK_KATEGORI'] for k in KK if k['RAPOR_ADI'] == r0['RAPOR_ADI']][:6]
log.append(f'   kkb report {r0} cats {len(cats)} sample {[k for k in KK if k["RAPOR_ADI"] == r0["RAPOR_ADI"]][:2]}')
call('kkbDegerler', API, {'route': 'kkbDegerler', 'paramKategoriler': cats, 'paramYillar': ['2026-08', '2026-09'], 'paramRaporAdlari': [r0['UK_RAPOR']]}, ref='report_rm')
call('pivot_kkb', f'{ORIG}/index.php?/tbb/pivot/{int(time.time()*1000)}', {'donems': '[]', 'bankas': json.dumps(cats), 'tablos': json.dumps([{'reportname': r0['UK_RAPOR']}]), 'kkb_terms': json.dumps(['2026-08', '2026-09']), 'grups': '[]', 'olcum': '', 'chartId': 4, 'reportType': 4, 'birimVal': 1, 'pivotIndex': 0, 'decimal': 2, 'selected': json.dumps({'PERSON': True, 'COUNT': True, 'AMOUNT': True})}, form=True, ref='report_rm')
call('getExcel_kkb', ORIG + '/api/getExcel', {'donemler': [], 'bankalar': cats, 'maliTablolar': [{'reportname': r0['UK_RAPOR']}], 'kkb_terms': ['2026-08', '2026-09'], 'grups': [], 'bankaGruplari': [], 'chartId': 4, 'reportType': 4, 'birimVal': 1, 'decimal': 2, 'selected': {'PERSON': True, 'COUNT': True, 'AMOUNT': True}}, ref='report_rm')
(OUT / 'log.txt').write_text('\n'.join(log) + '\n'); print('\n'.join(log))
