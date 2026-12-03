"""TÜİK SDMX web service (nsiws.tuik.gov.tr), fetched on GitHub's runners and stored under tuik/.

Auth: the API key in TUIK_API_KEY is exchanged for a short-lived bearer token at TÜİK's sign-in service
(OpenID password grant, client nsi-ws-consumer), as the tuiksdmx R package does. Neither is ever printed.
Step 1 (this version): the dataflow catalogue, plus a small test pull of the CPI dataflow.
"""
import json, os, re, sys, time, urllib.parse, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'tuik'
TOKEN_URL = 'https://giris.tuik.gov.tr/realms/web/protocol/openid-connect/token'
BASE = 'https://nsiws.tuik.gov.tr/rest/'
UA = 'Mozilla/5.0 (compatible; tl-terminal; +https://github.com/efeust96-star/tl-terminal)'
_tok = {'t': None, 'exp': 0}


def token():
    if _tok['t'] and time.time() < _tok['exp']:
        return _tok['t']
    key = os.environ.get('TUIK_API_KEY', '').strip()
    if not key:
        sys.exit('TUIK_API_KEY is not set')
    body = urllib.parse.urlencode({'grant_type': 'password', 'client_id': 'nsi-ws-consumer', 'api_key': key}).encode()
    try:
        r = urllib.request.urlopen(urllib.request.Request(TOKEN_URL, data=body, headers={'User-Agent': UA, 'Content-Type': 'application/x-www-form-urlencoded'}), timeout=40)
        j = json.loads(r.read())
    except urllib.error.HTTPError as e:   # never echo the response body: it may carry credentials
        sys.exit(f'token request refused: HTTP {e.code}')
    t = j.get('access_token')
    if not t:
        sys.exit('no access_token in the token response')
    _tok['t'] = t; _tok['exp'] = time.time() + max(30, float(j.get('expires_in') or 300) * 0.8)
    print('token ok, valid for', j.get('expires_in'), 's')
    return t


def get(path, accept=None, tries=3):
    for i in range(tries):
        h = {'User-Agent': UA, 'Authorization': 'Bearer ' + token()}
        if accept: h['Accept'] = accept
        try:
            r = urllib.request.urlopen(urllib.request.Request(BASE + path, headers=h), timeout=120)
            return r.read()
        except urllib.error.HTTPError as e:
            print('  HTTP', e.code, path[:120])
            if e.code == 401: _tok['t'] = None
            if e.code in (400, 404): return None
        except Exception as e:
            print('  error', repr(e)[:200], path[:120])
        time.sleep(3 * (i + 1))
    return None


def catalogue():
    x = get('dataflow/all/all/latest?detail=allstubs')
    if not x:
        sys.exit('dataflow catalogue not available')
    s = x.decode('utf-8', 'replace')
    flows = []
    for m in re.finditer(r'<(?:\w+:)?Dataflow\b([^>]*?)(?:/>|>(.*?)</(?:\w+:)?Dataflow>)', s, re.S):
        a, inner = m.group(1), m.group(2) or ''
        g = lambda k: (re.search(k + r'="([^"]*)"', a) or [None, ''])[1]
        nm = {l[:2]: re.sub(r'\s+', ' ', t).strip() for l, t in re.findall(r'<(?:\w+:)?Name xml:lang="([\w-]+)">(.*?)</(?:\w+:)?Name>', inner, re.S)}
        flows.append({'id': g('id'), 'agency': g('agencyID'), 'version': g('version'), 'tr': nm.get('tr', ''), 'en': nm.get('en', '')})
    print('dataflows:', len(flows))
    if not flows:
        print('  response starts:', re.sub(r'\s+', ' ', s[:800]))
    (OUT / 'meta').mkdir(parents=True, exist_ok=True)
    (OUT / 'meta' / 'dataflows.json').write_text(json.dumps(flows, ensure_ascii=False, indent=0), encoding='utf-8')
    for f in flows[:15]:
        print('  ', f['agency'], f['id'], f['version'], '|', f['tr'][:90])
    return flows


def test(flows):
    cand = [f for f in flows if 'TUFE' in f['id']][:3]
    for f in cand:
        ref = f"{f['agency']},{f['id']},{f['version']}"
        x = get(f'data/{ref}/all?startPeriod=2026-01&dimensionAtObservation=AllDimensions', accept='application/vnd.sdmx.data+csv;version=2.0')
        if x:
            lines = x.decode('utf-8', 'replace').splitlines()
            print('test', ref, len(lines), 'rows'); [print('   ', l[:200]) for l in lines[:4]]
            break


if __name__ == '__main__':
    OUT.mkdir(exist_ok=True)
    fl = catalogue()
    test(fl)
    (OUT / 'state.json').write_text(json.dumps({'checked': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), 'dataflows': len(fl)}), encoding='utf-8')
