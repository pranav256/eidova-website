const bed = document.getElementById('bed');
const stones = [...bed.children];
const statusLine = document.getElementById('status');
const pattern = document.getElementById('pattern');
const initial = [[32,38],[65,60],[46,73]];
let positions;
let selected;
function select(index) {
  selected=index;
  stones.forEach((stone,i)=>stone.setAttribute('aria-pressed',String(i===index)));
}
function paint(stone,x,y) {
  stone.style.left = x+'%';
  stone.style.top = y+'%';
}
function reset() {
  select(-1);
  positions = initial.map(pair=>pair.slice());
  stones.forEach((stone,index)=>paint(stone,...positions[index]));
  bed.dataset.pattern = pattern.value = 'lines';
  statusLine.textContent = 'Three stones on the sand';
}
function place(index,x,y) {
  const stone = stones[index];
  const marginX = stone.offsetWidth*50/bed.clientWidth+1;
  const marginY = stone.offsetHeight*50/bed.clientHeight+1;
  x = Math.min(100-marginX,Math.max(marginX,x));
  y = Math.min(100-marginY,Math.max(marginY,y));
  const blocked = positions.some(([left,top],i)=>i!==index && Math.hypot((left-x)*bed.clientWidth/100,(top-y)*bed.clientHeight/100)<(stone.offsetWidth+stones[i].offsetWidth)/2);
  if (blocked) { statusLine.textContent = 'Another stone is in the way.'; return; }
  positions[index] = [x,y];
  paint(stone,x,y);
  statusLine.textContent = `${stone.id} at ${Math.round(x)}% across, ${Math.round(y)}% down`;
}
const arrows = {ArrowLeft:[-3,0],ArrowRight:[3,0],ArrowUp:[0,-3],ArrowDown:[0,3]};
bed.onclick = event=>{
  if(event.target!==bed || selected<0) return;
  const bounds=bed.getBoundingClientRect();
  place(selected,(event.clientX-bounds.left)*100/bounds.width,(event.clientY-bounds.top)*100/bounds.height);
};
stones.forEach((stone,index)=>{
  let dragged=false;
  stone.onclick = event=>{
    if (dragged && event.detail) return;
    select(index);
    statusLine.textContent = `${stone.id} selected. Tap the sand to move it.`;
  };
  stone.onkeydown = event=>{
    const direction = arrows[event.key];
    if(!direction) return;
    event.preventDefault();
    select(index);
    place(index,positions[index][0]+direction[0],positions[index][1]+direction[1]);
  };
  stone.onpointerdown = event=>{
    if (!event.isPrimary) return;
    dragged=false;
    stone.setPointerCapture(event.pointerId);
    const bounds = bed.getBoundingClientRect();
    const [x,y] = positions[index];
    stone.onpointermove = move=>{
      if(move.pointerId!==event.pointerId || Math.hypot(move.clientX-event.clientX,move.clientY-event.clientY)<3) return;
      dragged=true;
      select(index);
      place(index,x+(move.clientX-event.clientX)*100/bounds.width,y+(move.clientY-event.clientY)*100/bounds.height);
    };
  };
  stone.onlostpointercapture = ()=>{ stone.onpointermove=null; };
});
pattern.onchange = ()=>{ bed.dataset.pattern=pattern.value; };
document.getElementById('reset').onclick = reset;
reset();
