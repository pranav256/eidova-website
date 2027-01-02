const inputs=[...document.querySelectorAll('input')];
function draw(){
  const [a,b,angle]=inputs.map(input=>Number(input.value));
  inputs.forEach((input,i)=>input.previousElementSibling.textContent=input.value+(i===2?'°':''));
  const points=[];
  for(let i=0;i<=1200;i++){
    const t=i*Math.PI/600;
    points.push((240+214*Math.sin(a*t+angle*Math.PI/180)).toFixed(2)+','+(240-214*Math.sin(b*t)).toFixed(2));
  }
  document.querySelector('#trace').setAttribute('d','M'+points.join('L')+'Z');
  document.querySelector('#ratio').textContent=`${a} × ${b} cycles · ${angle}° phase`;
}
function set(values){inputs.forEach((input,i)=>input.value=values[i]);draw()}
inputs.forEach(input=>input.addEventListener('input',draw));
document.querySelector('#circle').addEventListener('click',()=>set([1,1,90]));
document.querySelector('#restore').addEventListener('click',()=>set([3,4,35]));draw();
