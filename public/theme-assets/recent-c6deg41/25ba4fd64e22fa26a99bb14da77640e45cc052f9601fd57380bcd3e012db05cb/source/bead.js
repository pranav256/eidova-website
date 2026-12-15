const angle=document.querySelector('#angle'),compare=document.querySelector('[type=checkbox]');
const buttons=document.querySelectorAll('button');
function cap(degrees){
  const theta=degrees*Math.PI/180,s=Math.sin(theta),c=Math.cos(theta);
  // Keep the volume of the spherical cap constant as its contact angle changes.
  const r=130/Math.cbrt(2-3*c+c**3),base=r*s,height=r*(1-c);
  const right=305+base,left=305-base;
  const path='M'+left+' 207A'+r+' '+r+' 0 '+Number(degrees>90)+' 1 '+right+' 207Z';
  return {path,left,right,base,height,s,c};
}
function draw(){
  const {path,left,right,base,height,s,c}=cap(Number(angle.value));
  document.querySelector('#drop').setAttribute('d',path);
  document.querySelector('#tangent').setAttribute('d','M'+(right-51)+' 207H'+right+'l'+(-84*c)+' '+(-84*s));
  document.querySelector('#arc').setAttribute('d','M'+(right-32)+' 207A32 32 0 0 1 '+(right-32*c)+' '+(207-32*s));
  document.querySelector('#width').setAttribute('d','M'+left+' 224v18m0 -9H'+right+'m0 -9v18');
  document.querySelector('b').textContent=angle.value+'°';
  angle.setAttribute('aria-valuetext',angle.value+' degrees');
  const values=document.querySelectorAll('strong');
  values[0].textContent=(2*base).toFixed(1);values[1].textContent=height.toFixed(1);
  buttons.forEach(button=>button.setAttribute('aria-pressed',String(button.value===angle.value)));
}
compare.onchange=()=>document.querySelector('#reference').setAttribute('d',compare.checked?cap(90).path:'');
buttons.forEach(button=>button.onclick=()=>{angle.value=button.value;draw()});
angle.oninput=draw;draw();
