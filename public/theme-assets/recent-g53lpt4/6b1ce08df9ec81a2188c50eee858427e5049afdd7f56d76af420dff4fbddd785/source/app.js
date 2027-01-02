const q=id=>document.getElementById(id);
const discs=[],names=['Bench','Left','Right'];
let heavy,used,ended;
function members(pan){
  return discs.filter(b=>b.dataset.pan===pan).map(b=>Number(b.value));
}
function pose(tilt){
  const y=tilt*27;
  q('beam').setAttribute('d',`M109 ${70+y}L451 ${70-y}`);
  for(const [pan,label,dy] of [['left','a',y],['right','b',-y]]){
    q(pan).setAttribute('transform',`translate(0 ${dy})`);
    q(label).setAttribute('y',159+dy);
  }
}
function controls(){
  for(const button of discs)button.disabled=ended||used===2;
  q('empty').disabled=q('weigh').disabled=ended||used===2;
  q('submit').disabled=q('choice').disabled=ended||used<2;
  q('turn').textContent=`${used} of 2 used`;
}
function place(button,pan){
  button.dataset.pan=pan;
  button.lastElementChild.textContent=' '+pan;
  button.setAttribute('aria-label',`Disc ${button.value} ${pan}`);
}
function arrange(){
  const a=members('Left'),b=members('Right');
  for(const [id,group] of [['a',a],['b',b]])q(id).textContent=group.length>4?group.length+' discs':group.join(' ')||'–';
  q('status').textContent=!a.length||a.length!==b.length?'Put the same number on both pans.':'Ready to weigh.';
  pose(0);
}
function start(){
  heavy=1+Math.floor(Math.random()*9);used=0;ended=false;
  discs.forEach((b,i)=>place(b,i<3?'Left':i<6?'Right':'Bench'));
  q('choice').selectedIndex=0;q('result').textContent='';q('history').replaceChildren();
  arrange();controls();
}
for(let i=1;i<=9;i++){
  const button=document.createElement('button');button.value=i;
  const number=document.createElement('b');number.textContent=i;
  button.append(number,document.createElement('span'));
  button.addEventListener('click',()=>{place(button,names[(names.indexOf(button.dataset.pan)+1)%3]);arrange()});
  q('discs').append(button);discs.push(button);
  q('choice').append(new Option('Disc '+i,i));
}
q('empty').addEventListener('click',()=>{for(const disc of discs)place(disc,'Bench');arrange()});
q('weigh').addEventListener('click',()=>{
  const left=members('Left'),right=members('Right');
  if(!left.length||left.length!==right.length){q('status').textContent='Add an equal, nonzero number to both pans.';return}
  const tilt=left.includes(heavy)?1:right.includes(heavy)?-1:0;
  pose(tilt);used++;
  const outcome=tilt===1?'Left is heavier':tilt===-1?'Right is heavier':'Balanced';
  const entry=document.createElement('li');entry.textContent=`${left.join(', ')} vs ${right.join(', ')} · ${outcome}`;
  q('history').append(entry);
  q('status').textContent=outcome+(used===2?'. Make your guess.':'. Change groups for your last weighing.');
  controls();
  if(used===2)q('choice').focus();
});
q('submit').addEventListener('click',()=>{
  ended=true;controls();
  q('result').textContent=(Number(q('choice').value)===heavy?'Correct! ':'Try a new puzzle. ')+`Disc ${heavy} was heavier.`;
  q('status').textContent='Puzzle complete.';
  q('result').focus();
});
q('new').addEventListener('click',start);
start();
