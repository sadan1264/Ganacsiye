function showToast(msg){
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._timer);
  t._timer = setTimeout(()=>t.classList.remove('show'), 2600);
}
function digitsOnly(s){ return (s||'').replace(/[^0-9]/g,''); }

document.getElementById('submitShopBtn').addEventListener('click', async ()=>{
  const name = document.getElementById('shopName').value.trim();
  const phone = digitsOnly(document.getElementById('shopPhone').value);
  const category = document.getElementById('shopCategory').value;
  const location = document.getElementById('shopLocation').value.trim();

  if(!name){ showToast('Enter your shop name.'); return; }
  if(phone.length < 8){ showToast('Enter a valid WhatsApp number with country code.'); return; }

  try{
    const res = await fetch('/api/shops', {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({ name, phone, category, location })
    });
    const data = await res.json();
    if(!res.ok){ showToast(data.error || 'Something went wrong.'); return; }

    const manageUrl = `${window.location.origin}/manage.html?id=${data.id}&token=${data.ownerToken}`;
    document.getElementById('signupCard').style.display = 'none';
    document.getElementById('tokenCard').style.display = '';
    document.getElementById('manageLink').textContent = manageUrl;
    document.getElementById('goToDashboard').href = manageUrl;
  }catch(e){
    showToast('Could not reach the server. Try again.');
  }
});

document.getElementById('haveShopLink').addEventListener('click', (e)=>{
  e.preventDefault();
  showToast('Use the dashboard link you saved when you first signed up.');
});
