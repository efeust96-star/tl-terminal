"""Probe: can GitHub's runners reach the Banks Association of Türkiye (TBB) data? Saves pages and scripts to tbb/probe/."""
import re, pathlib, urllib.request, urllib.parse, http.cookiejar, time
OUT = pathlib.Path('tbb/probe'); OUT.mkdir(parents=True, exist_ok=True)
UA = {'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120 Safari/537.36', 'Accept-Language': 'tr-TR,tr;q=0.9'}
log = []
op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
def get(url, name=None, data=None, hdr=None):
    h = dict(UA); h.update(hdr or {})
    if data is not None and not isinstance(data, bytes): data = urllib.parse.urlencode(data).encode(); h.setdefault('Content-Type', 'application/x-www-form-urlencoded')
    t = time.time()
    try:
        with op.open(urllib.request.Request(url, data=data, headers=h), timeout=60) as r:
            b = r.read(); log.append(f'{r.status} {len(b):>9} {time.time()-t:5.1f}s {r.headers.get("Content-Type","")[:40]} {r.geturl()}')
            if name: (OUT / name).write_bytes(b)
            return b.decode('utf-8', 'replace')
    except Exception as e:
        log.append(f'ERR {type(e).__name__}: {str(e)[:150]} {url}'); return ''
def safe(u): return re.sub(r'[^A-Za-z0-9._-]', '_', u)[-90:]
def crawl(url, name, depth_scripts=True, max_links=200):
    h = get(url, name)
    if depth_scripts:
        for s in re.findall(r'<script[^>]+src="([^"]+)"', h):
            full = urllib.parse.urljoin(url, s)
            if not re.search(r'jquery|bootstrap|popper|gtag|googletag|analytics|recaptcha|cookie', full, re.I):
                get(full, name + '__' + safe(s.split('?')[0]))
    links = sorted(set(urllib.parse.urljoin(url, a) for a in re.findall(r'href="([^"#]+)"', h)))
    log.append(f'   links {name}: {len(links)}')
    for a in links[:max_links]: log.append(f'      {a}')
    return h
# 1. data query system (bank-level financial statements)
for u, n in [('https://verisistemi.tbb.org.tr/', 'vs_home.html'), ('https://verisistemi.tbb.org.tr/index.php?/tbb/report_mali', 'vs_mali.html'), ('https://verisistemi.tbb.org.tr/index.php?/tbb/report_rasyo', 'vs_rasyo.html')]:
    crawl(u, n)
# 2. tbb.org.tr statistics pages
for u, n in [('https://www.tbb.org.tr/', 'tbb_home.html'), ('https://www.tbb.org.tr/tr/bankacilik/banka-ve-sektor-bilgileri/istatistiki-raporlar/59', 'tbb_ist.html'), ('https://www.tbb.org.tr/tr/banka-ve-sektor-bilgileri/istatistiki-raporlar', 'tbb_ist2.html'), ('https://www.tbb.org.tr/istatistiki-raporlar', 'tbb_ist3.html')]:
    crawl(u, n, max_links=400)
# 3. Risk Merkezi
for u, n in [('https://www.riskmerkezi.org/', 'rm_home.html'), ('https://www.riskmerkezi.org/tr/istatistikler', 'rm_ist.html')]:
    crawl(u, n, max_links=300)
(OUT / 'log.txt').write_text('\n'.join(log) + '\n'); print('\n'.join(log))
