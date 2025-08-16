(function(){
  // Solo controla secciones dentro de <main>, no los botones del nav
  const sections = Array.from(document.querySelectorAll('main [data-view]'));
  const navButtons = Array.from(document.querySelectorAll('nav [data-view]'));
  function show(id){
    for (const s of sections){ s.style.display = (s.getAttribute('data-view')===id)?'':'none'; }
    for (const b of navButtons){ b.classList.toggle('active', b.getAttribute('data-view')===id); }
  }
  navButtons.forEach(btn=>{
    btn.addEventListener('click', ()=> show(btn.getAttribute('data-view')));
  });
  show('home');

  // i18n (simple stub)
  const dict = {
    es: { home:'Inicio', wallet:'Billetera', miner:'Minería 5470', qnn:'QNN', mpc:'MPC', mev:'Anti‑MEV', studio:'Studio', settings:'Ajustes', chat:'Chat 32‑NN', updates:'Comprobando actualizaciones…', check:'Comprobar', install:'Instalar ahora', site:'Sitio' },
    en: { home:'Home', wallet:'Wallet', miner:'Mining 5470', qnn:'QNN', mpc:'MPC', mev:'Anti‑MEV', studio:'Studio', settings:'Settings', chat:'Chat 32‑NN', updates:'Checking updates…', check:'Check', install:'Install now', site:'Website' },
  };
  function applyLang(lang){
    const t = dict[lang] || dict.es;
    const byId = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; };
    byId('navHome', t.home); byId('navWallet', t.wallet); byId('navMiner', t.miner); byId('navQNN', t.qnn); byId('navMPC', t.mpc); byId('navMEV', t.mev); byId('navChat', t.chat); byId('navStudio', t.studio); byId('navSettings', t.settings);
    const uStatus = document.getElementById('uStatus'); if (uStatus) uStatus.textContent = t.updates;
    const uCheck = document.getElementById('uCheck'); if (uCheck) uCheck.textContent = t.check;
    const uInstall = document.getElementById('uInstall'); if (uInstall) uInstall.textContent = t.install;
    const site = document.getElementById('site'); if (site) site.textContent = t.site;
  }
  const langSel = document.getElementById('lang');
  if (langSel) {
    applyLang(langSel.value || 'es');
    langSel.addEventListener('change', ()=> applyLang(langSel.value));
  }

  // Safe mode
  const safeBtn = document.getElementById('safe');
  const safeHint = document.getElementById('safeHint');
  window.HOST?.onInfo?.((info)=>{ if (info?.safeMode) safeHint.textContent = '(Modo seguro activo)'; });
  safeBtn?.addEventListener('click', ()=>{
    // Reinicia con --safe (en dev puedes cerrar y ejecutar con flag)
    alert('Cierra la app y arráncala con el flag --safe para modo seguro.');
  });

  // Miner stubs
  const mStart = document.getElementById('mStart');
  const mStop = document.getElementById('mStop');
  const mStat = document.getElementById('mStat');
  let mining = false; let h=0;
  let t=null;
  function tick(){ h+=Math.random()*0.5; mStat.textContent = `Hashrate: ${h.toFixed(2)} H/s`; }
  mStart?.addEventListener('click', ()=>{ if (mining) return; mining=true; mStat.textContent='Iniciando…'; t=setInterval(tick, 1000); });
  mStop?.addEventListener('click', ()=>{ mining=false; clearInterval(t); t=null; mStat.textContent='Detenido'; });

  // Wallet: generar y guardar
  const wGen = document.getElementById('wGen');
  const wSave = document.getElementById('wSave');
  const wOut = document.getElementById('wOut');
  let wData = null;
  wGen?.addEventListener('click', async ()=>{
    wOut.textContent = 'Generando…';
    const res = await window.HOST?.wallet?.generate?.();
    if (res?.error) { wOut.textContent = `Error: ${res.error}`; wSave.disabled = true; return; }
    wData = res;
  const lines = [];
  lines.push(`Private Key: ${res.privateKey}`);
  if (res.address) lines.unshift(`Address: ${res.address}`);
  if (res.mnemonic) lines.push(`Mnemonic: ${res.mnemonic}`);
  if (res.note) lines.push(`Nota: ${res.note}`);
  wOut.textContent = lines.join('\n');
    wSave.disabled = false;
  });
  wSave?.addEventListener('click', async ()=>{
    if (!wData) return;
    const out = await window.HOST?.wallet?.save?.(wData);
    if (out?.error) { alert('Error al guardar: ' + out.error); return; }
    if (!out?.canceled) { alert('Guardado en: ' + out.path); }
  });
})();
