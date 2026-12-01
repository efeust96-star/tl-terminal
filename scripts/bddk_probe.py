"""Probe v3: credit-card app, BDMK sectors, metadata downloads, edge cases. Saves to bddk/probe3/."""
import json, re, pathlib, urllib.request, urllib.parse, http.cookiejar, time
OUT = pathlib.Path('bddk/probe3'); OUT.mkdir(parents=True, exist_ok=True)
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
            b = r.read(); log.append(f'{r.status} {len(b):>9} {time.time()-t:5.1f}s {r.headers.get("Content-Type","")[:40]} {url} {str(data)[:140] if data else ""}')
            if name: (OUT / name).write_bytes(b)
            return b.decode('utf-8', 'replace')
    except Exception as e:
        log.append(f'ERR {type(e).__name__}: {str(e)[:120]} {url} {str(data)[:140] if data else ""}'); return ''
def tok(html):
    m = re.search(r'name="__RequestVerificationToken" type="hidden" value="([^"]+)"', html); return m.group(1) if m else ''
# credit cards
op = session(); K = B + '/BultenKrediKartiBilgileri/'
k = req(op, K, name='k_home.html')
r = req(op, K + 'Home/BankaDegisti', {'banka': '13'}, 'k_banka13.json', True, K); log.append('   ' + r[:300])
try:
    per = json.loads(r); d0 = per[0]['donemKodu']
    r2 = req(op, K + 'Home/DonemDegisti', {'banka': '13', 'donemKodu': d0}, 'k_donem.json', True, K); log.append('   ' + r2[:300])
    cards = json.loads(r2)
    req(op, K + 'Home/SonucGetir', {'__RequestVerificationToken': tok(k), 'Banka': '13', 'Donem': d0, 'Kart': cards[0]['KrediKartiIsmi']}, 'k_sonuc.html', referer=K)
    req(op, K + 'Home/SonucGetir', {'__RequestVerificationToken': tok(k), 'Banka': '13', 'Donem': d0, 'Kart': 'Kredi Kartı Seçiniz'}, 'k_sonuc_all.html', referer=K)
except Exception as e: log.append(f'   kart err {e}')
# BDMK sectors
for sec in ('Faktoring', 'FinansmanSirketleri', 'VYS'):
    op = session(); u = B + '/BultenAylikBdmk/tr/Gosterim/' + sec
    h = req(op, u, name=f'b_{sec}.html')
    for m in re.finditer(r'<form action="([^"]+)"', h): log.append(f'   form {sec}: {m.group(1)}')
    log.append(f'   tables {sec}: ' + str(re.findall(r"RaporOlusturButonunaBasildi\('(\d+)'\)[^>]*>\s*<span[^>]*>([^<]+)", h)))
    log.append(f'   years {sec}: ' + str(re.findall(r'<option value="(\d{4})"', h)[-1:]))
    log.append(f'   meta {sec}: ' + str(re.findall(r'MetaVeriIndir\([^)]*\)', h)[:6]))
    act = re.search(r'<form action="([^"]*BasitRaporGetir[^"]*)"', h)
    if act: req(op, B + act.group(1), {'__RequestVerificationToken': tok(h), 'tabloNo': '1', 'yil': '2015', 'ay': '6', 'paraBirimi': 'TL'}, f'b_{sec}_t1_201506.html', referer=u)
op = session(); u = B + '/BultenAylikBdmk/tr/'
h = req(op, u, name='b_fk.html')
req(op, B + '/BultenAylikBdmk/tr/Gosterim/FinansalKiralamaBasitRaporGetir', {'__RequestVerificationToken': tok(h), 'tabloNo': '7', 'yil': '2008', 'ay': '1', 'paraBirimi': 'TL'}, 'b_fk_t7_200801.html', referer=u)
req(op, B + '/BultenAylikBdmk/tr/Gosterim/MetaVeriIndir?tabloId=1&tarafId=1', None, 'b_meta_1_1.bin')
# monthly edge: earliest month and metadata
op = session(); A = B + '/BultenAylik/tr/'
a = req(op, A)
for ym in ((2002, 1), (2002, 6), (2002, 11)):
    r = req(op, A + 'Home/BasitRaporGetir', {'tabloNo': '1', 'yil': ym[0], 'ay': ym[1], 'paraBirimi': 'TL', 'taraf': '10001'}, f'a_{ym[0]}{ym[1]:02d}.json', True, A); log.append('   ' + r[:160])
log.append('   aylik meta: ' + str(re.findall(r'MetaVeri[^"\']*', a)[:5]))
log.append('   aylik taraf: ' + str(re.findall(r'<option value="(100\d\d)"[^>]*>([^<]+)', a)))
log.append('   aylik years: ' + str(re.findall(r'<option value="(\d{4})"', a)[-2:]))
# FinTürk: cities batch and list of periods
op = session(); F = B + '/BultenFinturk/tr/'
f = req(op, F)
cities = re.findall(r'<option value="([^"]+)"', f[f.find('ddlSehir'):f.find('ddlSehir') + 20000])
log.append(f'   cities {len(cities)}: {cities[:4]}')
d = {'tabloNo': '7', 'donem': '2026-9', 'sehirList[0]': 'HEPSİ'}
for i, p in enumerate(range(10001, 10008)): d[f'tarafList[{i}]'] = str(p)
r = req(op, F + 'Home/VeriGetir', d, 'f_t7_all.json', True, F)
dons = re.findall(r'<option value="(\d{4}-\d+)"', f); log.append(f'   donem {len(dons)} {dons[:2]} {dons[-2:]}')
# daily: does a date work?
op = session(); G = B + '/BultenGunluk/tr/'
g = req(op, G)
r = req(op, G + 'Home/KiyaslamaJsonGetir', {'__RequestVerificationToken': tok(g), 'id': '1.1.0', 'parabirimi': 'TRY', 'form': '', 'sutun': 3, 'tarih': '01.06.2026', 'gun': 400}, 'g_date.json', True, G); log.append('   ' + r[:300])
# weekly: USD view of a page?
op = session(); W = B + '/BultenHaftalik/tr/'
w = req(op, W)
log.append('   weekly para: ' + str(re.findall(r'(?:ParaBirimi|paraBirimi|parabirimi)[^<]{0,120}', w)[:6]))
(OUT / 'log.txt').write_text('\n'.join(log) + '\n')
print('\n'.join(log))
