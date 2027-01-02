const flavours = [...document.querySelectorAll('.flavours button')];
const undo = document.querySelector('#undo');
const reset = document.querySelector('#reset');
const stack = [];
function draw(){
  const count = stack.length;
  const names = stack.map(i=>flavours[i].textContent.slice(2));
  const price = count ? 3 + 1.5*(count-1) : 0;
  document.querySelector('#scoops').innerHTML = stack.map((i,n)=>{
    const [x,y] = count===1?[160,131]:[[116,137],[204,137],[160,86]][n];
    const colour = flavours[i].style.getPropertyValue('--scoop');
    return '<g transform="translate('+x+' '+y+')"><circle r="49" fill="'+colour+'" stroke="currentColor" stroke-width="3"/><path d="M-31 -17Q-23 -36 -1 -36" stroke="white" fill="none" stroke-width="6" stroke-linecap="round"/><path d="M8 3l7 6M-8 21l-7 2M17 -16l8 -3" stroke="currentColor" stroke-width="4"/></g>';
  }).join('');
  document.querySelector('figcaption').textContent = (count?names.join(' + '):'Empty dish')+' · $'+price.toFixed(2)+(count===3?' · Full':'');
  flavours.forEach(button=>button.disabled=count===3);
  undo.disabled = reset.disabled = !count;
}
flavours.forEach((button,i)=>button.onclick = () => { stack.push(i); draw(); if(stack.length===3) undo.focus(); });
undo.onclick = () => { const i=stack.pop(); draw(); flavours[i].focus(); };
reset.onclick = () => { stack.length=0; draw(); flavours[0].focus(); };
draw();
