"""Probe v2: sessions + anti-forgery tokens; history depth of the weekly/daily series endpoints; FinTürk; multi-party monthly;
credit-card / BDMK / advanced monthly pages. Saves to bddk/probe2/."""
import json, re, pathlib, urllib.request, urllib.parse, http.cookiejar, time
OUT = pathlib.Path('bddk/probe2'); OUT.mkdir(parents=True, exist_ok=True)
B = 'https://www.bddk.org.tr'
UA = {'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120 Safari/537.36', 'Accept-Language': 'tr-TR,tr;q=0.9'}
log = []
def session():
    return urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
def req(op, url, data=None, name=None, ajax=False, referer=None):
    h = dict(UA)
    if ajax: h.update({'X-Requested-With': 'XMLHttpRequest', 'Accept': 'application/json, text/javascript, */*; q=0.01'})
    if data is not None: h['Content-Type'] = 'application/x-www-form-urlencoded; charset=UTF-8'; h['Origin'] = B
    if referer: h['Referer'] = referer
    body = urllib.parse.urlencode(data, doseq=True).encode() if data is not None else None
    t = time.time()
    try:
        with op.open(urllib.request.Request(url, data=body, headers=h), timeout=60) as r:
            b = r.read(); log.append(f'{r.status} {len(b):>9} {time.time()-t:5.1f}s {url} {str(data)[:160] if data else ""}')
            if name: (OUT / name).write_bytes(b)
            return b.decode('utf-8', 'replace')
    except Exception as e:
        log.append(f'ERR {type(e).__name__}: {str(e)[:120]} {url} {str(data)[:160] if data else ""}'); return ''
def tok(html):
    m = re.search(r'name="__RequestVerificationToken" type="hidden" value="([^"]+)"', html); return m.group(1) if m else ''
def summ(name, txt):
    try:
        j = json.loads(txt); x = j.get('XEkseni') or []; y = j.get('YEkseni') or []
        log.append(f'   -> {name}: {j.get("Baslik")!r} n={len(x)} first={x[:2]} last={x[-2:]} y={y[:2]}..{y[-2:]}')
    except Exception as e: log.append(f'   -> {name}: not json ({txt[:120]!r})')

# ---------- weekly ----------
op = session(); W = B + '/BultenHaftalik/tr/'
h = req(op, W, name='w_home.html')
for gun in (90, 400, 5000, 100000):
    summ(f'w gun={gun}', req(op, B + '/BultenHaftalik/tr/Home/KiyaslamaJsonGetir', {'dil': 'tr', 'tarih': '20.11.2026', 'id': '1.0.1', 'parabirimi': 'TRY', 'sutun': 1, 'tarafKodu': '10001', 'gun': gun}, f'w_kj_{gun}.json', True, W))
summ('w USD', req(op, B + '/BultenHaftalik/tr/Home/KiyaslamaJsonGetir', {'dil': 'tr', 'tarih': '20.11.2026', 'id': '1.0.1', 'parabirimi': 'USD', 'sutun': 3, 'tarafKodu': '10006', 'gun': 5000}, 'w_kj_usd.json', True, W))
summ('w old date', req(op, B + '/BultenHaftalik/tr/Home/KiyaslamaJsonGetir', {'dil': 'tr', 'tarih': '01.01.2016', 'id': '1.0.1', 'parabirimi': 'TRY', 'sutun': 3, 'tarafKodu': '10001', 'gun': 5000}, 'w_kj_old.json', True, W))
for tid in range(289, 298):
    h = req(op, B + '/BultenHaftalik/', {'__RequestVerificationToken': tok(h), 'tabloId': tid}, f'w_t{tid}.html', referer=W) or h
    time.sleep(.5)
h2 = req(op, B + '/BultenHaftalik/tr/Home/TarafSec', {'__RequestVerificationToken': tok(h), 'tarafKodu': '10004'}, 'w_taraf10004.html', referer=W)
# oldest period
opts = re.findall(r'<option value="(\d+)" class="Yil-(\d{4}) YilDonem"[^>]*>\s*([^<]+?)\s*</option>', h)
log.append(f'   weekly periods: {len(opts)} first={opts[:2]} last={opts[-2:]}')
if opts:
    h3 = req(op, B + '/BultenHaftalik/tr/Home/DonemDegistir', {'__RequestVerificationToken': tok(h2 or h), 'yil': opts[-1][1], 'donemId': opts[-1][0]}, 'w_oldest.html', referer=W)
