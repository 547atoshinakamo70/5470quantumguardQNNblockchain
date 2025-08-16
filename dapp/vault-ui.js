(function(){
  const $ = (id) => document.getElementById(id);
  const pass = $('vault-pass');
  const st = $('vault-status');
  const list = $('acc-list');

  function renderList(items){
    list.innerHTML = '';
    (items||[]).forEach(a => {
      const li = document.createElement('li');
      li.className = 'card';
      li.style.padding = '12px';
      li.innerHTML = `<div class="muted">${a.label||'-'} (${a.chain||'evm'})</div><div class="mono">${a.address||'-'}</div>`;
      list.appendChild(li);
    });
  }
  async function refresh(){
    try{
      const s = await window.HOST?.vault?.status?.();
      st.textContent = s?.unlocked? `Unlocked (${s.walletCount} accounts)` : 'Locked';
      if (s?.unlocked){
        const { wallets } = await window.HOST?.vault?.list?.() || { wallets: [] };
        renderList(wallets);
      } else {
        renderList([]);
      }
    }catch(e){ console.warn(e); }
  }

  $('vault-create')?.addEventListener('click', async ()=>{
    const p = pass.value || '';
    const r = await window.HOST?.vault?.create?.(p);
    if (r?.error) alert(r.error); else refresh();
  });
  $('vault-unlock')?.addEventListener('click', async ()=>{
    const p = pass.value || '';
    const r = await window.HOST?.vault?.unlock?.(p);
    if (r?.error) alert(r.error); else refresh();
  });
  $('vault-lock')?.addEventListener('click', async ()=>{
    const r = await window.HOST?.vault?.lock?.(); if (r?.error) alert(r.error); refresh();
  });
  $('vault-export')?.addEventListener('click', async ()=>{
    const r = await window.HOST?.vault?.export?.(); if (r?.error) alert(r.error);
  });
  $('acc-add')?.addEventListener('click', async ()=>{
    const payload = {
      label: $('acc-label').value || undefined,
      mnemonic: $('acc-mnemonic').value || undefined,
      privKey: $('acc-pk').value || undefined,
      index: parseInt($('acc-index').value||'0',10)
    };
    const r = await window.HOST?.vault?.addAccount?.(payload);
    if (r?.error) alert(r.error); else refresh();
  });

  refresh();
})();
