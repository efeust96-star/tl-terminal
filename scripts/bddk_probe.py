"""One-off probe: can GitHub's runners reach the BDDK bulletins, and which endpoints do the pages use?
Saves pages, their scripts and sample responses to bddk/probe/ for inspection."""
import json, re, pathlib, urllib.request, urllib.parse, ssl, time
OUT = pathlib.Path('bddk/probe'); OUT.mkdir(parents=True, exist_ok=True)
H = {'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120 Safari/537.36', 'Accept-Language': 'tr-TR,tr;q=0.9'}
log = []
def get(url, data=None, extra=None, name=None):
    h = dict(H); h.update(extra or {})
    body = urllib.parse.urlencode(data).encode() if data is not None else None
    try:
        req = urllib.request.Request(url, data=body, headers=h)
        with urllib.request.urlopen(req, timeout=40) as r:
            b = r.read(); log.append(f'{r.status} {len(b):>9} {url} {data or ""}')
            if name: (OUT / name).write_bytes(b)
            return b.decode('utf-8', 'replace')
    except Exception as e:
        log.append(f'ERR {type(e).__name__}: {e} {url} {data or ""}'); return ''
pages = {'aylik': 'https://www.bddk.org.tr/BultenAylik/tr/', 'haftalik': 'https://www.bddk.org.tr/BultenHaftalik/tr/', 'gunluk': 'https://www.bddk.org.tr/BultenGunluk/tr/',
         'finturk': 'https://www.bddk.org.tr/BultenFinturk/tr/', 'kart': 'https://www.bddk.org.tr/BultenKrediKarti/tr/', 'bdmk': 'https://www.bddk.org.tr/BultenBdmk/tr/', 'veri': 'https://www.bddk.org.tr/Veri/Index/69', 'tbs': 'https://www.bddk.org.tr/Veri/Index/72'}
seen = set()
for k, u in pages.items():
    html = get(u, name=f'{k}.html')
    for s in re.findall(r'<script[^>]+src="([^"]+)"', html):
        full = urllib.parse.urljoin(u, s)
        if 'bddk.org.tr' in full and full not in seen and not re.search(r'jquery|bootstrap|popper|moment|select2|datatables', full, re.I):
            seen.add(full); get(full, name=f'{k}__' + re.sub(r'[^A-Za-z0-9._-]', '_', s.split('?')[0])[-80:])
    for a in sorted(set(re.findall(r'href="([^"]*(?:Bulten|Veri|xls|csv)[^"]*)"', html)))[:200]:
        log.append(f'   link {k}: {a}')
    time.sleep(1)
# sample monthly request (as used by the bddkdata package)
hdr = {'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8', 'Accept': 'application/json, text/javascript, */*; q=0.01', 'X-Requested-With': 'XMLHttpRequest', 'Referer': 'https://www.bddk.org.tr/BultenAylik/tr/', 'Origin': 'https://www.bddk.org.tr'}
get('https://www.bddk.org.tr/BultenAylik/tr/Home/BasitRaporGetir', {'tabloNo': '1', 'yil': 2026, 'ay': 9, 'paraBirimi': 'TL', 'taraf': '10001'}, hdr, 'aylik_t1_202609.json')
get('https://www.bddk.org.tr/BultenAylik/tr/Home/BasitRaporGetir', {'tabloNo': '15', 'yil': 2026, 'ay': 9, 'paraBirimi': 'TL', 'taraf': '10001'}, hdr, 'aylik_t15_202609.json')
(OUT / 'log.txt').write_text('\n'.join(log) + '\n')
print('\n'.join(log))
