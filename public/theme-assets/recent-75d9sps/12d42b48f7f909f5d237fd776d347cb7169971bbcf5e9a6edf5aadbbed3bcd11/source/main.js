const samples=document.querySelectorAll('.materials button');
function choose(button){
 for(const item of samples)item.setAttribute('aria-pressed',String(item===button));
 const mass=(Number(button.dataset.density)*33.5).toFixed(1);
 document.querySelector('#picked').textContent=button.dataset.metal+' sphere';
 document.querySelector('#mass').textContent=mass+' g';
 const stops=document.querySelectorAll('#steel stop');
 stops[1].setAttribute('stop-color',button.dataset.color);
 stops[2].setAttribute('stop-color',button.dataset.metal==='Copper'?'#ab5022':button.dataset.metal==='Aluminum'?'#d7e1e8':'#465864');
 stops[4].setAttribute('stop-color',button.dataset.metal==='Copper'?'#723218':'#475661');
 document.querySelector('svg').setAttribute('aria-label',button.dataset.metal+' sphere above a scale');
 document.querySelector('#orb').style.filter='drop-shadow(0 .8rem .9rem '+button.dataset.color+'66)';
}
for(const item of samples)item.onclick=()=>choose(item);
choose(samples[1]);
