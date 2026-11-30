#!/usr/bin/env python3
"""Token-friendly data refresh for the TCMB page.

    python3 scripts/update.py plan    # prints the few EVDS calls to make (recent window only)
    python3 scripts/update.py merge   # merges data/delta/<id>.txt into data/<id>.txt, writes asof.txt

The scheduled task fetches only the last few weeks of each series, saves each EVDS answer
verbatim to data/delta/<id>.txt, then runs `merge`. Rows are matched on the date column;
a non-empty new value replaces the stored one, an empty new value never erases a stored one.
"""
import datetime as dt
import pathlib
import sys
import zoneinfo

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA = ROOT / 'data'
DELTA = DATA / 'delta'
TZ = zoneinfo.ZoneInfo('Europe/Istanbul')

# id -> (series codes joined with '-', frequency, look-back days)
FEEDS = {
    'cb_ab': ('TP.AB.A02-TP.AB.A05-TP.AB.A06-TP.AB.A061-TP.AB.A07-TP.AB.A08-TP.AB.A10-TP.AB.A11-TP.AB.A14-TP.AB.A17-TP.AB.A19-TP.AB.A20-TP.AB.A21-TP.AB.A22-TP.AB.A24-TP.AB.A25-TP.DK.USD.A.YTL', '3', 35),
    'cb_res': ('TP.AB.TOPLAM-TP.AB.C1-TP.AB.C2-TP.SWAPTEKTAR.TOTALSTOKALIMYONLU-TP.SWAPTEKTAR.TOTALSTOKSATIMYONLU', '3', 35),
    'cb_liqd': ('TP.APIFON3', '', 14),
    'cb_irfcl': ('TP.REZVARPD.K3-TP.REZVARPD.K4-TP.REZVARPD.K8-TP.REZVARPD.K9-TP.REZVARPD.K10-TP.DOVVARNC.K14', '', 120),
    # growth, employment, public finance (released monthly/quarterly; a short window catches revisions)
    'mc_gdp': ('TP.GSYIH20.CY.B1GQ-TP.GSYIH20.CY.P311-TP.GSYIH20.CY.P312-TP.GSYIH20.CY.P32-TP.GSYIH20.CY.P51G-TP.GSYIH20.CY.P6-TP.GSYIH20.CY.P7-TP.GSYIH30.HY.B1GQ-TP.GSYIH20.BY.B1GQ', '', 400),
    'mc_sec': ('TP.GSYIH40.IFC.B1GQ-TP.GSYIH40.IFC.A-TP.GSYIH40.IFC.BTE-TP.GSYIH40.IFC.C-TP.GSYIH40.IFC.F-TP.GSYIH40.IFC.GTI-TP.GSYIH40.IFC.J-TP.GSYIH40.IFC.K-TP.GSYIH40.IFC.L-TP.GSYIH40.IFC.MN-TP.GSYIH40.IFC.OTQ-TP.GSYIH40.IFC.RTU-TP.GSYIH40.IFC.D21X31', '', 400),
    'mc_lab': ('TP.MEA.TOPLAM.TIG03-TP.MEA.TOPLAM.TIG06-TP.MEA.TOPLAM.TIG07-TP.MEA.TOPLAM.TIG08-TP.MEA.KADIN.TIG06-TP.MEA.TOPLAM.08-TP.CLI2.A02-TP.CLI2.A03', '', 120),
    'mc_fis': ('TP.KB.GEN01-TP.KB.GEN02-TP.KB.GEN12-TP.KB.GEN13-TP.KB.GEN17-TP.KB.GEN34-TP.KB.GEN35-TP.KB.A09', '', 120),
    # balance of payments and external sector (BoP is revised for several months, so a longer window)
    'bp_ca': ('TP.ODANA6.Q01-TP.ODANA6.Q02-TP.ODANA6.Q03-TP.ODANA6.Q05-TP.ODANA6.Q06-TP.ODANA6.Q08-TP.ODANA6.Q09-TP.ODANA6.Q11-TP.ODANA6.Q12-TP.HARICCARIACIK.K4-TP.HARICCARIACIK.K7-TP.HARICCARIACIK.K10', '', 200),
    'bp_fin': ('TP.ODANA6.Q13-TP.ODANA6.Q14-TP.ODANA6.Q15-TP.ODANA6.Q16-TP.ODANA6.Q17-TP.ODANA6.Q18-TP.ODANA6.Q19-TP.ODANA6.Q20-TP.ODANA6.Q25-TP.ODANA6.Q26-TP.ODANA6.Q28-TP.ODANA6.Q29-TP.ODANA6.Q31-TP.ODANA6.Q33', '', 200),
    'bp_trd': ('TP.IHRACATBEC.9999-TP.IHRACATBEC.1-TP.IHRACATBEC.2-TP.IHRACATBEC.3-TP.ITHALATBEC.9999-TP.ITHALATBEC.1-TP.ITHALATBEC.2-TP.ITHALATBEC.3', '', 120),
    'bp_px': ('TP.DT.IH.FIY.D01.2010-TP.DT.IT.FIY.D01.2010-TP.DT.IH.MIK.D01.2010-TP.DT.IT.MIK.D01.2010-TP.TURIZMGELGIT.GK178635-TP.TURIZMGELGIT.GK178887-TP.ODEMGZS.GTOPLAM', '', 120),
    'bp_ext': ('TP.BRUTDBORCLU.G1-TP.BRUTDBORCLU.G2-TP.BRUTDBORCLU.G13-TP.BRUTDBORCLU.G14-TP.BRUTDBORCLU.G19-TP.BRUTDBORCLU.G37-TP.NETDISBORC.G1', '', 400),
    'bp_iip': ('TP.UYPUCAY.K1-TP.UYPUCAY.K2-TP.UYPUCAY.K3-TP.UYPUCAY.K6-TP.UYPUCAY.K15-TP.UYPUCAY.K32-TP.UYPUCAY.K88-TP.UYPUCAY.K40-TP.UYPUCAY.K41-TP.UYPUCAY.K44-TP.UYPUCAY.K58-TP.UYPUCAY.K89', '', 400),
    'bp_st': ('TP.KALANVADE.K20-TP.KALANVADE.K1-TP.KALANVADE.K4-TP.KALANVADE.K5-TP.KALANVADE.K12-TP.ODEROLL.K3-TP.ODEROLL.K4-TP.AB.TOPLAM', '5', 120),
}


