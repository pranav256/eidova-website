const strips=[...document.querySelectorAll('figure')];
const inks=[[30,74,136],[42,110,154],[30,93,154]];
const cases=[1,2,0];
const develop=document.querySelector('#develop'),choices=document.querySelector('#choices'),note=document.querySelector('output');
let round=0;
function draw(strip,bands){
  strip.querySelectorAll('ellipse').forEach((spot,i)=>spot.setAttribute('cy',198-bands[i]));
  strip.querySelector('figcaption').textContent=bands[0]?bands.join(' · '):'Unseen';
}
function start(){
  inks.forEach((ink,i)=>draw(strips[i],ink));
  draw(strips[3],[0,0,0]);
  note.value='Case '+(round+1)+' of 3';
  develop.textContent='Develop strip';
}
develop.onclick=()=>{
  if(develop.textContent!=='Develop strip'){round=(round+1)%3;start();return}
  draw(strips[3],inks[cases[round]]);
  develop.hidden=true;choices.hidden=false;
  choices.firstElementChild.focus();note.value='Which pen matches all three heights?';
};
[...choices.children].forEach((b,i)=>b.onclick=()=>{
  if(i!==cases[round]){note.value='Compare the middle band again.';return}
  note.value=b.textContent+' matches all three bands.';
  choices.hidden=true;develop.hidden=false;
  develop.textContent=round===2?'Start again':'Next case';develop.focus();
});
start();
