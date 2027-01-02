const q=id=>document.getElementById(id),dates=[...document.querySelectorAll('.dates button')];
let tilt=23.44;
function render(){
  const lat=Number(q('lat').value),rad=Math.PI/180;
  const cosine=-Math.tan(lat*rad)*Math.tan(tilt*rad);
  const mins=Math.round(1440*Math.acos(Math.min(1,Math.max(-1,cosine)))/Math.PI);
  q('place').textContent=Math.abs(lat)+'°'+(lat>0?' N':lat<0?' S':' · Equator');
  q('lat').setAttribute('aria-valuetext',q('place').textContent);
  q('day').textContent=`${Math.floor(mins/60)} h ${String(mins%60).padStart(2,'0')} min of light`;
  q('arc').setAttribute('stroke-dasharray',mins+' 1440');
  q('arc').setAttribute('transform',`rotate(${-90-mins/8} 250 250)`);
  q('sun').setAttribute('cy',260-mins/10);
  q('sun').toggleAttribute('hidden',mins===0);
  q('sky').setAttribute('fill',mins?'#f0f2ff':'#273054');
  for(const b of dates)b.setAttribute('aria-pressed',String(Number(b.value)===tilt));
}
for(const b of dates)b.addEventListener('click',()=>{tilt=Number(b.value);render()});
q('lat').addEventListener('input',render);q('reset').addEventListener('click',()=>{tilt=23.44;q('lat').value=45;render()});render();