def plan():
    today = dt.datetime.now(TZ).date()
    last_fri = today - dt.timedelta(days=(today.weekday() - 4) % 7)
    print('Call mcp__EVDS__get_series_data once per line (full_data=true), save each answer verbatim to data/delta/<id>.txt:')
    for i, (codes, freq, back) in FEEDS.items():
        end = last_fri if freq == '3' else today
        start = end - dt.timedelta(days=back)
        args = f'series_code={codes} start_date={start} end_date={end} full_data=true'
        if freq:
            args += f' frequency={freq}'
        print(f'{i}: {args}')


def parse(text):
    """-> (prefix lines, header cells, {key: cells}, key order)"""
    lines = text.splitlines()
    tab = [i for i, l in enumerate(lines) if l.strip().startswith('|')]
    if len(tab) < 2:
        raise ValueError('no table')
    head = [c.strip() for c in lines[tab[0]].strip().strip('|').split('|')]
    rows, order = {}, []
    for i in tab[2:]:
        cells = [c.strip() for c in lines[i].strip().strip('|').split('|')]
        if len(cells) != len(head):
            continue
        rows[cells[0]] = cells
        order.append(cells[0])
    return lines[:tab[0]], head, rows, order


def key_sort(k):
    p = k.split('-')
    if len(p) == 3:      # DD-MM-YYYY
        return (int(p[2]), int(p[1]), int(p[0]))
    if len(p) == 2 and p[1].startswith('Q'):   # YYYY-Qn (quarterly)
        return (int(p[0]), int(p[1][1:]) * 3 - 2, 0)
    if len(p) == 2:      # YYYY-M (monthly)
        return (int(p[0]), int(p[1]), 0)
    return (0, 0, 0)


def merge():
    if not DELTA.exists():
        sys.exit('no data/delta directory: nothing to merge')
    changed = 0
    for f in sorted(DELTA.glob('*.txt')):
        i = f.stem
        target = DATA / f'{i}.txt'
        if i not in FEEDS or not target.exists():
            sys.exit(f'{f.name}: unknown feed or missing data/{i}.txt')
        pre, head, rows, _ = parse(target.read_text(encoding='utf-8'))
        _, dhead, drows, dorder = parse(f.read_text(encoding='utf-8'))
        if dhead != head:
            sys.exit(f'{f.name}: columns {dhead} do not match stored {head}; not merging')
        n_new = n_upd = 0
        for k in dorder:
            new = drows[k]
            if all(c == '' for c in new[2 if head[1] == 'YEARWEEK' else 1:]):
                continue
            if k not in rows:
                rows[k] = new
                n_new += 1
                continue
            old = rows[k]
            merged = [n if n != '' else o for n, o in zip(new, old)]
            if merged != old:
                rows[k] = merged
                n_upd += 1
        keys = sorted(rows, key=key_sort)
        today = dt.datetime.now(TZ).strftime('%d-%m-%Y')
        out = [f'Bugünün tarihi: {today}', '', '| ' + ' | '.join(head) + ' |', '| ' + ' | '.join(['---'] * len(head)) + ' |']
        out += ['| ' + ' | '.join(rows[k]) + ' |' for k in keys]
        out += ['', f'({len(keys)} satır.)', '']
        target.write_text('\n'.join(out), encoding='utf-8')
        print(f'{i}: {n_new} new rows, {n_upd} updated rows, {len(keys)} total')
        changed += n_new + n_upd
        f.unlink()
    asof = dt.datetime.now(TZ).strftime('%d.%m.%Y %H:%M')
    (DATA / 'asof.txt').write_text(asof + '\n', encoding='utf-8')
    print('changed rows:', changed, '· asof', asof)


if __name__ == '__main__':
    {'plan': plan, 'merge': merge}.get(sys.argv[1] if len(sys.argv) > 1 else '', lambda: sys.exit(__doc__))()
