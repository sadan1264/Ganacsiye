function showToast(msg){
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._timer);
  t._timer = setTimeout(()=>t.classList.remove('show'), 2600);
}
function escapeHtml(str){
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

async function checkSession(){
  const res = await fetch('/api/admin/session');
  const data = await res.json();
  if(data.isAdmin){
    showDashboard();
  } else {
    document.getElementById('loginView').style.display = '';
    document.getElementById('dashboardView').style.display = 'none';
  }
}

document.getElementById('loginBtn').addEventListener('click', async ()=>{
  const password = document.getElementById('adminPassword').value;
  const res = await fetch('/api/admin/login', {
    method:'POST', headers:{'Content-Type':'application/json'},
    body: JSON.stringify({ password })
  });
  if(res.ok){
    showDashboard();
  } else {
    document.getElementById('loginError').style.display = '';
  }
});

document.getElementById('logoutLink').addEventListener('click', async (e)=>{
  e.preventDefault();
  await fetch('/api/admin/logout', { method:'POST' });
  document.getElementById('logoutLink').style.display = 'none';
  document.getElementById('loginView').style.display = '';
  document.getElementById('dashboardView').style.display = 'none';
});

function showDashboard(){
  document.getElementById('loginView').style.display = 'none';
  document.getElementById('dashboardView').style.display = '';
  document.getElementById('logoutLink').style.display = '';
  loadStats();
  loadShops();
}

async function loadStats(){
  const res = await fetch('/api/admin/stats');
  const stats = await res.json();
  const row = document.getElementById('statRow');
  const items = [
    { label:'Total shops', value: stats.totalShops },
    { label:'Live', value: stats.approvedShops },
    { label:'Pending review', value: stats.pendingShops },
    { label:'Total items', value: stats.totalProducts }
  ];
  row.innerHTML = items.map(i => `
    <div class="stat-card"><div class="stat-num">${i.value}</div><div class="stat-label">${i.label}</div></div>
  `).join('');
}

async function loadShops(){
  const res = await fetch('/api/admin/shops');
  const shops = await res.json();
  const tbody = document.getElementById('shopsTableBody');

  if(shops.length===0){
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; color:var(--ink-soft);">No shops submitted yet.</td></tr>`;
    return;
  }

  tbody.innerHTML = shops.map(shop => `
    <tr data-id="${shop.id}">
      <td><strong>${escapeHtml(shop.name)}</strong><br><span style="color:var(--ink-soft); font-size:12px;">${escapeHtml(shop.phone)}</span></td>
      <td>${escapeHtml(shop.category)}</td>
      <td>${escapeHtml(shop.location||'—')}</td>
      <td>${shop.productCount}</td>
      <td><span class="status-pill status-${shop.status}">${shop.status}</span></td>
      <td>${shop.featured ? '⭐' : '—'}</td>
      <td>
        <div class="row-actions">
          ${shop.status !== 'approved' ? '<button class="primary" data-action="approve">Approve</button>' : ''}
          ${shop.status !== 'rejected' ? '<button data-action="reject">Reject</button>' : ''}
          <button data-action="feature">${shop.featured ? 'Unfeature' : 'Feature'}</button>
          <button class="danger" data-action="delete">Delete</button>
        </div>
      </td>
    </tr>
  `).join('');

  tbody.querySelectorAll('tr').forEach(row=>{
    const id = row.dataset.id;
    row.querySelectorAll('button').forEach(btn=>{
      btn.addEventListener('click', async ()=>{
        const action = btn.dataset.action;
        if(action === 'approve') await updateStatus(id, 'approved');
        if(action === 'reject') await updateStatus(id, 'rejected');
        if(action === 'feature') await toggleFeatured(id, row);
        if(action === 'delete') await deleteShop(id);
      });
    });
  });
}

async function updateStatus(id, status){
  await fetch(`/api/admin/shops/${id}/status`, {
    method:'PUT', headers:{'Content-Type':'application/json'},
    body: JSON.stringify({ status })
  });
  showToast(`Shop marked as ${status}.`);
  loadStats();
  loadShops();
}

async function toggleFeatured(id, row){
  const isFeatured = row.querySelector('td:nth-child(6)').textContent.includes('⭐');
  await fetch(`/api/admin/shops/${id}/featured`, {
    method:'PUT', headers:{'Content-Type':'application/json'},
    body: JSON.stringify({ featured: !isFeatured })
  });
  loadShops();
}

async function deleteShop(id){
  if(!confirm('Delete this shop and all its items? This cannot be undone.')) return;
  await fetch(`/api/admin/shops/${id}`, { method:'DELETE' });
  showToast('Shop deleted.');
  loadStats();
  loadShops();
}

checkSession();
