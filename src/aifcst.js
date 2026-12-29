// A · ANALYSIS › AI: BIST 100 probabilistic price forecasts powered by Google TimesFM 3.0,
// Amazon Chronos-2, Amazon Chronos-3-Base and LightGBM Quantile v2 (1H/1D only; excluded on 1M).
// Charts follow Ağababa Terminal's native D3 engine (.tt-chart, .tt-legend, .tt-tip, .axis, .grid):
// crisp pixel widths via el.clientWidth (no stretched viewBox), full crosshair/hover/click interactivity.
(function () {
  'use strict';
  const isN = (v) => typeof v === 'number' && isFinite(v);
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const LOC = d3.formatLocale({ decimal: ',', thousands: '.', grouping: [3], currency: ['', ''], minus: '−' });
  const nf = (v, d) => isN(v) ? LOC.format(',.' + (d == null ? 2 : d) + 'f')(v) : '—';
  const sg = (v, d) => isN(v) ? (v > 0 ? '+' : '') + nf(v, d == null ? 2 : d) + '%' : '—';
  const sgp = (v, d) => isN(v) ? (v > 0 ? '+' : '') + nf(v, d == null ? 2 : d) : '—';
  const tone = (v) => !isN(v) ? '' : v > 0 ? 'up' : v < 0 ? 'dn' : '';
  const fold = (s) => String(s || '').toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');
  const med = (a) => { const v = a.filter(isN).sort((p, q) => p - q); if (!v.length) return null; const m = v.length >> 1; return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2; };
  const mean = (a) => { const v = a.filter(isN); return v.length ? v.reduce((p, q) => p + q, 0) / v.length : null; };

  const TR_MON = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
  const dtTR = (d) => `${d.getUTCDate()} ${TR_MON[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
  const dShortTR = (d) => `${d.getUTCDate()} ${TR_MON[d.getUTCMonth()]}`;
  const mShortTR = (d) => TR_MON[d.getUTCMonth()] + (d.getUTCMonth() === 0 ? ' ' + String(d.getUTCFullYear()).slice(2) : '');
  const parseD = (s) => new Date(String(s).slice(0, 10) + 'T00:00:00Z');
  const bizDaysBetween = (d0, d1) => {
    let cnt = 0; const cur = new Date(d0.getTime()); const dir = d1 >= d0 ? 1 : -1;
    while ((dir > 0 && cur < d1) || (dir < 0 && cur > d1)) {
      cur.setUTCDate(cur.getUTCDate() + dir);
      const w = cur.getUTCDay();
      if (w !== 0 && w !== 6) cnt += dir;
    }
    return cnt;
  };

  // Terminal-native palette
  const COL_UP = '#22d160', COL_DN = '#ff3b3b', COL_AM = '#ffa028', COL_WH = '#ffffff';
  const MC = { TFM3: '#ffa028', C2: '#3cc8f0', C3: '#ff6b9a', LGBM: '#22d160', ENS: '#ffa028' };
  const MLBL = { TFM3: 'TimesFM 3.0', C2: 'Chronos-2', C3: 'Chronos-3-Base', LGBM: 'LightGBM Q-v2' };
  const HLBL = { '1h': '1 Saat', '1d': '1 Gün', '1m': '1 Ay' };
  const TIER = {
    high: { lbl: 'Yüksek', short: 'Y', cls: 'ai-b-hi', col: '#22d160' },
    med: { lbl: 'Orta', short: 'O', cls: 'ai-b-md', col: '#ffa028' },
    low: { lbl: 'Düşük', short: 'D', cls: 'ai-b-lo', col: '#ff3b3b' },
  };

  let WANT = null;
  try {
    const h = (location.hash.match(/[#&]ai=([^&]+)/) || [])[1];
    if (h) WANT = decodeURIComponent(h).toUpperCase();
  } catch (e) { /* ignore */ }

  const S = {
    d: null, hz: '1m', sec: '', cons: 'all', q: '', sym: null, sort: ['e1m', -1],
    range: 90, showM: { TFM3: true, C2: true, C3: true }, pxCache: {},
  };
  try {
    const saved = JSON.parse(sessionStorage.getItem('ai-state') || 'null');
    if (saved) {
      if (saved.hz && HLBL[saved.hz]) S.hz = saved.hz;
      if (saved.range && [30, 90, 180, 252].includes(saved.range)) S.range = saved.range;
      if (saved.sym && !WANT) WANT = saved.sym;
    }
  } catch (e) { /* ignore */ }
  const save = () => { try { sessionStorage.setItem('ai-state', JSON.stringify({ hz: S.hz, range: S.range, sym: S.sym })); } catch (e) { /* ignore */ } };

  let resizeObs = null;
  let resizeTimer = null;
  const clearResize = () => { if (resizeObs) { resizeObs.disconnect(); resizeObs = null; } if (resizeTimer) { clearTimeout(resizeTimer); resizeTimer = null; } };
  const watchResize = (target, fn) => {
    clearResize();
    if (!window.ResizeObserver || !target) return;
    let lastW = Math.round(target.clientWidth);
    resizeObs = new ResizeObserver(() => {
      const nw = Math.round(target.clientWidth);
      if (nw < 200 || Math.abs(nw - lastW) < 4) return;
      lastW = nw;
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => { if (document.body.contains(target)) fn(); }, 100);
    });
    resizeObs.observe(target);
  };

  const CSS = `
.ai-badge{display:inline-block;padding:1px 5px;border-radius:2px;font-size:9.5px;font-weight:700;letter-spacing:.3px;vertical-align:middle}
.ai-b-hi{background:#0e2a17;color:#22d160;border:1px solid #1e6635}
.ai-b-md{background:#2a1f06;color:#ffa028;border:1px solid #664a12}
.ai-b-lo{background:#2d1111;color:#ff3b3b;border:1px solid #662424}
.ai-b-ov{background:#302006;color:#ffcc55;border:1px solid #8a5b10}
.ai-b-up{background:#0e2a17;color:#22d160;border:1px solid #1e6635}
.ai-b-dn{background:#2d1111;color:#ff3b3b;border:1px solid #662424}
.ai-b-mx{background:#181818;color:var(--mu);border:1px solid #303030}
.ai-k3{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin-bottom:4px}
@media(max-width:960px){.ai-k3{grid-template-columns:1fr}}
.ai-hc{background:#0b0b0b;border:1px solid var(--ln);padding:8px 10px}
.ai-hc .hl{display:flex;justify-content:space-between;align-items:center;font-size:10px;color:var(--mu);text-transform:uppercase;letter-spacing:.4px;margin-bottom:3px}
.ai-hc .hp{font-size:19px;font-weight:700;line-height:1.2}
.ai-hc .hs{font-size:10.5px;color:var(--mu);margin-top:3px;line-height:1.4}
.ai-ctl{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px 10px;margin-bottom:6px}
.ai-ctl .vc-seg{margin-bottom:0}
.ai-mchip{font:inherit;font-size:10px;background:#101010;color:var(--mu);border:1px solid #2b2b2b;padding:2px 7px;cursor:pointer;display:inline-flex;align-items:center;gap:5px}
.ai-mchip i{display:inline-block;width:7px;height:7px;border-radius:50%}
.ai-mchip[aria-pressed=true]{color:var(--tx);border-color:#4a4a4a;background:#171717}
.ai-mchip[aria-pressed=false]{opacity:.45}
.ai-pills{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}
.ai-pill{background:#101010;border:1px solid #262626;padding:3px 7px;font-size:10px;color:var(--mu)}
.ai-pill b{color:var(--yl);margin-left:4px;font-weight:600}
.ai-tb td.r,.ai-tb th.r{text-align:right}
.ai-tb th,.ai-tb td{padding:3px 4px;font-size:10px;white-space:nowrap}
.ai-tb th[data-k]{cursor:pointer}
.ai-tb tr[data-s]{cursor:pointer}
.ai-tb tr[data-s]:hover td{background:#1d1505}
#ai-main{min-width:0}
#ai-main .tw{overflow-x:auto;max-width:100%}
#ai-main .vc-hd a{color:var(--am);text-decoration:none}
#ai-main .vc-hd a:hover{text-decoration:underline}
#ai-main .kv{grid-template-columns:repeat(6,minmax(0,1fr))}
@media(max-width:1180px){#ai-main .kv{grid-template-columns:repeat(3,minmax(0,1fr))}}
.ai-warn{background:#231806;border:1px solid #664a12;color:#f5c56b;padding:5px 8px;font-size:10.5px;margin-top:4px;line-height:1.45}
#ai-main .tt-chart{min-height:0}
#ai-main .tt-tip{max-width:280px;line-height:1.45;box-shadow:0 4px 14px rgba(0,0,0,0.75);white-space:normal}
.ai-tip-r{display:flex;justify-content:space-between;gap:14px;white-space:nowrap}
.ai-tip-r span.k{color:var(--mu)}
.ai-tip-sep{border-top:1px solid #2a2a2a;margin:3px 0}
.ai-tip-sub{color:var(--mu);font-size:9.5px;margin-top:2px;white-space:normal}
`;

  function secTier(sec) {
    const r = S.d && S.d.sector_reliability && S.d.sector_reliability[sec];
    return r ? r.tier : 'med';
  }
  function tierBadge(sec) {
    const r = S.d && S.d.sector_reliability && S.d.sector_reliability[sec];
    const t = TIER[r ? r.tier : 'med'] || TIER.med;
    let tipTxt = `Güven (Gün Sonu): ${t.lbl}`;
    if (r) {
      const n1d = r.n_live_1d || 0, n1m = r.n_live_1m || 0;
      tipTxt += ` · PB ${sgp(r.pb_skill_1m, 1)}%`;
      tipTxt += (r.n_live > 0)
        ? ` · Canlı: ${n1d} (1G) + ${n1m} (1A) · Ağırlık %${nf((r.w_live || 0) * 100, 0)}`
        : ' · Canlı: 0 (v2 başlangıç)';
      if (r.updated_date) tipTxt += ` · ${r.updated_date}`;
    }
    return `<span class="ai-badge ${t.cls}" title="${esc(tipTxt)}">${t.lbl}</span>`;
  }
  function consBadge(o) {
    if (!o) return '<span class="mu">—</span>';
    const full = o.cons_dir && o.cons_dir !== 'mix';
    const cls = o.cons_dir === 'up' ? 'ai-b-up' : o.cons_dir === 'dn' ? 'ai-b-dn' : 'ai-b-mx';
    return `<span class="ai-badge ${cls}">${esc(o.cons || '—')}${full ? ' Tam' : ''}</span>`;
  }
  function isFullCons(o) {
    return !!o && (o.cons_dir === 'up' || o.cons_dir === 'dn');
  }
  function setHash(sym) {
    try { history.replaceState(null, '', '#analiz/AI' + (sym ? '&ai=' + encodeURIComponent(sym) : '')); } catch (e) { /* file:// */ }
  }
  function placeTip(tip, container, px, py, offset) {
    const ox = offset || 14;
    tip.style('display', null);
    const bw = container.clientWidth || 600;
    const bh = container.clientHeight || 300;
    const tw = tip.node().offsetWidth || 160;
    const th = tip.node().offsetHeight || 60;
    const left = (px + ox + tw > bw - 2) ? Math.max(2, px - tw - ox) : px + ox;
    const top = Math.max(4, Math.min(bh - th - 4, py - th / 2));
    tip.style('left', Math.round(left) + 'px').style('top', Math.round(top) + 'px');
  }

  window.TTai = (sym) => {
    const u = String(sym || '').toUpperCase();
    WANT = u || null;
    if (window.TTshow) window.TTshow('analiz', 'AI');
    if (S.d && u && S.d.stocks && S.d.stocks[u]) openStock(u);
  };

  // ---------------------------------------------------------------- shell & load
  let ROOT = null;
  dash.draw('ai-root', (el) => {
    if (ROOT === el && el.firstChild && S.d) {
      if (WANT && S.d.stocks && S.d.stocks[WANT] && S.sym !== WANT) { const w = WANT; WANT = null; openStock(w); }
      return;
    }
    ROOT = el;
    if (window.TTvcCSS && !document.getElementById('vc-css')) {
      const st = document.createElement('style'); st.id = 'vc-css'; st.textContent = window.TTvcCSS; document.head.appendChild(st);
    }
    if (!document.getElementById('ai-css')) {
      const st = document.createElement('style'); st.id = 'ai-css'; st.textContent = CSS; document.head.appendChild(st);
    }
    el.innerHTML = '<div class="vc-grid"><div class="pn vc-pick"><h2><span class="n">AI</span>BIST 100 · Tahmin</h2><div class="bd" id="ai-pick">yükleniyor…</div></div><div id="ai-main"><div class="pn"><div class="bd"><p class="note">Olasılıksal fiyat tahmin verisi (data/ai_fcst.json) yükleniyor…</p></div></div></div></div>';
    const v = new Date().toISOString().slice(0, 13);
    fetch('data/ai_fcst.json?v=' + v, { cache: 'no-cache' })
      .then((r) => { if (!r.ok) throw new Error('ai_fcst.json · HTTP ' + r.status); return r.json(); })
      .then((d) => {
        S.d = d;
        const w = WANT; WANT = null;
        if (w && d.stocks && d.stocks[w]) openStock(w);
        else openOverview();
      })
      .catch((e) => {
        const p = $('#ai-pick'), m = $('#ai-main');
        if (p) p.innerHTML = `<p class="note">Veri henüz yok (${esc(e.message)}).</p>`;
        if (m) m.innerHTML = `<div class="pn"><div class="bd"><p class="note">GitHub Actions <code>aifcst.yml</code> çalıştığında <code>data/ai_fcst.json</code> otomatik olarak üretilir. Yerelde test için: <code>python scripts/aifcst.py --horizons all --device cpu</code>.</p></div></div>`;
      });
  });

  // ---------------------------------------------------------------- sidebar
  function renderPick() {
    const P = $('#ai-pick');
    if (!P || !S.d) return;
    const entries = Object.entries(S.d.stocks || {});
    const secs = [...new Set(entries.map(([, c]) => c.sec).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'tr'));
    const q = fold(S.q);
    const list = entries
      .filter(([s, c]) => (!S.sec || c.sec === S.sec) && (S.cons === 'all' || isFullCons(c[S.hz])) && (!q || fold(s).includes(q) || fold(c.n).includes(q)))
      .sort((a, b) => {
        const av = a[1][S.hz] && isN(a[1][S.hz].exp_pct) ? a[1][S.hz].exp_pct : -999;
        const bv = b[1][S.hz] && isN(b[1][S.hz].exp_pct) ? b[1][S.hz].exp_pct : -999;
        return bv - av;
      });
    P.innerHTML = `
      <div class="vc-seg">${['1h', '1d', '1m'].map((h) => `<button data-hz="${h}" aria-pressed="${S.hz === h}">${HLBL[h]}</button>`).join('')}</div>
      <select id="ai-sec"><option value="">Tüm sektörler</option>${secs.map((s) => `<option value="${esc(s)}"${s === S.sec ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select>
      <div class="vc-seg">
        <button data-cons="all" aria-pressed="${S.cons === 'all'}">Tümü</button>
        <button data-cons="full" aria-pressed="${S.cons === 'full'}">Tam Uzlaşma</button>
      </div>
      <button class="vc-btn" id="ai-ov-btn">▸ BIST 100 Genel Görünüm (${entries.length})</button>
      <input id="ai-q" placeholder="hisse / kod ara" value="${esc(S.q)}">
      <div class="vc-list">${list.map(([s, c]) => {
        const o = c[S.hz];
        const ep = o ? o.exp_pct : null;
        return `<div data-s="${esc(s)}"${s === S.sym ? ' class="on"' : ''} title="${esc(c.n)} · ${esc(c.sec)}"><b>${esc(s)}</b><span>${esc(c.n)}</span><i class="${tone(ep)}">${o ? sg(ep, 1) : '—'}</i></div>`;
      }).join('') || '<p class="note" style="padding:6px">Filtreye uyan hisse yok.</p>'}</div>
      <p class="note" style="margin-top:4px">Sağ sütun: <b>${HLBL[S.hz]}</b> P50 beklenen getiri (%). En yüksekten sıralı. ${S.hz === '1h' ? '1S tahminleri likit ilk ' + (S.d.n_stocks_hourly || 25) + ' hissede üretilir.' : ''}</p>`;

    P.querySelectorAll('[data-hz]').forEach((b) => {
      b.onclick = () => { S.hz = b.dataset.hz; save(); if (S.sym) openStock(S.sym); else openOverview(); };
    });
    P.querySelectorAll('[data-cons]').forEach((b) => {
      b.onclick = () => { S.cons = b.dataset.cons; if (S.sym) renderPick(); else openOverview(); };
    });
    $('#ai-sec').onchange = (e) => { S.sec = e.target.value; if (S.sym) renderPick(); else openOverview(); };
    $('#ai-ov-btn').onclick = () => openOverview();
    const qi = $('#ai-q');
    qi.oninput = () => { S.q = qi.value; const pos = qi.selectionStart; renderPick(); const n = $('#ai-q'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } };
    P.querySelectorAll('.vc-list [data-s]').forEach((r) => { r.onclick = () => openStock(r.dataset.s); });
  }

  // ---------------------------------------------------------------- overview
  function openOverview() {
    S.sym = null; save(); setHash(null); renderPick();
    const D = S.d;
    const M = $('#ai-main');
    if (!M || !D) return;
    const allEntries = Object.entries(D.stocks || {});
    const rows = allEntries.filter(([, c]) => (!S.sec || c.sec === S.sec) && (S.cons === 'all' || isFullCons(c[S.hz])));
    const secRowsAll = allEntries.filter(([, c]) => (S.cons === 'all' || isFullCons(c[S.hz])));
    const activeObjs = rows.map(([, c]) => c[S.hz]).filter(Boolean);
    const medExp = med(activeObjs.map((o) => o.exp_pct));
    const nUp = activeObjs.filter((o) => o.exp_pct > 0).length;
    const nTot = activeObjs.length || 1;
    const nFull = activeObjs.filter(isFullCons).length;
    const avgW = mean(activeObjs.map((o) => o.width_pct));
    const b2 = D.benchmark_v2 || {};
    const pbSum = ['1h', '1d', '1m'].map((h) => b2[h] ? `${HLBL[h]} ${sgp(b2[h].pb_skill_pct, 1)}%` : '').filter(Boolean).join(' · ');
    const warns = D.warnings && D.warnings.length ? `<div class="ai-warn">Uyarılar: ${esc(D.warnings.join(' | '))}</div>` : '';

    M.innerHTML = `
      <div class="vc-hd">
        <span class="t">BIST 100 · Yapay Zekâ Fiyat Tahmini</span>
        <span class="s">${S.sec ? 'Sektör filtresi: <b style="color:var(--am)">' + esc(S.sec) + '</b> (<a href="#" id="ai-clr-sec">temizle</a>) · ' : ''}TimesFM 3.0 · Chronos-2 · Chronos-3-Base · LightGBM Q-v2</span>
        <span class="s" style="margin-left:auto">Günlük: <b>${esc(D.asof_daily || '—')}</b> · Saatlik: <b>${esc(D.asof_hourly || '—')}</b></span>
      </div>
      <div class="kv">${[
        ['MEDYAN (' + HLBL[S.hz] + ')', sg(medExp, 2), rows.length + ' hisse medyan P50', tone(medExp)],
        ['YÜKSELİŞ / DÜŞÜŞ', `%${nf((nUp / nTot) * 100, 0)}`, `${nUp} pozitif · ${activeObjs.length - nUp} negatif`, nUp >= activeObjs.length / 2 ? 'up' : 'dn'],
        ['TAM UZLAŞMA', `${nFull} / ${activeObjs.length}`, 'tüm modeller aynı yönde', ''],
        ['ORT. BANT', isN(avgW) ? '%' + nf(avgW, 1) : '—', 'P10–P90 kalibreli aralık', ''],
        ['V2 PB SKILL', b2[S.hz] ? sg(b2[S.hz].pb_skill_pct, 2) : '—', pbSum, b2[S.hz] && b2[S.hz].pb_skill_pct > 0 ? 'up' : ''],
        ['ÇALIŞMA', esc((D.models_active || []).join('+') || '—'), `${esc(String(D.device || 'cpu').toUpperCase())} · ${esc(D.runtime_sec || '—')}s · ${esc((D.generated_utc || '').slice(0, 16).replace('T', ' '))}`, ''],
      ].map(([l, v, c, t]) => `<div><div class="l">${l}</div><div class="v ${t || ''}">${v}</div><div class="c">${c}</div></div>`).join('')}</div>
      ${warns}
      <div class="vc-g2" style="margin-top:4px">
        <div class="pn"><h2><span class="n">AI 1</span>Sektör Medyan Beklentisi (${HLBL[S.hz]})<span class="s">üzerine gel: detay · tıkla: sektör filtrele</span></h2><div class="bd"><div class="tt-chart" id="ai-sec-chart" aria-label="Sektör medyan beklenti grafiği"></div></div></div>
        <div class="pn"><h2><span class="n">AI 2</span>Getiri vs Belirsizlik (${HLBL[S.hz]})<span class="s">üzerine gel: detay · tıkla: hisse aç</span></h2><div class="bd"><div class="tt-chart" id="ai-scat-chart" aria-label="Risk-getiri dağılım grafiği"></div></div></div>
      </div>
      <div class="pn" style="margin-top:4px"><h2><span class="n">AI 3</span>Hisse Tarama Tablosu<span class="s">sıralamak için başlığa, yelpaze grafiği için satıra tıklayın</span></h2><div class="bd"><div class="tw" style="max-height:430px;overflow:auto"><table class="tb ai-tb sticky" id="ai-scr-tb"></table></div></div></div>
      <div class="pn" style="margin-top:4px"><h2><span class="n">AI 4</span>Doğrulama Karnesi, Canlı Skor &amp; Makro Rejim<span class="s">v2 walk-forward (4.250 OOS) + GitHub Actions canlı takip</span></h2><div class="bd" id="ai-val-box"></div></div>`;

    const clr = $('#ai-clr-sec');
    if (clr) clr.onclick = (e) => { e.preventDefault(); S.sec = ''; openOverview(); };

    const drawOvCharts = () => {
      const h = drawSectorChart(secRowsAll);
      drawScatterChart(rows, h);
    };
    drawOvCharts();
    watchResize(M, drawOvCharts);
    renderScreenerTable(rows);
    renderValidationBox();
  }

  // ---------------------------------------------------------------- AI 1: native interactive sector bars
  function drawSectorChart(rows) {
    const el = $('#ai-sec-chart');
    if (!el) return 280;
    d3.select(el).selectAll('*').remove();
    const bySec = {};
    rows.forEach(([sym, c]) => {
      const o = c[S.hz];
      if (!o || !isN(o.exp_pct)) return;
      (bySec[c.sec] = bySec[c.sec] || []).push({ sym, exp: o.exp_pct });
    });
    const data = Object.entries(bySec).map(([sec, arr]) => {
      const sorted = arr.slice().sort((a, b) => b.exp - a.exp);
      return { sec, med: med(arr.map((z) => z.exp)), n: arr.length, tier: secTier(sec), best: sorted[0], worst: sorted[sorted.length - 1] };
    }).sort((a, b) => b.med - a.med);
    if (!data.length) { el.innerHTML = '<div class="tt-empty">Gösterilecek sektör verisi yok.</div>'; return 240; }

    const lg = d3.select(el).append('div').attr('class', 'tt-legend');
    lg.append('span').style('--sw', COL_UP).text('Pozitif medyan');
    lg.append('span').style('--sw', COL_DN).text('Negatif medyan');
    lg.append('span').style('--sw', '#555').text('1A güven: Y / O / D');

    const W = Math.max(280, el.clientWidth || 500);
    const rowH = 21;
    const m = { t: 6, r: 54, b: 22, l: Math.min(148, Math.max(110, Math.round(W * 0.30))) };
    const ih = Math.max(190, data.length * rowH);
    const H = ih + m.t + m.b;
    const iw = W - m.l - m.r;
    const maxA = Math.max(0.5, ...data.map((d) => Math.abs(d.med))) * 1.16;

    const x = d3.scaleLinear().domain([-maxA, maxA]).range([m.l, m.l + iw]);
    const y = d3.scaleBand().domain(data.map((d) => d.sec)).range([m.t, m.t + ih]).padding(0.26);
    const x0 = x(0);

    const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', 'Sektör medyan beklentisi');
    svg.append('g').attr('class', 'grid').attr('transform', `translate(0,${m.t + ih})`).call(d3.axisBottom(x).ticks(5).tickSize(-ih).tickFormat(''));
    svg.append('g').attr('class', 'axis').attr('transform', `translate(0,${m.t + ih})`).call(d3.axisBottom(x).ticks(5).tickFormat((v) => (v > 0 ? '+' : '') + nf(v, 1) + '%').tickSizeOuter(0));
    svg.append('line').attr('x1', x0).attr('x2', x0).attr('y1', m.t).attr('y2', m.t + ih).style('stroke', '#555').style('stroke-width', 1);

    const anim = TT.anim && TT.motion();
    const g = svg.append('g').selectAll('g').data(data).join('g').style('cursor', 'pointer');
    const hl = g.append('rect').attr('x', 0).attr('y', (d) => y(d.sec) - 2).attr('width', W).attr('height', y.bandwidth() + 4)
      .style('fill', (d) => S.sec === d.sec ? 'rgba(255,160,40,0.12)' : 'transparent');

    const maxChars = Math.max(12, Math.floor((m.l - 18) / 6.2));
    g.append('text').attr('x', m.l - 6).attr('y', (d) => y(d.sec) + y.bandwidth() / 2 + 3.5).attr('text-anchor', 'end')
      .style('font-size', '10px').style('fill', (d) => S.sec === d.sec ? COL_AM : '#c8c8c8')
      .text((d) => { const s = d.sec.length > maxChars ? d.sec.slice(0, maxChars - 1) + '…' : d.sec; return `${s} (${d.n})`; });

    const bar = g.append('rect')
      .attr('x', (d) => anim ? x0 : (d.med >= 0 ? x0 : x(d.med)))
      .attr('width', (d) => anim ? 0 : Math.max(1.5, Math.abs(x(d.med) - x0)))
      .attr('y', (d) => y(d.sec)).attr('height', y.bandwidth())
      .style('fill', (d) => d.med >= 0 ? COL_UP : COL_DN)
      .style('fill-opacity', (d) => S.sec && S.sec !== d.sec ? 0.30 : 0.85);
    if (anim) bar.transition().delay((_, i) => i * 20).duration(420).ease(d3.easeCubicOut)
      .attr('x', (d) => d.med >= 0 ? x0 : x(d.med))
      .attr('width', (d) => Math.max(1.5, Math.abs(x(d.med) - x0)));

    g.append('text').attr('x', W - 4).attr('y', (d) => y(d.sec) + y.bandwidth() / 2 + 3.5).attr('text-anchor', 'end')
      .style('font-size', '9.5px').style('font-weight', 700)
      .style('fill', (d) => (TIER[d.tier] || TIER.med).col)
      .text((d) => `${sg(d.med, 1)} ${(TIER[d.tier] || TIER.med).short}`);

    const tip = d3.select(el).append('div').attr('class', 'tt-tip').style('display', 'none');
    g.append('rect').attr('x', 0).attr('y', (d) => y(d.sec) - 3).attr('width', W).attr('height', y.bandwidth() + 6).style('fill', 'transparent')
      .on('pointermove', function (ev, d) {
        const [px, py] = d3.pointer(ev, el);
        hl.style('fill', (z) => z.sec === d.sec ? 'rgba(255,160,40,0.14)' : (S.sec === z.sec ? 'rgba(255,160,40,0.10)' : 'transparent'));
        bar.style('fill-opacity', (z) => z.sec === d.sec ? 1 : (S.sec && S.sec !== z.sec ? 0.25 : 0.65));
        const rel = S.d.sector_reliability && S.d.sector_reliability[d.sec];
        const ti = TIER[d.tier] || TIER.med;
        tip.html(`
          <div class="tt-tip-d">${esc(d.sec)} · ${d.n} hisse</div>
          <div class="ai-tip-r"><span class="k">Medyan (${HLBL[S.hz]})</span><b class="${tone(d.med)}">${sg(d.med, 2)}</b></div>
          <div class="ai-tip-r"><span class="k">En yüksek</span><span class="${tone(d.best.exp)}">${esc(d.best.sym)} ${sg(d.best.exp, 2)}</span></div>
          <div class="ai-tip-r"><span class="k">En düşük</span><span class="${tone(d.worst.exp)}">${esc(d.worst.sym)} ${sg(d.worst.exp, 2)}</span></div>
          <div class="ai-tip-sep"></div>
          <div class="ai-tip-r"><span class="k">Güven (Gün Sonu)</span><b style="color:${ti.col}">${ti.lbl}${rel ? ' (PB ' + sgp(rel.pb_skill_1m, 1) + '%)' : ''}</b></div>
          ${rel && rel.n_live > 0
            ? `<div class="ai-tip-sub">Canlı OOS: ${rel.n_live_1d || 0} (1G) · ${rel.n_live_1m || 0} (1A) · Ağırlık %${nf((rel.w_live || 0) * 100, 0)}${isN(rel.live_pb) ? ' · Canlı PB ' + sgp(rel.live_pb, 1) + '%' : ''}</div>`
            : `<div class="ai-tip-sub">Gün sonu oto-güncelleme · 0 canlı vade (v2 baz)${rel && rel.updated_date ? ' · ' + esc(rel.updated_date) : ''}</div>`}
          <div class="ai-tip-sub">${S.sec === d.sec ? 'Filtreyi kaldırmak için tıklayın' : 'Bu sektörü filtrelemek için tıklayın'}</div>`);
        placeTip(tip, el, px, py, 12);
      })
      .on('pointerleave', () => {
        hl.style('fill', (z) => S.sec === z.sec ? 'rgba(255,160,40,0.12)' : 'transparent');
        bar.style('fill-opacity', (z) => S.sec && S.sec !== z.sec ? 0.30 : 0.85);
        tip.style('display', 'none');
      })
      .on('click', (_, d) => { S.sec = (S.sec === d.sec ? '' : d.sec); openOverview(); });

    return H;
  }

  // ---------------------------------------------------------------- AI 2: native interactive Risk-Reward scatter
  function drawScatterChart(rows, targetH) {
    const el = $('#ai-scat-chart');
    if (!el) return;
    d3.select(el).selectAll('*').remove();
    const pts = rows.map(([sym, c]) => {
      const o = c[S.hz];
      if (!o || !isN(o.exp_pct) || !isN(o.width_pct)) return null;
      return { sym, n: c.n, sec: c.sec, px: c.px, mcap: isN(c.mcap) && c.mcap > 0 ? c.mcap : 20, x: o.width_pct, y: o.exp_pct, o };
    }).filter(Boolean);
    if (!pts.length) { el.innerHTML = '<div class="tt-empty">Gösterilecek dağılım verisi yok.</div>'; return; }

    const lg = d3.select(el).append('div').attr('class', 'tt-legend');
    lg.append('span').style('--sw', COL_UP).text('Tam Yükseliş');
    lg.append('span').style('--sw', COL_DN).text('Tam Düşüş');
    lg.append('span').style('--sw', COL_AM).text('Karma');
    lg.append('span').style('--sw', '#555').text('Boyut: Piyasa Değeri');

    const W = Math.max(280, el.clientWidth || 500);
    const H = Math.max(260, targetH || 320);
    const m = { t: 10, r: 16, b: 32, l: 46 };
    const iw = W - m.l - m.r, ih = H - m.t - m.b;

    const xExt = d3.extent(pts, (d) => d.x);
    const yExt = d3.extent(pts, (d) => d.y);
    const xPad = Math.max(0.4, (xExt[1] - xExt[0]) * 0.10);
    const yPad = Math.max(0.15, (yExt[1] - yExt[0]) * 0.14);
    const x = d3.scaleLinear().domain([Math.max(0, xExt[0] - xPad), xExt[1] + xPad]).nice().range([m.l, m.l + iw]);
    const y = d3.scaleLinear().domain([Math.min(0, yExt[0]) - yPad, Math.max(0, yExt[1]) + yPad]).nice().range([m.t + ih, m.t]);
    const rScale = d3.scaleSqrt().domain([0, d3.max(pts, (d) => d.mcap) || 100]).range([3.8, 10.5]);
    const colOf = (d) => d.o.cons_dir === 'up' ? COL_UP : d.o.cons_dir === 'dn' ? COL_DN : COL_AM;

    const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', 'Beklenen getiri vs belirsizlik');
    svg.append('g').attr('class', 'grid').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(5).tickSize(-iw).tickFormat(''));
    svg.append('g').attr('class', 'grid').attr('transform', `translate(0,${m.t + ih})`).call(d3.axisBottom(x).ticks(5).tickSize(-ih).tickFormat(''));
    svg.append('g').attr('class', 'axis').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(5).tickFormat((v) => (v > 0 ? '+' : '') + nf(v, 1) + '%').tickSizeOuter(0));
    svg.append('g').attr('class', 'axis').attr('transform', `translate(0,${m.t + ih})`).call(d3.axisBottom(x).ticks(5).tickFormat((v) => '%' + nf(v, 0)).tickSizeOuter(0));
    svg.append('text').attr('x', m.l + iw / 2).attr('y', H - 3).attr('text-anchor', 'middle').style('fill', '#777').style('font-size', '9.5px').text('P10–P90 Bant Genişliği (%)');

    // Reference lines: 0% return & median band width
    if (y.domain()[0] <= 0 && y.domain()[1] >= 0) {
      svg.append('line').attr('x1', m.l).attr('x2', m.l + iw).attr('y1', y(0)).attr('y2', y(0)).style('stroke', '#5a5a5a').style('stroke-dasharray', '4 3');
    }
    const medW = med(pts.map((d) => d.x));
    if (isN(medW)) {
      svg.append('line').attr('x1', x(medW)).attr('x2', x(medW)).attr('y1', m.t).attr('y2', m.t + ih).style('stroke', '#3a3a3a').style('stroke-dasharray', '3 3');
      svg.append('text').attr('x', x(medW) + 3).attr('y', m.t + 9).style('fill', '#666').style('font-size', '9px').text('med %' + nf(medW, 1));
    }

    const vRule = svg.append('line').attr('y1', m.t).attr('y2', m.t + ih).style('stroke', COL_AM).style('stroke-opacity', 0.45).style('display', 'none');
    const hRule = svg.append('line').attr('x1', m.l).attr('x2', m.l + iw).style('stroke', COL_AM).style('stroke-opacity', 0.45).style('display', 'none');

    const dots = svg.append('g').selectAll('circle').data(pts).join('circle')
      .attr('cx', (d) => x(d.x)).attr('cy', (d) => y(d.y))
      .attr('r', (d) => rScale(d.mcap))
      .style('fill', colOf).style('fill-opacity', 0.78)
      .style('stroke', '#000').style('stroke-width', 0.9);

    // Label top 3 & bottom 3 + widest 2 cleanly without crowding
    const sortedY = pts.slice().sort((a, b) => b.y - a.y);
    const labelSet = new Set([...sortedY.slice(0, 3), ...sortedY.slice(-3)].map((d) => d.sym));
    const widest = pts.slice().sort((a, b) => b.x - a.x)[0];
    if (widest) labelSet.add(widest.sym);
    svg.append('g').selectAll('text').data(pts.filter((d) => labelSet.has(d.sym))).join('text')
      .attr('x', (d) => x(d.x) + (x(d.x) > m.l + iw - 50 ? -rScale(d.mcap) - 3 : rScale(d.mcap) + 3))
      .attr('y', (d) => y(d.y) + 3)
      .attr('text-anchor', (d) => x(d.x) > m.l + iw - 50 ? 'end' : 'start')
      .style('fill', '#a8a8a8').style('font-size', '9px').style('pointer-events', 'none')
      .text((d) => d.sym);

    const tip = d3.select(el).append('div').attr('class', 'tt-tip').style('display', 'none');
    let activeSym = null;
    const findNearest = (px, py) => {
      let best = null, bd = 34 * 34;
      for (const d of pts) {
        const dx = x(d.x) - px, dy = y(d.y) - py;
        const dd = dx * dx + dy * dy;
        if (dd < bd) { bd = dd; best = d; }
      }
      return best;
    };

    svg.append('rect').attr('x', m.l).attr('y', m.t).attr('width', iw).attr('height', ih)
      .style('fill', 'transparent').style('cursor', 'pointer')
      .on('pointermove', (ev) => {
        const [px, py] = d3.pointer(ev);
        const [ex, ey] = d3.pointer(ev, el);
        const d = findNearest(px, py);
        if (!d) {
          activeSym = null; vRule.style('display', 'none'); hRule.style('display', 'none'); tip.style('display', 'none');
          dots.style('stroke', '#000').style('stroke-width', 0.9).style('fill-opacity', 0.78);
          return;
        }
        activeSym = d.sym;
        vRule.style('display', null).attr('x1', x(d.x)).attr('x2', x(d.x));
        hRule.style('display', null).attr('y1', y(d.y)).attr('y2', y(d.y));
        dots.style('stroke', (z) => z.sym === d.sym ? '#fff' : '#000')
          .style('stroke-width', (z) => z.sym === d.sym ? 1.8 : 0.9)
          .style('fill-opacity', (z) => z.sym === d.sym ? 1 : 0.45);
        const ti = TIER[secTier(d.sec)] || TIER.med;
        tip.html(`
          <div class="tt-tip-d">${esc(d.sym)} · ${esc(d.n.length > 26 ? d.n.slice(0, 25) + '…' : d.n)}</div>
          <div class="ai-tip-r"><span class="k">Sektör</span><span>${esc(d.sec)} <b style="color:${ti.col}">(${ti.lbl})</b></span></div>
          <div class="ai-tip-r"><span class="k">Son Fiyat</span><b>${nf(d.px, 2)} TL</b></div>
          <div class="ai-tip-r"><span class="k">${HLBL[S.hz]} P50</span><b class="${tone(d.y)}">${nf(d.o.q50, 2)} (${sg(d.y, 2)})</b></div>
          <div class="ai-tip-r"><span class="k">P10–P90</span><span>${nf(d.o.q10, 2)} – ${nf(d.o.q90, 2)}</span></div>
          <div class="ai-tip-r"><span class="k">Bant / Uzlaşma</span><span>%${nf(d.x, 1)} · ${esc(d.o.cons || '—')}</span></div>
          <div class="ai-tip-sub">Yelpaze grafiği için tıklayın</div>`);
        placeTip(tip, el, ex, ey, 14);
      })
      .on('pointerleave', () => {
        activeSym = null; vRule.style('display', 'none'); hRule.style('display', 'none'); tip.style('display', 'none');
        dots.style('stroke', '#000').style('stroke-width', 0.9).style('fill-opacity', 0.78);
      })
      .on('click', () => { if (activeSym) openStock(activeSym); });
  }

  // ---------------------------------------------------------------- AI 3: screener table
  function renderScreenerTable(rows) {
    const tb = $('#ai-scr-tb');
    if (!tb) return;
    const cols = [
      ['sym', 'Hisse', ''], ['n', 'Şirket', ''], ['sec', 'Sektör', ''], ['tier', 'Güven', ''],
      ['px', 'Fiyat', 'r'], ['e1h', '1S %', 'r'], ['e1d', '1G %', 'r'], ['e1m', '1A %', 'r'],
      ['band1m', '1A P10–P90', 'r'], ['w1m', 'Bant', 'r'], ['cons', 'Uzlaşma', 'r'],
    ];
    const items = rows.map(([sym, c]) => {
      const t = secTier(c.sec);
      return {
        sym, n: c.n, sec: c.sec, tier: t, tierOrd: t === 'high' ? 3 : t === 'med' ? 2 : 1,
        px: c.px,
        e1h: c['1h'] ? c['1h'].exp_pct : null,
        e1d: c['1d'] ? c['1d'].exp_pct : null,
        e1m: c['1m'] ? c['1m'].exp_pct : null,
        q10_1m: c['1m'] ? c['1m'].q10 : null,
        q90_1m: c['1m'] ? c['1m'].q90 : null,
        w1m: c['1m'] ? c['1m'].width_pct : null,
        co: c[S.hz],
        consOrd: c[S.hz] ? (c[S.hz].cons_dir === 'up' ? 3 : c[S.hz].cons_dir === 'dn' ? 2 : 1) : 0,
      };
    });
    const [sk, sd] = S.sort;
    const keyFn = (it) => sk === 'tier' ? it.tierOrd : sk === 'cons' ? it.consOrd : sk === 'band1m' ? it.w1m : it[sk];
    items.sort((a, b) => {
      const av = keyFn(a), bv = keyFn(b);
      if (av == null && bv == null) return 0;
      if (av == null) return 1;
      if (bv == null) return -1;
      if (typeof av === 'string') return av.localeCompare(bv, 'tr') * sd;
      return (av - bv) * sd;
    });
    tb.innerHTML = `<thead><tr>${cols.map(([k, l, cls]) => `<th data-k="${k}" class="${cls}">${l}${sk === k ? (sd > 0 ? ' ▲' : ' ▼') : ''}</th>`).join('')}</tr></thead>
      <tbody>${items.map((it) => `<tr data-s="${esc(it.sym)}">
        <td><b style="color:var(--am)">${esc(it.sym)}</b></td>
        <td style="max-width:128px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(it.n)}</td>
        <td class="mu" style="max-width:118px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(it.sec)}</td>
        <td>${tierBadge(it.sec)}</td>
        <td class="r">${nf(it.px, 2)}</td>
        <td class="r ${tone(it.e1h)}">${sg(it.e1h, 2)}</td>
        <td class="r ${tone(it.e1d)}">${sg(it.e1d, 2)}</td>
        <td class="r ${tone(it.e1m)}"><b>${sg(it.e1m, 2)}</b></td>
        <td class="r mu">${isN(it.q10_1m) ? nf(it.q10_1m, 1) + '–' + nf(it.q90_1m, 1) : '—'}</td>
        <td class="r">${isN(it.w1m) ? '%' + nf(it.w1m, 1) : '—'}</td>
        <td class="r">${consBadge(it.co)}</td>
      </tr>`).join('')}</tbody>`;
    tb.querySelectorAll('th[data-k]').forEach((th) => {
      th.onclick = () => { const k = th.dataset.k; S.sort = [k, S.sort[0] === k ? -S.sort[1] : (k === 'sym' || k === 'n' || k === 'sec' ? 1 : -1)]; renderScreenerTable(rows); };
    });
    tb.querySelectorAll('tr[data-s]').forEach((tr) => { tr.onclick = () => openStock(tr.dataset.s); });
  }

  // ---------------------------------------------------------------- AI 4: validation & regime
  function renderValidationBox() {
    const box = $('#ai-val-box');
    if (!box || !S.d) return;
    const b2 = S.d.benchmark_v2 || {};
    const ls = S.d.live_score || {};
    const rg = S.d.regime || {};

    const v2Rows = ['1h', '1d', '1m'].map((h) => {
      const r = b2[h]; if (!r) return '';
      const lv = ls[h] || { n: 0 };
      const ci = r.pb_ci95 ? `[${sgp(r.pb_ci95[0], 1)}, ${sgp(r.pb_ci95[1], 1)}]` : '—';
      const liveTxt = lv.n > 0 ? `${lv.n} ölç. · PB ${sg(lv.pb_skill_pct, 1)}` : 'Isınma (0)';
      return `<tr>
        <td><b>${HLBL[h]}</b> <span class="mu">(${esc(r.model)})</span></td>
        <td class="r">${r.n_obs}</td>
        <td class="r ${tone(r.pb_skill_pct)}"><b>${sg(r.pb_skill_pct, 2)}</b></td>
        <td class="r mu">${ci} · p=${nf(r.pb_p, 3)}</td>
        <td class="r">%${nf(r.hit_pct, 1)} <span class="mu">(${nf(r.hc_hit_pct, 0)})</span></td>
        <td class="r">${sgp(r.rank_ic, 3)}</td>
        <td class="r">%${nf(r.cov80_raw, 0)}→%${nf(r.cov80_cal, 0)}</td>
        <td class="r ${tone(r.ls_net_bps)}">${sgp(r.ls_net_bps, 1)}</td>
        <td class="mu">${liveTxt}</td>
      </tr>`;
    }).join('');

    const no = b2['1m'] && b2['1m'].non_overlap_500;
    const regPills = [
      ['USD/TRY', nf(rg.usdtry, 2)], ['XU100', nf(rg.xu100, 1)],
      ['TLREF', isN(rg.tlref) ? '%' + nf(rg.tlref, 2) : '—'],
      ['TÜFE', isN(rg.cpi_yoy) ? '%' + nf(rg.cpi_yoy, 1) : '—'],
      ['Reel Faiz', isN(rg.real_rate) ? sgp(rg.real_rate, 1) + ' pp' : '—'],
      ['Ex-Ante Reel', isN(rg.ex_ante_real_rate) ? sgp(rg.ex_ante_real_rate, 1) + ' pp' : '—'],
      ['VIX (t−1)', nf(rg.vix, 1)],
      ['4H Yabancı', isN(rg.foreign_flow_4w) ? sgp(rg.foreign_flow_4w, 1) + ' mn$' : '—'],
      ['Brent', isN(rg.brent) ? nf(rg.brent, 1) + '$' : '—'],
    ].map(([l, v]) => `<span class="ai-pill">${l}<b>${v}</b></span>`).join('');

    box.innerHTML = `<div class="tw"><table class="tb ai-tb">
      <thead><tr><th>Ufuk (v2)</th><th class="r">OOS</th><th class="r">PB Skill</th><th class="r">%95 CI · p</th><th class="r">Hit (HC)</th><th class="r">IC</th><th class="r">Cov80</th><th class="r">L/S bps</th><th>Canlı</th></tr></thead>
      <tbody>${v2Rows}</tbody>
    </table></div>
    ${no ? `<p class="note" style="margin-top:5px"><b>1A Çakışmasız Audit (${no.n_obs} OOS):</b> PB Skill <b class="up">${sg(no.pb_skill_pct, 2)}</b> · MAE ${sg(no.mae_skill_pct, 2)} · Hit %${nf(no.hit_pct, 1)} (HC %${nf(no.hc_hit_pct, 1)}) · IC ${sgp(no.rank_ic, 3)} · Net L/S <b class="up">${sgp(no.ls_net_bps, 1)} bps/ay</b> (Sharpe ${nf(no.ls_sharpe, 2)}).</p>` : ''}
    <p class="note" style="margin-top:3px"><b>Sınırlamalar:</b> ${esc(b2['1h'] && b2['1h'].cost_note || '')} · ${esc(b2['1m'] && b2['1m'].lgbm_note || '')} · ${esc(b2.lora_note || '')}</p>
    <div class="ai-pills">${regPills}</div>`;
  }

  // ---------------------------------------------------------------- single stock
  function loadPx(sym) {
    if (S.pxCache[sym]) return Promise.resolve(S.pxCache[sym]);
    return fetch('data/px/' + encodeURIComponent(sym) + '.tsv?v=' + new Date().toISOString().slice(0, 13))
      .then((r) => r.ok ? r.text() : '')
      .then((txt) => {
        const lines = txt.trim().split(/\r?\n/);
        if (lines.length < 2) return [];
        const out = [];
        for (let i = 1; i < lines.length; i++) {
          const p = lines[i].split('\t');
          const c = parseFloat(p[4]);
          if (p[0] && isFinite(c) && c > 0) out.push({ date: p[0], close: c });
        }
        S.pxCache[sym] = out;
        return out;
      }).catch(() => []);
  }

  function openStock(sym) {
    const c = S.d && S.d.stocks && S.d.stocks[sym];
    if (!c) { openOverview(); return; }
    S.sym = sym; save(); setHash(sym); renderPick();
    const M = $('#ai-main');
    if (!M) return;

    const kcard = (h) => {
      const o = c[h];
      if (!o) {
        return `<div class="ai-hc"><div class="hl"><span>${HLBL[h]}</span><span class="mu">—</span></div><div class="hp mu">—</div><div class="hs">${h === '1h' ? 'Bu hisse saatlik ilk ' + (S.d.n_stocks_hourly || 25) + ' likit evren dışında.' : 'Tahmin verisi yok.'}</div></div>`;
      }
      const ovBadge = (h === '1h' && o.is_overnight === 1) ? ' <span class="ai-badge ai-b-ov">Gece / Açılış Boşluğu</span>' : '';
      const tgt = o.target_ts || o.target_date || '';
      return `<div class="ai-hc">
        <div class="hl"><span>${HLBL[h]} · ${esc(tgt)}</span>${consBadge(o)}</div>
        <div class="hp ${tone(o.exp_pct)}">${nf(o.q50, 2)} <span style="font-size:12.5px">${sg(o.exp_pct, 2)}</span></div>
        <div class="hs">P10–P90: <b>${nf(o.q10, 2)} – ${nf(o.q90, 2)}</b> (Bant %${nf(o.width_pct, 1)})${ovBadge}</div>
      </div>`;
    };

    const wMap = S.d.weights || {};
    const allM = ['TFM3', 'C2', 'C3', 'LGBM', 'ENS'];
    const mRows = allM.map((mk) => {
      const isEns = mk === 'ENS';
      const lbl = isEns ? 'Ensemble (Kalibreli)' : (MLBL[mk] || mk);
      const col = MC[mk] || '#ccc';
      const cell = (h) => {
        const o = c[h];
        if (!o) return '<td class="r mu">—</td>';
        if (isEns) {
          return `<td class="r"><b>${nf(o.q50, 2)}</b> <span class="${tone(o.exp_pct)}">(${sg(o.exp_pct, 2)})</span><br><span class="mu" style="font-size:9.5px">${nf(o.q10, 2)}–${nf(o.q90, 2)}</span></td>`;
        }
        const mv = o.m && o.m[mk];
        if (!mv) return `<td class="r mu">${h === '1m' && mk === 'LGBM' ? 'Hariç (v2)' : '—'}</td>`;
        const anchorPx = (isN(o.q50) && isN(o.exp_pct) && o.exp_pct > -99) ? (o.q50 / (1 + o.exp_pct / 100)) : c.px;
        const ep = anchorPx > 0 ? (mv[1] / anchorPx - 1) * 100 : null;
        const w = wMap[h] && isN(wMap[h][mk]) ? ` · w=%${nf(wMap[h][mk] * 100, 0)}` : '';
        return `<td class="r">${nf(mv[1], 2)} <span class="${tone(ep)}">(${sg(ep, 2)})</span><br><span class="mu" style="font-size:9.5px">${nf(mv[0], 2)}–${nf(mv[2], 2)}${w}</span></td>`;
      };
      return `<tr${isEns ? ' style="background:#141414;border-top:1px solid #444"' : ''}><td><span style="display:inline-block;width:8px;height:8px;background:${col};margin-right:6px;border-radius:1px"></span><b>${esc(lbl)}</b></td>${cell('1h')}${cell('1d')}${cell('1m')}</tr>`;
    }).join('');

    M.innerHTML = `
      <div class="vc-hd">
        <span class="t">${esc(sym)}</span>
        <span>${esc(c.n)}</span>
        <span class="s">${esc(c.sec)} ${tierBadge(c.sec)} · Son: <b>${nf(c.px, 2)} TL</b> (${esc(c.asof || '')})</span>
        <span class="s" style="margin-left:auto"><a href="#analiz/DCF&dcf=${esc(sym)}">DCF →</a> · <a href="#analiz/VCR&vcr=${esc(sym)}">VCR →</a> · <a href="#analiz/FCST">FCST →</a></span>
      </div>
      <div class="ai-k3">${kcard('1h')}${kcard('1d')}${kcard('1m')}</div>
      <div class="pn"><h2><span class="n">AI 1</span>Fiyat Geçmişi &amp; 21 İş Günü Olasılıksal Yelpaze<span class="s">dinamik crosshair · P10–P90 / P25–P75 konisi</span></h2><div class="bd">
        <div class="ai-ctl">
          <div class="vc-seg" id="ai-rng">${[[30, '30G'], [90, '90G'], [180, '180G'], [252, '1Y']].map(([v, l]) => `<button data-r="${v}" aria-pressed="${S.range === v}">${l}</button>`).join('')}</div>
          <div style="display:flex;flex-wrap:wrap;gap:4px" id="ai-mtog">${['TFM3', 'C2', 'C3'].map((mk) => `<button class="ai-mchip" data-mk="${mk}" aria-pressed="${S.showM[mk] !== false}"><i style="background:${MC[mk]}"></i>${MLBL[mk]}</button>`).join('')}</div>
        </div>
        <div class="tt-chart" id="ai-fan-box" style="min-height:310px" aria-label="Fiyat ve olasılıksal tahmin yelpazesi"></div>
      </div></div>
      <div class="pn" style="margin-top:4px"><h2><span class="n">AI 2</span>Model Kırılımı &amp; Nedensel Ağırlıklar<span class="s">P50 (beklenen %) · altında P10–P90 ve aktif ensemble ağırlığı</span></h2><div class="bd">
        <div class="tw"><table class="tb ai-tb"><thead><tr><th>Model</th><th class="r">1 Saat (1S)</th><th class="r">1 Gün (1G)</th><th class="r">1 Ay (1A)</th></tr></thead><tbody>${mRows}</tbody></table></div>
      </div></div>
      <details class="nt" style="margin-top:4px"><summary>Yöntem, Doğrulama &amp; Sınırlamalar</summary><p class="note">
        <b>Sıkı Nedensellik:</b> ABD kapanışlı seriler (<code>TUR</code>, <code>SPY</code>, <code>EEM</code>, <code>VIX</code>, <code>TNX</code>, <code>HYG</code>, <code>EMB</code>) BIST 18:00 kapanışı sonrası kesinleştiği için +1 BIST iş günü kaydırılır. Repo makro verilerine yayın gecikmesi uygulanır (<code>eq_flow</code>/<code>cr_loans</code> +7g, <code>drv_card</code> +14g, EVDS aylık +35g). <code>fa_bist.txt</code> yalnızca evren seçimi (<code>in100</code>, sektör, piyasa değeri) için kullanılır; statik rasyolar özellik olarak girmez.<br>
        <b>Kalibrasyon &amp; Modeller:</b> Google TimesFM 3.0, Amazon Chronos-2 ve Amazon Chronos-3-Base (<code>clip_nonnegative=False</code> getiri modlarında) sıralı ve düşük RAM ile çalışır. <code>LightGBM Quantile v2</code> yalnızca 1S ve 1G'ye dahildir; 1A ufkunda aşırı öğrenme (-13% ila -22% PB) nedeniyle çıkarılmıştır. Belirsizlik bantları <b>Damped Asymmetric ACI</b> (1S'de gün içi/gece ayrı <b>Regime Damped ACI</b>) ile kalibre edilir. Sektör <b>Güven</b> rozetleri (Yüksek/Orta/Düşük) her gün sonu koşusunda v2 başlangıç skoru ile canlı 1A (w=1,0) ve 1G (w=0,35) performanslarının <b>Empirical Bayes</b> harmanlamasıyla otomatik güncellenir.<br>
        <b>İşlem Maliyeti &amp; LoRA Bulgusu:</b> 10 bps gidiş-dönüş maliyet dahil edildiğinde 1S tahminleri tek başına gün içi trade için maliyet üstü değildir. TimesFM 3.0 için hisse başı sıfırdan LoRA çalışmamıştır (val Δ=0); kovaryatlı Zero-Shot (+4,33% PB), tek değişkenli LoRA'nın (+1,86%) 2,3 katıdır. Yatırım tavsiyesi değildir.
      </p></details>`;

    let loadedHist = S.pxCache[sym] || null;
    const redraw = () => { if (S.sym === sym) drawFanChart(sym, c, loadedHist || []); };
    M.querySelectorAll('#ai-rng button').forEach((b) => {
      b.onclick = () => {
        S.range = +b.dataset.r; save();
        M.querySelectorAll('#ai-rng button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        redraw();
      };
    });
    M.querySelectorAll('#ai-mtog button').forEach((b) => {
      b.onclick = () => {
        const mk = b.dataset.mk;
        S.showM[mk] = !(S.showM[mk] !== false);
        b.setAttribute('aria-pressed', String(S.showM[mk]));
        redraw();
      };
    });
    watchResize(M, redraw);

    loadPx(sym).then((hist) => {
      if (S.sym !== sym) return;
      loadedHist = hist;
      drawFanChart(sym, c, hist);
    });
  }

  // ---------------------------------------------------------------- AI 1 (stock): native dynamic fan chart
  function drawFanChart(sym, c, hist) {
    const el = $('#ai-fan-box');
    if (!el) return;
    d3.select(el).selectAll('*').remove();

    const hSlice = (hist || []).slice(-S.range);
    const o1m = c['1m'];
    const o1d = c['1d'];
    const path = (o1m && Array.isArray(o1m.path) && o1m.path.length) ? o1m.path : [];
    if (!hSlice.length && !path.length) { el.innerHTML = '<div class="tt-empty">Yelpaze grafiği için fiyat verisi bulunamadı.</div>'; return; }

    const histPts = hSlice.map((p) => ({ d: parseD(p.date), y: p.close }));
    const anchor = histPts.length ? histPts[histPts.length - 1] : { d: parseD(c.asof || new Date().toISOString().slice(0, 10)), y: c.px };
    const fanPts = [{ d: anchor.d, q10: anchor.y, q50: anchor.y, q90: anchor.y }]
      .concat(path.map(([dt, q10, q50, q90]) => ({ d: parseD(dt), q10, q50, q90 })));

    // Native legend strip
    const lg = d3.select(el).append('div').attr('class', 'tt-legend');
    lg.append('span').style('--sw', COL_WH).text('Kapanış');
    lg.append('span').attr('class', 'dash').style('--sw', COL_AM).text('Ensemble P50');
    lg.append('span').style('--sw', 'rgba(255,160,40,0.45)').text('P10–P90 / P25–P75');
    if (o1d) lg.append('span').style('--sw', COL_UP).text('1G P50');
    ['TFM3', 'C2', 'C3'].forEach((mk) => {
      if (S.showM[mk] !== false && o1m && o1m.m && o1m.m[mk]) lg.append('span').style('--sw', MC[mk]).text(MLBL[mk]);
    });

    const W = Math.max(320, el.clientWidth || 760);
    const H = 290;
    const m = { t: 10, r: 64, b: 24, l: 10 };
    const iw = W - m.l - m.r, ih = H - m.t - m.b;

    const allDates = histPts.map((p) => p.d).concat(fanPts.map((p) => p.d));
    const allY = histPts.map((p) => p.y).concat(fanPts.flatMap((p) => [p.q10, p.q90]));
    if (o1m && o1m.m) Object.entries(o1m.m).forEach(([mk, arr]) => { if (S.showM[mk] !== false && isN(arr[1])) allY.push(arr[1]); });
    const yLo = d3.min(allY), yHi = d3.max(allY);
    const yPad = Math.max(0.5, (yHi - yLo) * 0.08);

    const x = d3.scaleUtc().domain([d3.min(allDates), d3.max(allDates)]).range([m.l, m.l + iw]);
    const y = d3.scaleLinear().domain([yLo - yPad, yHi + yPad]).nice().range([m.t + ih, m.t]);
    const span = x.domain()[1] - x.domain()[0];
    const xFmt = span > 110 * 864e5 ? mShortTR : dShortTR;
    const nx = Math.max(3, Math.min(8, Math.floor(iw / 82)));
    const yFmt = (v) => nf(v, v >= 100 ? 0 : 1);

    const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', sym + ' fiyat ve tahmin yelpazesi');
    // Subtle forecast zone backdrop
    const xNow = x(anchor.d);
    if (fanPts.length > 1) {
      svg.append('rect').attr('x', xNow).attr('y', m.t).attr('width', Math.max(0, m.l + iw - xNow)).attr('height', ih).style('fill', 'rgba(255,160,40,0.035)');
    }
    svg.append('g').attr('class', 'grid').attr('transform', `translate(${m.l + iw},0)`).call(d3.axisRight(y).ticks(6).tickSize(-iw).tickFormat(''));
    svg.append('g').attr('class', 'axis').attr('transform', `translate(${m.l + iw},0)`).call(d3.axisRight(y).ticks(6).tickFormat(yFmt).tickSizeOuter(0));
    svg.append('g').attr('class', 'axis').attr('transform', `translate(0,${m.t + ih})`).call(d3.axisBottom(x).ticks(nx).tickFormat(xFmt).tickSizeOuter(0));

    // Today divider & subtle anchor label
    svg.append('line').attr('x1', xNow).attr('x2', xNow).attr('y1', m.t).attr('y2', m.t + ih).style('stroke', '#555').style('stroke-dasharray', '3 3');
    svg.append('text').attr('x', xNow - 4).attr('y', m.t + 10).attr('text-anchor', 'end').style('fill', '#888').style('font-size', '9.5px').text('Bugün');

    const anim = TT.anim && TT.motion();
    // Historical close area + crisp white line
    if (histPts.length > 1) {
      const ar = d3.area().x((p) => x(p.d)).y0(m.t + ih).y1((p) => y(p.y));
      svg.append('path').datum(histPts).attr('d', ar).style('fill', COL_WH).style('opacity', 0.04);
      const hp = svg.append('path').datum(histPts).attr('d', d3.line().x((p) => x(p.d)).y((p) => y(p.y)))
        .style('fill', 'none').style('stroke', COL_WH).style('stroke-width', 1.8);
      if (anim) {
        const len = hp.node().getTotalLength();
        hp.style('stroke-dasharray', len + ' ' + len).style('stroke-dashoffset', len).transition().duration(650).ease(d3.easeCubicOut).style('stroke-dashoffset', 0).on('end', function () { d3.select(this).style('stroke-dasharray', null); });
      }
    }

    // Fan cones: outer P10-P90 + inner P25-P75 + P50 trajectory
    if (fanPts.length > 1) {
      const outer = d3.area().x((p) => x(p.d)).y0((p) => y(p.q10)).y1((p) => y(p.q90));
      const inner = d3.area().x((p) => x(p.d)).y0((p) => y((p.q50 + p.q10) / 2)).y1((p) => y((p.q50 + p.q90) / 2));
      svg.append('path').datum(fanPts).attr('d', outer).style('fill', COL_AM).style('fill-opacity', 0.16);
      svg.append('path').datum(fanPts).attr('d', inner).style('fill', COL_AM).style('fill-opacity', 0.16);
      svg.append('path').datum(fanPts).attr('d', d3.line().x((p) => x(p.d)).y((p) => y(p.q90))).style('fill', 'none').style('stroke', COL_AM).style('stroke-opacity', 0.5).style('stroke-width', 0.9).style('stroke-dasharray', '3 3');
      svg.append('path').datum(fanPts).attr('d', d3.line().x((p) => x(p.d)).y((p) => y(p.q10))).style('fill', 'none').style('stroke', COL_AM).style('stroke-opacity', 0.5).style('stroke-width', 0.9).style('stroke-dasharray', '3 3');
      svg.append('path').datum(fanPts).attr('d', d3.line().x((p) => x(p.d)).y((p) => y(p.q50))).style('fill', 'none').style('stroke', COL_AM).style('stroke-width', 2.2).style('stroke-dasharray', '5 3');
      svg.append('g').selectAll('circle').data(fanPts.slice(1)).join('circle')
        .attr('cx', (p) => x(p.d)).attr('cy', (p) => y(p.q50)).attr('r', 2.6).style('fill', COL_AM).style('stroke', '#000').style('stroke-width', 0.7);

      const endPt = fanPts[fanPts.length - 1];
      const xe = x(endPt.d);
      // Individual model P50 dots at +21G
      if (o1m && o1m.m) {
        const activeM = ['TFM3', 'C2', 'C3'].filter((mk) => S.showM[mk] !== false && o1m.m[mk] && isN(o1m.m[mk][1]));
        activeM.forEach((mk, idx) => {
          const ox = xe - ((activeM.length - 1) * 4) + idx * 8;
          svg.append('circle').attr('cx', ox).attr('cy', y(o1m.m[mk][1])).attr('r', 3.8).style('fill', MC[mk]).style('stroke', '#000').style('stroke-width', 1);
        });
      }
      // Subtle inline P90 / P10 end values if space permits
      svg.append('text').attr('x', xe - 4).attr('y', y(endPt.q90) - 5).attr('text-anchor', 'end').style('fill', COL_AM).style('font-size', '9.5px').style('opacity', 0.85).text('P90 ' + nf(endPt.q90, 1));
      svg.append('text').attr('x', xe - 4).attr('y', y(endPt.q10) + 12).attr('text-anchor', 'end').style('fill', COL_AM).style('font-size', '9.5px').style('opacity', 0.85).text('P10 ' + nf(endPt.q10, 1));

      // Native right-axis price pill for Ensemble P50 target (just like TT.candles)
      const pCol = endPt.q50 >= anchor.y ? COL_UP : COL_DN;
      const tag = svg.append('g').attr('transform', `translate(${m.l + iw},${y(endPt.q50)})`);
      tag.append('rect').attr('x', 0).attr('y', -8).attr('width', m.r - 2).attr('height', 16).style('fill', pCol);
      tag.append('text').attr('x', 4).attr('y', 3.5).style('font-size', '9.5px').style('fill', '#000').style('font-weight', 700).text(nf(endPt.q50, 2));
    }

    // 1D marker
    if (o1d && isN(o1d.q50) && o1d.target_date) {
      svg.append('circle').attr('cx', x(parseD(o1d.target_date))).attr('cy', y(o1d.q50)).attr('r', 3.2).style('fill', COL_UP).style('stroke', '#000').style('stroke-width', 0.8);
    }

    // Dynamic crosshair + hover indicators + tooltip
    const vLine = svg.append('line').attr('y1', m.t).attr('y2', m.t + ih).style('stroke', COL_AM).style('stroke-opacity', 0.55).style('display', 'none');
    const hLine = svg.append('line').attr('x1', m.l).attr('x2', m.l + iw).style('stroke', COL_AM).style('stroke-opacity', 0.35).style('stroke-dasharray', '3 3').style('display', 'none');
    const pDot = svg.append('circle').attr('r', 4.2).style('fill', COL_WH).style('stroke', COL_AM).style('stroke-width', 1.6).style('display', 'none');
    const d90 = svg.append('circle').attr('r', 3.6).style('fill', COL_AM).style('stroke', '#000').style('stroke-width', 1).style('display', 'none');
    const d50 = svg.append('circle').attr('r', 4.2).style('fill', '#fff').style('stroke', COL_AM).style('stroke-width', 1.6).style('display', 'none');
    const d10 = svg.append('circle').attr('r', 3.6).style('fill', COL_AM).style('stroke', '#000').style('stroke-width', 1).style('display', 'none');
    const tip = d3.select(el).append('div').attr('class', 'tt-tip').style('display', 'none');

    const interpFan = (t) => {
      if (fanPts.length < 2) return null;
      // Snap to nearest knot if within 1.5 days
      for (let i = 1; i < fanPts.length; i++) {
        if (Math.abs(+fanPts[i].d - t) < 1.5 * 864e5) return { d: fanPts[i].d, q10: fanPts[i].q10, q50: fanPts[i].q50, q90: fanPts[i].q90, knot: i };
      }
      for (let i = 0; i < fanPts.length - 1; i++) {
        const a = fanPts[i], b = fanPts[i + 1];
        if (t >= +a.d && t <= +b.d) {
          const u = (+b.d === +a.d) ? 0 : (t - +a.d) / (+b.d - +a.d);
          return { d: new Date(t), q10: a.q10 + (b.q10 - a.q10) * u, q50: a.q50 + (b.q50 - a.q50) * u, q90: a.q90 + (b.q90 - a.q90) * u, knot: i === fanPts.length - 2 && u > 0.7 ? fanPts.length - 1 : -1 };
        }
      }
      const last = fanPts[fanPts.length - 1];
      return { d: last.d, q10: last.q10, q50: last.q50, q90: last.q90, knot: fanPts.length - 1 };
    };

    const pctFromAnchor = (v) => anchor.y > 0 ? (v / anchor.y - 1) * 100 : null;
    const hTimes = histPts.map((p) => +p.d);

    svg.append('rect').attr('x', m.l).attr('y', m.t).attr('width', iw).attr('height', ih)
      .style('fill', 'transparent').style('cursor', 'crosshair')
      .on('pointermove', (ev) => {
        const [px, py] = d3.pointer(ev);
        const [ex, ey] = d3.pointer(ev, el);
        const t = +x.invert(px);
        hLine.style('display', null).attr('y1', py).attr('y2', py);

        if (t <= +anchor.d || fanPts.length < 2) {
          if (!histPts.length) return;
          const idx = Math.max(0, Math.min(histPts.length - 1, d3.bisectCenter(hTimes, t)));
          const pt = histPts[idx];
          const prev = idx > 0 ? histPts[idx - 1] : null;
          const chg = prev ? (pt.y / prev.y - 1) * 100 : null;
          const toNow = pctFromAnchor(pt.y);
          const cx = x(pt.d);
          vLine.style('display', null).attr('x1', cx).attr('x2', cx);
          pDot.style('display', null).attr('cx', cx).attr('cy', y(pt.y));
          d90.style('display', 'none'); d50.style('display', 'none'); d10.style('display', 'none');
          tip.html(`
            <div class="tt-tip-d">${dtTR(pt.d)} · Gerçekleşen</div>
            <div class="ai-tip-r"><span class="k">Kapanış</span><b>${nf(pt.y, 2)} TL</b></div>
            ${isN(chg) ? `<div class="ai-tip-r"><span class="k">Günlük</span><span class="${tone(chg)}">${sg(chg, 2)}</span></div>` : ''}
            <div class="ai-tip-r"><span class="k">Bugüne göre</span><span class="${tone(toNow)}">${sg(toNow, 2)}</span></div>`);
          placeTip(tip, el, cx, ey, 14);
        } else {
          const f = interpFan(t); if (!f) return;
          const cx = x(f.d);
          const bd = Math.max(1, bizDaysBetween(anchor.d, f.d));
          const p50r = pctFromAnchor(f.q50), p90r = pctFromAnchor(f.q90), p10r = pctFromAnchor(f.q10);
          const bw = anchor.y > 0 ? ((f.q90 - f.q10) / anchor.y) * 100 : null;
          vLine.style('display', null).attr('x1', cx).attr('x2', cx);
          pDot.style('display', 'none');
          d90.style('display', null).attr('cx', cx).attr('cy', y(f.q90));
          d50.style('display', null).attr('cx', cx).attr('cy', y(f.q50));
          d10.style('display', null).attr('cx', cx).attr('cy', y(f.q10));
          let extra = '';
          if (o1d && bd <= 2) {
            extra += `<div class="ai-tip-sep"></div><div class="ai-tip-r"><span class="k">1G Ensemble</span><b class="${tone(o1d.exp_pct)}">${nf(o1d.q50, 2)} (${sg(o1d.exp_pct, 2)})</b></div>`;
          }
          if (o1m && o1m.m && f.knot === fanPts.length - 1) {
            extra += '<div class="ai-tip-sep"></div>';
            ['TFM3', 'C2', 'C3'].forEach((mk) => {
              if (S.showM[mk] !== false && o1m.m[mk] && isN(o1m.m[mk][1])) {
                const mv = o1m.m[mk][1];
                const mr = pctFromAnchor(mv);
                extra += `<div class="ai-tip-r"><span style="color:${MC[mk]}">● ${MLBL[mk]}</span><span class="${tone(mr)}">${nf(mv, 2)} (${sg(mr, 1)})</span></div>`;
              }
            });
          }
          tip.html(`
            <div class="tt-tip-d">${dtTR(f.d)} · +${bd} iş günü</div>
            <div class="ai-tip-r"><span class="k">Ensemble P50</span><b class="${tone(p50r)}">${nf(f.q50, 2)} (${sg(p50r, 2)})</b></div>
            <div class="ai-tip-r"><span class="k">P90 (Üst %10)</span><span class="${tone(p90r)}">${nf(f.q90, 2)} (${sg(p90r, 1)})</span></div>
            <div class="ai-tip-r"><span class="k">P10 (Alt %10)</span><span class="${tone(p10r)}">${nf(f.q10, 2)} (${sg(p10r, 1)})</span></div>
            <div class="ai-tip-r"><span class="k">Bant Genişliği</span><span>%${nf(bw, 1)}</span></div>${extra}`);
          placeTip(tip, el, cx, ey, 14);
        }
      })
      .on('pointerleave', () => {
        vLine.style('display', 'none'); hLine.style('display', 'none');
        pDot.style('display', 'none'); d90.style('display', 'none'); d50.style('display', 'none'); d10.style('display', 'none');
        tip.style('display', 'none');
      });
  }
})();
