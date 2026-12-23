const [base,height] = document.querySelectorAll('input');
const model = document.querySelector('#model');
function draw(){
  const a = base.valueAsNumber, b = height.valueAsNumber;
  const scale = 426/(a+b+Math.max(a,b));
  const x = a*scale, y = b*scale;
  model.setAttribute('transform','translate('+(245-x/2)+' '+(245+y/2)+')');
  const squares = [[0,0,x,0,x,x,0,x],[0,0,-y,0,-y,-y,0,-y],[0,-y,x,0,x+y,-x,y,-y-x]];
  const areas = [a*a,b*b,a*a+b*b];
  model.querySelectorAll('text').forEach(t=>t.remove());
  model.querySelectorAll('polygon').forEach((shape,i)=>{
    const points = squares[i];
    shape.setAttribute('points',points.join(' '));
    const label = document.createElementNS('http://www.w3.org/2000/svg','text');
    label.setAttribute('x',(points[0]+points[4])/2);
    label.setAttribute('y',(points[1]+points[5])/2);
    label.textContent = areas[i];
    model.append(label);
  });
  const [triangle,angle] = model.querySelectorAll('path');
  triangle.setAttribute('d','M0 0H'+x+'L0 '+(-y)+'Z');
  angle.setAttribute('d','M0 -12H12V0');
  document.querySelectorAll('output').forEach((out,i)=>out.value=i?b:a);
  document.querySelector('[role=status]').textContent = areas[0]+' + '+areas[1]+' = '+areas[2];
}
base.oninput = height.oninput = draw;
document.querySelector('button').onclick = () => {
  [base.value,height.value] = [height.value,base.value];
  draw();
};
draw();
