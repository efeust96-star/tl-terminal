"""Probe v3: the TBB data query system's JSON API (/api/router) for all three reports — bank financial statements,
regional (province) statistics and Risk Merkezi statistics — plus the statistical reports list. Saves to tbb/probe3/."""
import json, re, ssl, subprocess, pathlib, urllib.request, urllib.parse, time
OUT = pathlib.Path('tbb/probe3'); OUT.mkdir(parents=True, exist_ok=True)
H = 'verisistemi.tbb.org.tr'; API = f'https://{H}/api/router'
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
HDR = {'User-Agent': 'Mozilla/5.0', 'Content-Type': 'application/json', 'Accept': 'application/json', 'token': 'asd', 'role': '1', 'LANG': 'tr', 'X-Requested-With': 'XMLHttpRequest', 'Origin': f'https://{H}', 'Referer': f'https://{H}/index.php?/tbb/report_mali'}
def api(name, body):
    t = time.time()
    try:
        req = urllib.request.Request(API, data=json.dumps(body).encode(), headers=HDR, method='POST')
        with urllib.request.urlopen(req, context=CTX, timeout=120) as r:
            b = r.read(); (OUT / (name + '.json')).write_bytes(b)
            try: j = json.loads(b)
            except ValueError: j = None
            n = len(j) if isinstance(j, list) else (len(j.get('data', [])) if isinstance(j, dict) and isinstance(j.get('data'), list) else '?')
            log.append(f'{r.status} {len(b):>9} {time.time()-t:5.1f}s n={n} {name} {json.dumps(body, ensure_ascii=False)[:160]} -> {b[:300]!r}')
            return j
    except Exception as e:
        log.append(f'ERR {type(e).__name__}: {str(e)[:200]} {name}'); return None
lst = lambda j: j if isinstance(j, list) else (j.get('data') if isinstance(j, dict) else None) or []
# --- financial statements
don = api('donemler', {'route': 'donemler'})
banks = api('allBankalar', {'route': 'allBankalar'})
params = api('maliTablolarAll', {'route': 'maliTablolarAll'})
api('bankaGrupDonemlerAll', {'route': 'bankaGrupDonemlerAll'})
D = lst(don); B = lst(banks); P = lst(params)
log.append(f'   periods {len(D)} sample {D[:3]} · banks {len(B)} sample {B[:2]} · params {len(P)} sample {P[:3]}')
if D and P:
    last = sorted(D, key=lambda d: (d.get('YIL', 0), d.get('AY', 0)))[-1]
    roots = [p for p in P if not p.get('PID') and not p.get('PARENT_ID')][:3] or P[:3]
    keys = [p.get('UNIQUE_KEY') or p.get('ID') for p in P[:40]]
    bk = [b.get('ID') for b in B[:3]]
    api('degerler_one', {'route': 'degerler', 'donemler': [last], 'maliTablolar': keys, 'bankalar': bk, 'bankaGruplari': []})
    api('degerler_grp', {'route': 'degerler', 'donemler': [last], 'maliTablolar': keys, 'bankalar': [], 'bankaGruplari': [1]})
    api('allDegerler', {'route': 'allDegerler', 'donemler': [last], 'maliTablolar': keys, 'bankalar': bk})
    api('bankaGruplari', {'route': 'bankaGruplari', 'donemler': [last], 'maliTablolar': keys})
    api('bankalar', {'route': 'bankalar', 'donemler': [last], 'maliTablolar': keys})
