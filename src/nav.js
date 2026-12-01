// Navigation: page tabs, function bars, deep links (#page/FUNCTION), command line and keys (1–5 pages, [ ] functions, / command line).
(function () {
  const PAGES = ['tcmb', 'macro', 'ext', 'fin', 'real'];
  const KEYS = { '1': 'tcmb', '2': 'macro', '3': 'ext', '4': 'fin', '5': 'real' };
  const ALIAS = { TCMB: ['tcmb', 'CBLQ'], CBRT: ['tcmb', 'CBLQ'], LIQ: ['tcmb', 'CBLQ'], LIKIT: ['tcmb', 'CBLQ'], ABS: ['tcmb', 'CBBS'], RES: ['tcmb', 'CBRS'], NIR: ['tcmb', 'CBRS'], SWAP: ['tcmb', 'CBRS'],
    MACRO: ['macro', 'GDP'], ECO: ['macro', 'GDP'], GDP: ['macro', 'GDP'], GROWTH: ['macro', 'GDP'], BUYUME: ['macro', 'GDP'], JOBS: ['macro', 'LAB'], ISTIHDAM: ['macro', 'LAB'], UNEMP: ['macro', 'LAB'], BUDGET: ['macro', 'FIS'], BUTCE: ['macro', 'FIS'], GRW: ['macro', 'GDP'], ICBORC: ['macro', 'DEBT'], OZEL: ['macro', 'PRV'], CLI2: ['macro', 'CLI'], ONCU: ['macro', 'CLI'], MALIYE: ['macro', 'FIS'],
    BOP: ['ext', 'BOP'], CA: ['ext', 'BOP'], CARI: ['ext', 'BOP'], ODEMELER: ['ext', 'BOP'], FINANCE: ['ext', 'BOP'], FINANSMAN: ['ext', 'BOP'], TRADE: ['ext', 'TRD'], TICARET: ['ext', 'TRD'], TURIZM: ['ext', 'TOU'], TOURISM: ['ext', 'TOU'], TOUR: ['ext', 'TOU'], GOLD: ['ext', 'TRD'], ALTIN: ['ext', 'TRD'], YDY: ['ext', 'FDI'], DY: ['ext', 'FDI'], CAB: ['ext', 'BOP'], FIN: ['ext', 'BOP'], PRT: ['ext', 'IIP'], PORTFOLIO: ['ext', 'IIP'], PORTFOY: ['ext', 'IIP'], EUROBOND: ['ext', 'BOP'], RESERVES: ['ext', 'RES'], REZERV: ['ext', 'RES'], EXTDEBT: ['ext', 'EXD'], DISBORC: ['ext', 'EXD'], UYP: ['ext', 'IIP'],
    MONEY: ['fin', 'MNY'], PARA: ['fin', 'MNY'], M2: ['fin', 'MNY'], M3: ['fin', 'MNY'], BANK: ['fin', 'MNY'], BANKA: ['fin', 'MNY'], KKM: ['fin', 'MNY'], DEPOSIT: ['fin', 'MNY'], MEVDUAT: ['fin', 'MNY'], WEEKLY: ['fin', 'WKLY'], HAFTALIK: ['fin', 'WKLY'], CREDIT: ['fin', 'WKLY'], KREDI: ['fin', 'WKLY'], LOANS: ['fin', 'WKLY'], NPL: ['fin', 'WKLY'], DOLAR: ['fin', 'WKLY'], MENKUL: ['fin', 'SEC'], BONDS: ['fin', 'SEC'], DIBS: ['fin', 'SEC'], HOTMONEY: ['fin', 'SEC'], NBF: ['fin', 'NBFI'], SIGORTA: ['fin', 'NBFI'], RATES: ['fin', 'RATE'], FAIZ: ['fin', 'RATE'], INT: ['fin', 'RATE'], RR: ['fin', 'RRQ'], ZK: ['fin', 'RRQ'], FA: ['fin', 'FINA'], FINHES: ['fin', 'FINA'], KART: ['fin', 'CARD'], CARDS: ['fin', 'CARD'], FIN4: ['fin', 'MNY'],
    REAL: ['real', 'ACT'], REEL: ['real', 'ACT'], IP: ['real', 'ACT'], SANAYI: ['real', 'ACT'], URETIM: ['real', 'ACT'], ELEKTRIK: ['real', 'ACT'], POWER: ['real', 'ACT'], OTO: ['real', 'ACT'], AUTO: ['real', 'ACT'], CAPU: ['real', 'KKO'], KAPASITE: ['real', 'KKO'], HOUSING: ['real', 'HOUS'], KONUT: ['real', 'HOUS'], INSAAT: ['real', 'HOUS'], RUHSAT: ['real', 'HOUS'], BILANCO: ['real', 'BS25'], SEKTOR: ['real', 'BS25'], FIRMS: ['real', 'BS25'], FXPOS: ['real', 'FXP'], VERIMLILIK: ['real', 'PRDV'], PROD: ['real', 'PRDV'],
    ANALITIK: ['tcmb', 'ANB'], AB: ['tcmb', 'ANB'], MARKET: ['tcmb', 'MKT'], PIYASA: ['tcmb', 'MKT'], TLREF: ['tcmb', 'MKT'], SWAP: ['tcmb', 'MKT'], BIST: ['tcmb', 'MKT'], REPO: ['tcmb', 'MKT'], VAZIYET: ['tcmb', 'WVZ'], NIR: ['tcmb', 'WVZ'], ALTIN: ['tcmb', 'WVZ'], GOLD: ['tcmb', 'WVZ'], MBBS: ['tcmb', 'MBS'], BILANCOTCMB: ['tcmb', 'MBS'] };
  let cur = 'tcmb';
  const fnOf = {}; try { Object.assign(fnOf, JSON.parse(localStorage.getItem('tlft-fns2') || '{}')); } catch (e) { /* storage blocked */ }
  const fnsIn = (page) => Array.from(document.querySelectorAll('#' + page + ' > .fnbar button[data-fn]')).map((b) => b.dataset.fn);
  const save = () => { try { localStorage.setItem('tlft-fns2', JSON.stringify(fnOf)); localStorage.setItem('tlft-page', cur); } catch (e) { /* ignore */ } };
  function render(root) {
    if (root && TT.motion()) root.querySelectorAll('.pn').forEach((p, i) => { if (p.offsetParent === null) return; p.classList.remove('enter'); void p.offsetWidth; p.style.animationDelay = (i * 50) + 'ms'; p.classList.add('enter'); });
    TT.anim = true; if (window.TTrun) window.TTrun(); TT.anim = false;
  }
  function show(page, fn) {
    if (!PAGES.includes(page)) page = 'tcmb';
    cur = page; const fns = fnsIn(page);
    if (fn && fns.includes(fn)) fnOf[page] = fn; if (!fns.includes(fnOf[page])) fnOf[page] = fns[0];
    document.querySelectorAll('section.page').forEach((s) => { s.hidden = s.id !== page; });
    document.querySelectorAll('.tabs button[data-tab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === page)));
    const sec = document.getElementById(page);
    sec.querySelectorAll(':scope > .fsub').forEach((s) => { s.hidden = s.dataset.fn !== fnOf[page]; });
    sec.querySelectorAll(':scope > .fnbar button[data-fn]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.fn === fnOf[page])));
    try { history.replaceState(null, '', '#' + page + '/' + fnOf[page]); } catch (e) { /* file:// */ }
    save(); render(sec);
  }
  const setFn = (fn) => { show(cur, fn); return true; };
  function step(d) { const f = fnsIn(cur); show(cur, f[(f.indexOf(fnOf[cur]) + d + f.length) % f.length]); }
  function go(text) {
    const v = String(text || '').trim().toUpperCase().replace(/\s*<?GO>?$/, '');
    let t = ALIAS[v]; if (!t) for (const p of PAGES) if (fnsIn(p).includes(v)) { t = [p, v]; break; }
    if (!t) return false; show(t[0], t[1]); return true;
  }
  window.FIfn = setFn; window.TTshow = show; window.TTgo = go;
  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.tabs button[data-tab]').forEach((b) => b.addEventListener('click', () => show(b.dataset.tab)));
    document.querySelectorAll('.fnbar button[data-fn]').forEach((b) => b.addEventListener('click', () => { const pg = b.closest('section.page').id; show(pg, b.dataset.fn); }));
    const cmd = document.getElementById('cmd');
    if (cmd) cmd.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { cmd.value = ''; cmd.blur(); return; }
      if (e.key !== 'Enter') return;
      if (go(cmd.value)) { cmd.value = ''; cmd.classList.remove('bad'); cmd.blur(); } else cmd.classList.add('bad');
    });
    document.addEventListener('keydown', (e) => {
      if (e.target && /input|textarea|select/i.test(e.target.tagName)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (KEYS[e.key]) return show(KEYS[e.key]);
      if (e.key === ']' || e.key === '.') return step(1);
      if (e.key === '[' || e.key === ',') return step(-1);
      if (e.key === '/' && cmd) { e.preventDefault(); cmd.focus(); }
    });
    const h = (location.hash || '').slice(1).split('/');
    let saved = null; try { saved = localStorage.getItem('tlft-page'); } catch (e) { /* ignore */ }
    if (h[0] && PAGES.includes(h[0])) show(h[0], h[1] && h[1].toUpperCase());
    else if (h[0] && go(h[0])) { /* alias */ } else show(saved || 'tcmb');
  });
})();
