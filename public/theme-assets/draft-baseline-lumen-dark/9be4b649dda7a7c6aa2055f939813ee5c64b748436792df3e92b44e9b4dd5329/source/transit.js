const sizes=[15,5,20];
const slider=document.querySelector('input'),next=document.querySelector('button');
let index=0;
function drop(d,r){
  if(d<=100-r)return r*r/100;
  if(d>=100+r)return 0;
  const a=Math.acos((d*d+10000-r*r)/(200*d));
  const b=Math.acos((d*d+r*r-10000)/(2*d*r));
  return (10000*a+r*r*b-100*d*Math.sin(a))/(100*Math.PI);
}
function update(){
  const r=Number(slider.value),goal=sizes[index],dip=drop(0,goal);
  document.querySelector('span').textContent=index+1;
  document.querySelector('strong').textContent=dip.toFixed(2)+'% dip';
  document.querySelector('#planet').setAttribute('r',r);
  document.querySelector('#target').setAttribute('d','M20 '+(250+dip*12)+'H440');
  let path='';
  for(let x=20;x<=440;x+=2)path+=(x===20?'M':'L')+x+' '+(250+drop(Math.abs(230-x),r)*12);
  document.querySelector('#trace').setAttribute('d',path);
  document.querySelector('output').value=r+'% radius · '+drop(0,r).toFixed(2)+'% dip. '+(r===goal?'Match!':r<goal?'Try larger.':'Try smaller.');
  next.disabled=r!==goal;
  next.textContent=index===2?'Repeat observations':'Next observation';
}
slider.oninput=update;
next.onclick=()=>{index=(index+1)%3;slider.value=10;slider.focus();update()};
update();
