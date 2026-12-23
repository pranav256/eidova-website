const front=document.querySelector('#front'),rear=document.querySelector('#rear');
const clear=document.querySelector('#clear');
let pinned;
function sprocket(id,count,x){
  const points=[];
  for(let i=0;i<count*4;i++){
    const angle=i*Math.PI/(count*2),radius=count*2.5-(i%4<2?0:6);
    points.push([x+radius*Math.cos(angle),150+radius*Math.sin(angle)]);
  }
  document.querySelector(id).setAttribute('d','M'+points.join('L')+'Z');
}
function gear(){
  return {name:front.value+' / '+rear.value,metres:2.1*front.value/rear.value};
}
function draw(){
  const a=Number(front.value),b=Number(rear.value),now=gear();
  sprocket('#ring',a,163);sprocket('#cog',b,464);
  const r=2.5*a+3,s=2.5*b+3,k=(r-s)/301,h=Math.sqrt(1-k*k);
  document.querySelector('#chain').setAttribute('d',`M${163+k*r} ${150-h*r}L${464+k*s} ${150-h*s}A${s} ${s} 0 0 1 ${464+k*s} ${150+h*s}L${163+k*r} ${150+h*r}A${r} ${r} 0 1 1 ${163+k*r} ${150-h*r}Z`);
  document.querySelector('#teeth').textContent=now.name+' teeth';
  document.querySelector('#distance').textContent=now.metres.toFixed(2)+' m';
  document.querySelector('#current').style.width=now.metres/8.4*100+'%';
  const saved=document.querySelector('#saved'),delta=document.querySelector('#delta');
  saved.hidden=clear.hidden=!pinned;
  if(!pinned){delta.textContent='';return}
  saved.style.width=pinned.metres/8.4*100+'%';
  const difference=now.metres-pinned.metres;
  const change=Math.abs(difference)<.001?'Same distance':`${Math.abs(difference).toFixed(2)} m ${difference>0?'farther':'shorter'}`;
  delta.textContent=`${change} · Pinned ${pinned.name} at ${pinned.metres.toFixed(2)} m`;
}
for(const select of [front,rear])select.addEventListener('change',draw);
document.querySelector('#pin').addEventListener('click',()=>{pinned=gear();draw()});
clear.addEventListener('click',()=>{pinned=null;draw();document.querySelector('#pin').focus()});
draw();
