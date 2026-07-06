function showToast(msg){
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._timer);
  t._timer = setTimeout(()=>t.classList.remove('show'), 2600);
}
function fmtPrice(p){
  const n = Number(p);
  return isNaN(n) ? p : '$' + n.toLocaleString();
}
function escapeHtml(str){
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

const params = new URLSearchParams(window.location.search);
const shopId = params.get('id');
const token = params.get('token');
const content = document.getElementById('content');

const STATUS_LABEL = {
  pending: { text: 'Pending review', color: 'var(--amber)' },
  approved: { text: 'Live', color: 'var(--teal)' },
  rejected: { text: 'Not approved', color: 'var(--brick)' }
};

async function init(){
  if(!shopId || !token){
    content.innerHTML = `<div class="form-card"><h2 style="color:var(--teal);">Missing dashboard link</h2><p class="hint">Use the exact link you saved when you created your shop.</p></div>`;
    return;
  }
  try{
    const res = await fetch(`/api/shops/${shopId}/manage?token=${encodeURIComponent(token)}`);
    if(!res.ok){
      content.innerHTML = `<div class="form-card"><h2 style="color:var(--teal);">Can't open this shop</h2><p class="hint">Your link may be incorrect or expired.</p></div>`;
      return;
    }
    const data = await res.json();
    render(data.shop, data.products);
  }catch(e){
    content.innerHTML = `<div class="form-card"><p class="hint">Could not reach the server.</p></div>`;
  }
}

function render(shop, products){
  const status = STATUS_LABEL[shop.status] || STATUS_LABEL.pending;
  content.innerHTML = `
    <div class="form-card">
      <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:4px;">
        <h2 style="color:var(--teal); font-size:20px; margin:0;">${escapeHtml(shop.name)}</h2>
        <span style="font-size:11.5px; font-weight:700; color:${status.color}; background:var(--sand); padding:4px 10px; border-radius:100px;">${status.text}</span>
      </div>
      <p class="hint">${escapeHtml(shop.category)} · ${escapeHtml(shop.location||'Bosaso')} · ${escapeHtml(shop.phone)}</p>
      ${shop.status === 'pending' ? '<p class="hint" style="margin-top:10px;">Your shop is waiting for admin review. You can still add items now — they\'ll appear once approved.</p>' : ''}
    </div>

    <div class="form-card" style="margin-top:16px;">
      <h2 style="color:var(--teal); font-size:16.5px; margin-top:0; margin-bottom:14px;">Add an item</h2>
      <div class="field">
        <label>Item name</label>
        <input id="prodName" type="text" placeholder="e.g. Rice 25kg">
      </div>
      <div class="field">
        <label>Price (USD)</label>
        <input id="prodPrice" type="text" inputmode="decimal" placeholder="e.g. 18">
      </div>
      <button class="btn full" id="addProdBtn">Add item</button>
    </div>

    <div class="form-card" style="margin-top:16px;">
      <h2 style="color:var(--teal); font-size:16.5px; margin-top:0; margin-bottom:6px;">Your items</h2>
      <div id="myProductsList"></div>
    </div>
  `;

  document.getElementById('addProdBtn').addEventListener('click', async ()=>{
    const name = document.getElementById('prodName').value.trim();
    const price = document.getElementById('prodPrice').value.trim();
    if(!name || !price){ showToast('Enter both a name and a price.'); return; }
    const res = await fetch(`/api/shops/${shopId}/products`, {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({ token, name, price })
    });
    if(!res.ok){ showToast('Could not add item.'); return; }
    document.getElementById('prodName').value = '';
    document.getElementById('prodPrice').value = '';
    showToast('Item added.');
    refreshProducts();
  });

  renderProductList(products);
}

function renderProductList(products){
  const wrap = document.getElementById('myProductsList');
  if(products.length===0){
    wrap.innerHTML = `<p class="hint">Nothing listed yet. Add your first item above — even 2 or 3 items is enough to start.</p>`;
    return;
  }
  wrap.innerHTML = '';
  products.forEach(p=>{
    const isAvailable = p.available !== false;
    const row = document.createElement('div');
    row.style.cssText = 'display:flex; align-items:center; gap:10px; padding:11px 0; border-bottom:1px dashed var(--sand-deep);';
    row.innerHTML = `
      <span style="flex:1; font-weight:600; font-size:14.5px;">${escapeHtml(p.name)}${!isAvailable ? ' <span style="color:var(--brick); font-size:11.5px; font-weight:700;">(out of stock)</span>' : ''}</span>
      <span class="mono" style="font-weight:600; color:var(--teal); font-size:13.5px;">${fmtPrice(p.price)}</span>
      <button data-action="toggle" title="${isAvailable ? 'Mark out of stock' : 'Mark available'}" style="background:none; border:none; cursor:pointer; font-size:16px;">${isAvailable ? '👁️' : '🚫'}</button>
      <button data-action="delete" title="Delete" style="background:none; border:none; cursor:pointer; font-size:16px;">🗑️</button>
    `;
    row.querySelector('[data-action="toggle"]').addEventListener('click', async ()=>{
      await fetch(`/api/products/${p.id}`, {
        method:'PUT', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({ token, available: !isAvailable })
      });
      refreshProducts();
    });
    row.querySelector('[data-action="delete"]').addEventListener('click', async ()=>{
      await fetch(`/api/products/${p.id}`, {
        method:'DELETE', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({ token })
      });
      showToast('Item removed.');
      refreshProducts();
    });
    wrap.appendChild(row);
  });
}

async function refreshProducts(){
  const res = await fetch(`/api/shops/${shopId}/manage?token=${encodeURIComponent(token)}`);
  const data = await res.json();
  renderProductList(data.products);
}

init();
