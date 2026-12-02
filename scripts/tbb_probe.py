"""Probe v2: TBB data query system (its server omits the intermediate certificate, so we fetch it from the AIA URL),
TBB statistical reports section, Risk Merkezi monthly bulletins. Saves to tbb/probe2/."""
import re, ssl, subprocess, pathlib, urllib.request, urllib.parse, http.cookiejar, time
OUT = pathlib.Path('tbb/probe2'); OUT.mkdir(parents=True, exist_ok=True)
UA = {'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120 Safari/537.36', 'Accept-Language': 'tr-TR,tr;q=0.9'}
log = []
def chain_ctx(host):
    """Default trust store plus the intermediate certificate named in the server certificate's AIA extension."""
    ctx = ssl.create_default_context()
    try:
        leaf = subprocess.run(f'echo | openssl s_client -connect {host}:443 -servername {host} -showcerts 2>/dev/null', shell=True, capture_output=True, text=True, timeout=30).stdout
        pems = re.findall(r'-----BEGIN CERTIFICATE-----.*?-----END CERTIFICATE-----', leaf, re.S)
        log.append(f'   {host}: server sent {len(pems)} certificate(s)')
        txt = subprocess.run(['openssl', 'x509', '-noout', '-text'], input=pems[0], capture_output=True, text=True).stdout
        for uri in re.findall(r'CA Issuers - URI:(\S+)', txt):
            der = urllib.request.urlopen(uri, timeout=30).read()
            pem = subprocess.run(['openssl', 'x509', '-inform', 'DER' if not der.startswith(b'-----') else 'PEM', '-outform', 'PEM'], input=der, capture_output=True).stdout.decode()
            ctx.load_verify_locations(cadata=pem); log.append(f'   {host}: added intermediate from {uri}')
    except Exception as e: log.append(f'   chain fix failed for {host}: {e}')
    return ctx
CTX = {'verisistemi.tbb.org.tr': chain_ctx('verisistemi.tbb.org.tr')}
jar = http.cookiejar.CookieJar()
def opener(host):
    hs = [urllib.request.HTTPCookieProcessor(jar)]
    if host in CTX: hs.append(urllib.request.HTTPSHandler(context=CTX[host]))
    return urllib.request.build_opener(*hs)
def get(url, name=None, data=None, hdr=None, keep=True):
    h = dict(UA); h.update(hdr or {})
    if data is not None and not isinstance(data, bytes): data = urllib.parse.urlencode(data, doseq=True).encode(); h.setdefault('Content-Type', 'application/x-www-form-urlencoded; charset=UTF-8')
    t = time.time()
    try:
        with opener(urllib.parse.urlparse(url).hostname).open(urllib.request.Request(url, data=data, headers=h), timeout=90) as r:
            b = r.read(); log.append(f'{r.status} {len(b):>9} {time.time()-t:5.1f}s {r.headers.get("Content-Type","")[:45]} {r.geturl()} {str(data)[:120] if data else ""}')
            if name and keep: (OUT / name).write_bytes(b)
            return b.decode('utf-8', 'replace')
    except Exception as e:
        log.append(f'ERR {type(e).__name__}: {str(e)[:150]} {url}'); return ''
def safe(u): return re.sub(r'[^A-Za-z0-9._-]', '_', u)[-90:]
def links(h, base): return sorted(set(urllib.parse.urljoin(base, a.replace('&amp;', '&')) for a in re.findall(r'href="([^"#]+)"', h)))
def scripts(h, base, name):
    for s in re.findall(r'<script[^>]+src="([^"]+)"', h):
        full = urllib.parse.urljoin(base, s)
        if not re.search(r'jquery|bootstrap|popper|gtag|googletag|analytics|recaptcha|cookie|webfont|/core/|drupal', full, re.I):
            get(full, name + '__' + safe(s.split('?')[0]))
# 1. data query system
V = 'https://verisistemi.tbb.org.tr/'
for path, n in [('', 'vs_home.html'), ('index.php?/tbb/report_mali', 'vs_mali.html'), ('index.php?/tbb/report_rasyo', 'vs_rasyo.html'), ('index.php?/tbb/report_rm', 'vs_rm.html'), ('index.php?/tbb/report', 'vs_report.html')]:
    h = get(V + path, n); scripts(h, V + path, n)
    for a in links(h, V)[:150]: log.append(f'      {n}: {a}')
    for m in re.findall(r'(?:url|ajax|post|get)\s*[:(]\s*["\']([^"\']+)["\']', h, re.I)[:60]: log.append(f'      {n} ajax: {m}')
# 2. TBB statistical reports: crawl two levels below the section
S = 'https://www.tbb.org.tr/banka-ve-sektor-bilgileri/istatistiki-raporlar'
seen = set(); files = set()
todo = [S, 'https://www.tbb.org.tr/banka-ve-sektor-bilgileri', 'https://www.tbb.org.tr/banka-ve-sektor-bilgileri/banka-bilgileri/bankalarimiz', 'https://www.tbb.org.tr/banka-ve-sektor-bilgileri/banka-bilgileri/bankalar/banka-ve-sube-sayilari']
for depth in range(3):
    nxt = []
    for u in todo:
        if u in seen or len(seen) > 90: continue
        seen.add(u); h = get(u, 'tbb_' + safe(u.replace('https://www.tbb.org.tr/', '')) + '.html')
        for a in links(h, u):
            if re.search(r'\.(xlsx?|csv|pdf|zip)(\?|$)', a, re.I) or '/pdf/' in a or '/excel/' in a or 'download' in a.lower(): files.add(a)
            elif a.startswith('https://www.tbb.org.tr/banka-ve-sektor-bilgileri') and a not in seen: nxt.append(a)
    todo = nxt
log.append(f'   TBB pages crawled: {len(seen)}')
for u in sorted(seen): log.append(f'      page: {u}')
log.append(f'   TBB files linked: {len(files)}')
for f in sorted(files): log.append(f'      file: {f}')
for f in [x for x in sorted(files) if re.search(r'xlsx?', x, re.I)][:3]: get(f, 'file_' + safe(f))
# 3. Risk Merkezi monthly bulletins
R = 'https://www.riskmerkezi.org/istatistiki-raporlar'
h = get(R, 'rm_ist.html'); rl = links(h, R)
for a in rl: log.append(f'      rm: {a}')
for a in [x for x in rl if 'istatistiki-raporlar/' in x][:3]:
    hh = get(a, 'rm_' + safe(a) + '.html')
    for b in links(hh, a):
        if re.search(r'\.(xlsx?|pdf|csv|zip)', b, re.I) or 'sites/default/files' in b: log.append(f'      rm file: {b}')
for x in [y for y in rl if '?page=' in y][:2]: get(x, 'rm_' + safe(x) + '.html')
(OUT / 'log.txt').write_text('\n'.join(log) + '\n'); print('\n'.join(log))