# --- regional statistics
api('blgYillarAll', {'route': 'blgYillarAll'}); api('blgBolgelerAll', {'route': 'blgBolgelerAll'}); api('blgParametrelerAll', {'route': 'blgParametrelerAll'})
Y = lst(json.loads((OUT / 'blgYillarAll.json').read_text() or 'null')) if (OUT / 'blgYillarAll.json').exists() else []
R = lst(json.loads((OUT / 'blgBolgelerAll.json').read_text() or 'null')) if (OUT / 'blgBolgelerAll.json').exists() else []
PR = lst(json.loads((OUT / 'blgParametrelerAll.json').read_text() or 'null')) if (OUT / 'blgParametrelerAll.json').exists() else []
log.append(f'   blg years {Y[:3]}.. {len(Y)} · regions {len(R)} {R[:2]} · params {len(PR)} {PR[:3]}')
if Y and R and PR:
    idk = lambda x: x.get('ID', x.get('id', x)) if isinstance(x, dict) else x
    api('blgDegerler', {'route': 'blgDegerler', 'paramYillar': [idk(y) for y in Y[-2:]], 'paramBolgeler': [idk(r) for r in R[:5]], 'paramParametreler': [idk(p) for p in PR[:5]]})
    api('blgDegerler_obj', {'route': 'blgDegerler', 'paramYillar': Y[-2:], 'paramBolgeler': R[:5], 'paramParametreler': PR[:5]})
# --- Risk Merkezi
for r in ('kkbYillarAll', 'kkbRaporAdiAll', 'kkbKategorilerAll'): api(r, {'route': r})
KY = lst(json.loads((OUT / 'kkbYillarAll.json').read_text() or 'null')) if (OUT / 'kkbYillarAll.json').exists() else []
KR = lst(json.loads((OUT / 'kkbRaporAdiAll.json').read_text() or 'null')) if (OUT / 'kkbRaporAdiAll.json').exists() else []
KK = lst(json.loads((OUT / 'kkbKategorilerAll.json').read_text() or 'null')) if (OUT / 'kkbKategorilerAll.json').exists() else []
log.append(f'   kkb years {len(KY)} {KY[:3]} · reports {len(KR)} {KR[:3]} · categories {len(KK)} {KK[:3]}')
if KY and KR and KK:
    idk = lambda x: x.get('ID', x.get('id', x)) if isinstance(x, dict) else x
    api('kkbDegerler', {'route': 'kkbDegerler', 'paramKategoriler': [idk(k) for k in KK[:5]], 'paramYillar': [idk(y) for y in KY[-2:]], 'paramRaporAdlari': [idk(r) for r in KR[:2]]})
    api('kkbDegerler_obj', {'route': 'kkbDegerler', 'paramKategoriler': KK[:5], 'paramYillar': KY[-2:], 'paramRaporAdlari': KR[:2]})
# --- page scripts of the other two reports (to see the exact request shapes)
for rep in ('report_bolgeler', 'report_rm'):
    try:
        h = urllib.request.urlopen(urllib.request.Request(f'https://{H}/index.php?/tbb/{rep}', headers={'User-Agent': 'Mozilla/5.0'}), context=CTX, timeout=60).read().decode('utf-8', 'replace')
        (OUT / f'{rep}.html').write_text(h)
        for s in re.findall(r'<script[^>]+src="([^"]+)"', h):
            if '/views/js/' in s and not re.search(r'helper|3rd|sample_data|api_consumer|lang/', s):
                u = urllib.parse.urljoin(f'https://{H}/', s)
                (OUT / (rep + '__' + re.sub(r'[^A-Za-z0-9._-]', '_', s.split('?')[0])[-60:])).write_bytes(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), context=CTX, timeout=60).read())
                log.append(f'   saved {rep} script {s}')
    except Exception as e: log.append(f'ERR {rep}: {e}')
# --- statistical reports list on tbb.org.tr
try:
    h = urllib.request.urlopen(urllib.request.Request('https://www.tbb.org.tr/banka-ve-sektor-bilgileri/istatistiki-raporlar', headers={'User-Agent': 'Mozilla/5.0'}), timeout=60).read().decode('utf-8', 'replace')
    (OUT / 'tbb_ist.html').write_text(h)
    for a, t in re.findall(r'<a[^>]+href="([^"]+)"[^>]*>\s*([^<]{4,120}?)\s*</a>', h):
        if 'rapor' in a or 'istatist' in a: log.append(f'      report link: {t.strip()} -> {a}')
except Exception as e: log.append(f'ERR tbb_ist {e}')
(OUT / 'log.txt').write_text('\n'.join(log) + '\n'); print('\n'.join(log))
