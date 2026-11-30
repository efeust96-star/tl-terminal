// Navigation for the single TCMB page: function bar, deep links (#tcmb/CBLQ), command line and [ ] keys.
(function () {
  const PAGE = 'tcmb';
  let cur = null;
  const fns = () => Array.from(document.querySelectorAll('#' + PAGE + ' > .fnbar button[data-fn]')).map((b) => b.dataset.fn);
  const ALIAS = { TCMB: 'CBLQ', CBRT: 'CBLQ', LIQ: 'CBLQ', LIKIT: 'CBLQ', ABS: 'CBBS', BS: 'CBBS', RES: 'CBRS', NIR: 'CBRS', RESERVES: 'CBRS', SWAP: 'CBRS' };
  function setFn(fn) {
    if (!fns().includes(fn)) fn = fns()[0];
    cur = fn;
    const sec = document.getElementById(PAGE);
    sec.querySelectorAll(':scope > .fsub').forEach((s) => { s.hidden = s.dataset.fn !== fn; });
    sec.querySelectorAll(':scope > .fnbar button[data-fn]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.fn === fn)));
    try { history.replaceState(null, '', '#' + PAGE + '/' + fn); localStorage.setItem('tlft-cb-fn', fn); } catch (e) { /* file:// or storage blocked */ }
    const sub = sec.querySelector(':scope > .fsub[data-fn="' + fn + '"]');
    if (sub && TT.motion()) sub.querySelectorAll('.pn').forEach((p, i) => { p.classList.remove('enter'); void p.offsetWidth; p.style.animationDelay = (i * 50) + 'ms'; p.classList.add('enter'); });
    TT.anim = true; if (window.TTrun) window.TTrun(); TT.anim = false;
    return true;
  }
  function step(d) { const f = fns(); setFn(f[(f.indexOf(cur) + d + f.length) % f.length]); }
  function go(text) {
    const v = String(text || '').trim().toUpperCase().replace(/\s*<?GO>?$/, '');
    const fn = fns().includes(v) ? v : ALIAS[v];
    if (!fn) return false; setFn(fn); return true;
  }
  window.FIfn = setFn; window.TTgo = go;
  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.fnbar button[data-fn]').forEach((b) => b.addEventListener('click', () => setFn(b.dataset.fn)));
    const cmd = document.getElementById('cmd');
    if (cmd) cmd.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { cmd.value = ''; cmd.blur(); return; }
      if (e.key !== 'Enter') return;
      if (go(cmd.value)) { cmd.value = ''; cmd.classList.remove('bad'); cmd.blur(); } else cmd.classList.add('bad');
    });
    document.addEventListener('keydown', (e) => {
      if (e.target && /input|textarea|select/i.test(e.target.tagName)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === ']' || e.key === '.') return step(1);
      if (e.key === '[' || e.key === ',') return step(-1);
      if (e.key === '/' && cmd) { e.preventDefault(); cmd.focus(); }
    });
    const h = (location.hash || '').slice(1).split('/');
    let saved = null; try { saved = localStorage.getItem('tlft-cb-fn'); } catch (e) { /* ignore */ }
    setFn((h[1] || ALIAS[(h[0] || '').toUpperCase()] || saved || 'CBLQ').toUpperCase());
  });
})();
