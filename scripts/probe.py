"""Reachability probe for HMB data sources (run in Actions)."""
import re, json, urllib.request
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0 Safari/537.36'
def get(u, h=None, n=600, quiet=False):
    try:
        r = urllib.request.urlopen(urllib.request.Request(u, headers=dict({'User-Agent': UA, 'Accept': '*/*', 'Referer': 'https://www.hmb.gov.tr/'}, **(h or {}))), timeout=60)
        b = r.read(); print('##', r.status, r.headers.get('Content-Type', ''), len(b), u[:200])
        if not quiet: print(re.sub(r'\s+', ' ', b[:n].decode('utf-8', 'replace')))
        return b
    except Exception as e:
        print('##', 'ERR', u[:200], repr(e)[:300]); return None
js = get('https://www.hmb.gov.tr/static/js/main.6b9fc9b4.chunk.js', quiet=True) or b''
for m in sorted(set(re.findall(rb'v00\.hmb\.gov\.tr[^"\'` ]{0,120}', js)))[:20]: print('  ', m.decode())
for m in sorted(set(re.findall(rb'["\'`](/?wp-json[^"\'`]{0,120})', js)))[:20]: print('  wp', m.decode())
for m in sorted(set(re.findall(rb'["\'`]([a-z/_-]*(?:api|graphql|rest)[a-zA-Z0-9/_?=&.-]{0,80})["\'`]', js)))[:30]: print('  api', m.decode())
for u in ['https://v00.hmb.gov.tr/', 'https://v00.hmb.gov.tr/wp-json/', 'https://v00.hmb.gov.tr/wp-json/wp/v2/pages?slug=kamu-finansmani-istatistikleri', 'https://v00.hmb.gov.tr/wp-json/wp/v2/pages?search=borç%20stoku&per_page=5', 'https://muhasebat.hmb.gov.tr/static/js/main.js']:
    b = get(u, None, 1500)
