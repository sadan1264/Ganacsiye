const CATEGORIES = ["All","Grocery","Electronics","Clothing","Pharmacy","Restaurant","Other"];
let currentCategory = "All";
let currentSearch = "";
let allShops = [];

function initials(name){
  return name.trim().split(/\s+/).slice(0,2).map(w=>w[0]).join("").toUpperCase();
}
function fmtPrice(p){
  const n = Number(p);
  return isNaN(n) ? p : '$' + n.toLocaleString();
}
function digitsOnly(s){ return (s||'').replace(/[^0-9]/g,''); }
function escapeHtml(str){
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
function showToast(msg){
  const t = document.getElementById('toast');
  if(!t) return;
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._timer);
  t._timer = setTimeout(()=>t.classList.remove('show'), 2600);
}

function renderChips(){
  const wrap = document.getElementById('categoryChips');
  wrap.innerHTML = '';
  CATEGORIES.forEach(cat=>{
    const chip = document.createElement('button');
    chip.className = 'chip' + (cat===currentCategory ? ' active' : '');
    chip.textContent = cat;
    chip.addEventListener('click', ()=>{ currentCategory = cat; renderChips(); renderShopGrid(); });
    wrap.appendChild(chip);
  });
}

async function loadShops(){
  try{
    const res = await fetch('/api/shops');
    allShops = await res.json();
  }catch(e){
    allShops = [];
  }
  renderShopGrid();
}

function renderShopGrid(){
  const grid = document.getElementById('shopGrid');
  let filtered = allShops.filter(shop=>{
    const matchesCategory = currentCategory==='All' || shop.category===currentCategory;
    if(!matchesCategory) return false;
    if(!currentSearch) return true;
    const inShop = shop.name.toLowerCase().includes(currentSearch);
    const inProduct = shop.products.some(p=>p.name.toLowerCase().includes(currentSearch));
    return inShop || inProduct;
  });

  // featured shops first
  filtered.sort((a,b)=> (b.featured?1:0) - (a.featured?1:0));

  if(allShops.length===0){
    grid.innerHTML = `<div class="empty"><h3>No shops yet</h3><p>Be the first — <a href="/sell.html" style="color:var(--brick); text-decoration:underline;">list your shop</a>.</p></div>`;
    return;
  }
  if(filtered.length===0){
    grid.innerHTML = `<div class="empty"><h3>Nothing matches</h3><p>Try a different search or category.</p></div>`;
    return;
  }

  grid.innerHTML = '';
  filtered.forEach(shop=>{
    const availableCount = shop.products.filter(p=>p.available!==false).length;
    const card = document.createElement('div');
    card.className = 'stall';
    card.innerHTML = `
      <div class="stall-top">
        ${shop.featured ? '<span class="featured-flag">Featured</span>' : ''}
        <div class="stamp">${initials(shop.name)}</div>
        <div class="stall-info">
          <p class="stall-name">${escapeHtml(shop.name)}</p>
          <p class="stall-meta">${escapeHtml(shop.category)} · ${escapeHtml(shop.location||'Bosaso')}</p>
        </div>
        <div class="stall-count">${availableCount} item${availableCount!==1?'s':''}</div>
        <svg class="chevron" width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M6 9l6 6 6-6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </div>
      <div class="products"></div>
    `;
    const top = card.querySelector('.stall-top');
    const prodWrap = card.querySelector('.products');

    if(shop.products.length===0){
      prodWrap.innerHTML = `<div class="product-row"><span class="product-name" style="color:var(--ink-soft); font-weight:400;">This shop hasn't listed anything yet.</span></div>`;
    } else {
      shop.products.forEach(prod=>{
        const row = document.createElement('div');
        row.className = 'product-row';
        const isAvailable = prod.available !== false;
        row.innerHTML = `
          <span class="product-name">${escapeHtml(prod.name)}${!isAvailable ? '<span class="unavailable-tag">Out of stock</span>' : ''}</span>
          <span class="product-price mono">${fmtPrice(prod.price)}</span>
          <button class="reserve-btn" ${!isAvailable ? 'disabled' : ''}>Reserve</button>
        `;
        row.querySelector('.reserve-btn').addEventListener('click', ()=>{
          const msg = encodeURIComponent(`Hi ${shop.name}, I'd like to reserve: ${prod.name} (${fmtPrice(prod.price)}). Is it available?`);
          window.open(`https://wa.me/${digitsOnly(shop.phone)}?text=${msg}`, '_blank');
        });
        prodWrap.appendChild(row);
      });
    }
    top.addEventListener('click', ()=>{ card.classList.toggle('open'); });
    grid.appendChild(card);
  });
}

document.getElementById('searchBtn').addEventListener('click', ()=>{
  currentSearch = document.getElementById('searchInput').value.trim().toLowerCase();
  renderShopGrid();
});
document.getElementById('searchInput').addEventListener('input', (e)=>{
  currentSearch = e.target.value.trim().toLowerCase();
  renderShopGrid();
});
document.getElementById('searchInput').addEventListener('keydown', (e)=>{
  if(e.key === 'Enter') { currentSearch = e.target.value.trim().toLowerCase(); renderShopGrid(); }
});

renderChips();
loadShops();
