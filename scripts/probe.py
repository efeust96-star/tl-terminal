"""Reachability probe for TÜİK and HMB data sources (run in Actions; prints status and a short excerpt)."""
import re, json, urllib.request, http.cookiejar, ssl, sys
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0 Safari/537.36'
cj = http.cookiejar.CookieJar()
ctx = ssl.create_default_context()
op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj), urllib.request.HTTPSHandler(context=ctx))
def get(u, h=None, n=600):
    try:
        r = op.open(urllib.request.Request(u, headers=dict({'User-Agent': UA, 'Accept': '*/*'}, **(h or {}))), timeout=40)
        b = r.read(); ct = r.headers.get('Content-Type', '')
        print('##', r.status, ct, len(b), u); txt = b[:n].decode('utf-8', 'replace'); print(re.sub(r'\s+', ' ', txt)[:n]); return b
    except Exception as e:
        print('##', 'ERR', u, repr(e)[:300]); return None
J = {'Accept': 'application/json, text/plain, */*', 'Referer': 'https://veriportali.tuik.gov.tr/tr/statistical-themes', 'Origin': 'https://veriportali.tuik.gov.tr', 'X-Requested-With': 'XMLHttpRequest'}
get('https://veriportali.tuik.gov.tr/tr/statistical-themes')
b = get('https://veriportali.tuik.gov.tr/api/tr/data/statistical-themes', J, 1500)
get('https://nsiws.tuik.gov.tr/rest/dataflow/all/all/latest?detail=allstubs', None, 1500)
get('https://nsiws.tuik.gov.tr/rest/data/TR,DF_TUFE_SDMX_TT01,1.0/ALL/?startPeriod=2026-01&dimensionAtObservation=TIME_PERIOD', None, 800)
get('https://data.tuik.gov.tr/')
for u in ['https://www.hmb.gov.tr/kamu-finansmani-istatistikleri', 'https://ms.hmb.gov.tr/', 'https://muhasebat.hmb.gov.tr/', 'https://muhasebat.hmb.gov.tr/merkezi-yonetim-butce-istatistikleri', 'https://muhasebat.hmb.gov.tr/genel-yonetim-istatistikleri', 'https://www.hmb.gov.tr/borc-stoku', 'https://www.hmb.gov.tr/hazine-nakit-gerceklesmeleri']:
    b = get(u, None, 300)
    if b:
        links = sorted(set(re.findall(rb'href="([^"]+\.(?:xlsx?|csv|pdf))"', b, re.I)))[:25]
        print('   links:', [l.decode()[:140] for l in links])
