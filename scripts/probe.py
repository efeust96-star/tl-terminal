"""Reachability probe for TÜİK and HMB data sources (run in Actions; prints status and a short excerpt)."""
import re, json, urllib.request, http.cookiejar, ssl
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0 Safari/537.36'
cj = http.cookiejar.CookieJar()
op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj))
def get(u, h=None, n=600, quiet=False):
    try:
        r = op.open(urllib.request.Request(u, headers=dict({'User-Agent': UA, 'Accept': '*/*'}, **(h or {}))), timeout=60)
        b = r.read(); ct = r.headers.get('Content-Type', '')
        print('##', r.status, ct, len(b), u[:200])
        if not quiet: print(re.sub(r'\s+', ' ', b[:n].decode('utf-8', 'replace')))
        return b
    except Exception as e:
        print('##', 'ERR', u[:200], repr(e)[:300]); return None
J = {'Accept': 'application/json, text/plain, */*', 'Referer': 'https://veriportali.tuik.gov.tr/tr/statistical-themes', 'Origin': 'https://veriportali.tuik.gov.tr', 'X-Requested-With': 'XMLHttpRequest'}
get('https://veriportali.tuik.gov.tr/tr/statistical-themes', quiet=True)
t = json.loads(get('https://veriportali.tuik.gov.tr/api/tr/data/statistical-themes', J, quiet=True))
nodes = []
def walk(n, path):
    for c in n.get('children', []) or []:
        p = path + [c.get('name', '')]
        if not c.get('children'): nodes.append((c.get('id'), ' / '.join(p), c.get('url'), c.get('icon'), {k: v for k, v in c.items() if k not in ('children',)}))
        walk(c, p)
for top in t['data']: walk(top, [top['name']])
print('leaf nodes', len(nodes))
from collections import Counter
print(Counter(n[3] for n in nodes))
for kw in ['Tüketici Fiyat', 'İşgücü', 'Gayrisafi', 'Sanayi Üretim', 'Dış Ticaret', 'Konut Satış']:
    hits = [n for n in nodes if kw in n[1]][:4]
    for h in hits: print('  ', kw, '|', h[1][-150:], '|', json.dumps(h[4], ensure_ascii=False)[:400])
ist = [n for n in nodes if n[3] not in ('press', 'folder') and 'dataflow' not in str(n[0])][:3]
df = [n for n in nodes if 'dataflow' in str(n[0])][:2]
for n in ist + df:
    u = n[2] or ''
    if u.startswith('/'): u = 'https://veriportali.tuik.gov.tr' + u
    if u: get(u, J, 300)
# databrowser2 (web UI for dataflows)
get('https://databrowser2.tuik.gov.tr/', None, 400)
# HMB single-page app: find its scripts and API base
h = get('https://www.hmb.gov.tr/kamu-finansmani-istatistikleri', None, 0, quiet=True) or b''
for s in re.findall(rb'src="([^"]+\.js)"', h)[:4]:
    s = s.decode(); s = s if s.startswith('http') else 'https://www.hmb.gov.tr' + s
    js = get(s, None, 0, quiet=True) or b''
    print('   api-ish:', sorted(set(m.decode() for m in re.findall(rb'https?://[a-zA-Z0-9.-]*hmb\.gov\.tr[a-zA-Z0-9/_.?=-]*', js)))[:30])
    print('   paths:', sorted(set(m.decode() for m in re.findall(rb'"(/api/[a-zA-Z0-9/_.-]+)', js)))[:40])
get('https://ms.hmb.gov.tr/uploads/2026/03/Web_Kamu_Borc_Yonetimi_Raporu_Mart_2026-b0e043183a99fa07.pdf', {'Referer': 'https://www.hmb.gov.tr/'}, 50)