# ---------- daily ----------
op = session(); G = B + '/BultenGunluk/tr/'
g = req(op, G, name='g_home.html')
for s in (1, 3):
    summ(f'g sutun={s}', req(op, B + '/BultenGunluk/tr/Home/KiyaslamaJsonGetir', {'__RequestVerificationToken': tok(g), 'id': '1.1.0', 'parabirimi': 'TRY', 'form': '', 'sutun': s}, f'g_kj_{s}.json', True, G))
summ('g dep', req(op, B + '/BultenGunluk/tr/Home/KiyaslamaJsonGetir', {'__RequestVerificationToken': tok(g), 'id': '2.1.0', 'parabirimi': 'USD', 'form': '', 'sutun': 3}, 'g_kj_dep.json', True, G))
for u in ('Home/Index?tarih=20.11.2026', 'Home/TarihDegistir', '?tarih=20.11.2026'):
    req(op, G + u, name='g_try_' + re.sub(r'\W', '_', u) + '.html')
# ---------- FinTürk ----------
op = session(); F = B + '/BultenFinturk/tr/'
f = req(op, F, name='f_home.html')
d = {'tabloNo': '1', 'donem': '2026-9', 'tarafList[0]': '10001', 'tarafList[1]': '10006', 'sehirList[0]': 'HEPSİ'}
req(op, B + '/BultenFinturk/tr/Home/VeriGetir', d, 'f_t1_hepsi.json', True, F)
d = {'tabloNo': '2', 'donem': '2026-9', 'tarafList[0]': '10001'}
for i, c in enumerate(re.findall(r'<option value="([^"]+)"', f[f.find('ddlSehir'):])[1:82]): d[f'sehirList[{i}]'] = c
req(op, B + '/BultenFinturk/tr/Home/VeriGetir', d, 'f_t2_iller.json', True, F)
for t in range(1, 8):
    req(op, B + '/BultenFinturk/tr/Home/VeriGetir', {'tabloNo': str(t), 'donem': '2007-12', 'tarafList[0]': '10001', 'sehirList[0]': 'HEPSİ'}, f'f_t{t}_2007.json', True, F); time.sleep(.3)
# ---------- monthly ----------
op = session(); A = B + '/BultenAylik/tr/'
req(op, A, name='a_home.html')
M = B + '/BultenAylik/tr/Home/BasitRaporGetir'
req(op, M, {'tabloNo': '3', 'yil': 2026, 'ay': 9, 'paraBirimi': 'TL', 'taraf': ['10001', '10002', '10003', '10008']}, 'a_t3_multi.json', True, A)
req(op, M, {'tabloNo': '1', 'yil': 2002, 'ay': 12, 'paraBirimi': 'TL', 'taraf': '10001'}, 'a_t1_200212.json', True, A)
req(op, M, {'tabloNo': '1', 'yil': 2026, 'ay': 9, 'paraBirimi': 'USD', 'taraf': [str(x) for x in range(10001, 10017)]}, 'a_t1_allgroups_usd.json', True, A)
for t in range(1, 18):
    req(op, M, {'tabloNo': str(t), 'yil': 2026, 'ay': 9, 'paraBirimi': 'TL', 'taraf': '10001'}, f'a_t{t}.json', True, A); time.sleep(.3)
req(op, M, {'tabloNo': '1', 'yil': 2026, 'ay': 10, 'paraBirimi': 'TL', 'taraf': '10001'}, 'a_t1_202610.json', True, A)
# ---------- other bulletins ----------
for k, u in {'kart': B + '/BultenKrediKartiBilgileri', 'kart_tr': B + '/BultenKrediKartiBilgileri/tr/', 'bdmk': B + '/BultenAylikBdmk', 'bdmk_tr': B + '/BultenAylikBdmk/tr/', 'gelismis': A + 'Home/Gelismis'}.items():
    op = session(); html = req(op, u, name=f'o_{k}.html')
    for s in re.findall(r'<script[^>]+src="([^"]+)"', html):
        full = urllib.parse.urljoin(u, s)
        if 'bddk' in full and not re.search(r'jquery|bootstrap|popper|moment|select2|kendo|Chart|tableExport|locale', full, re.I):
            req(op, full, name=f'o_{k}__' + re.sub(r'[^A-Za-z0-9._-]', '_', s.split('?')[0])[-70:])
    for a in sorted(set(re.findall(r'(?:url|href|action)\s*[:=]\s*["\']([^"\']+)["\']', html)))[:120]: log.append(f'   ref {k}: {a}')
(OUT / 'log.txt').write_text('\n'.join(log) + '\n')
print('\n'.join(log))
