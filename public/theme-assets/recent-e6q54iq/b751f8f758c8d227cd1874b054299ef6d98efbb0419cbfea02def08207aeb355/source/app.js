const buttons=[...document.querySelectorAll('.plants button')];
const vessel=document.querySelector('#container'),mix=document.querySelector('#mix'),note=document.querySelector('#advice');
let plant=0;
function paint(){
  buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===plant)));
  const jar=vessel.selectedIndex===0;
  const visible={jar,lid:jar,pot:!jar,drain:vessel.selectedIndex===2,fern:plant===0,moss:plant===1,aloe:plant===2};
  for(const [id,on] of Object.entries(visible))document.getElementById(id).toggleAttribute('hidden',!on);
  document.querySelector('#soil').setAttribute('fill',mix.selectedIndex?'#bc9872':'#83583a');
  document.querySelector('#label').textContent=`${buttons[plant].textContent} / ${vessel.value}`;
  note.textContent='';
}
buttons.forEach((b,i)=>b.addEventListener('click',()=>{plant=i;paint()}));
for(const input of [mix,vessel])input.addEventListener('change',paint);
document.querySelector('#check').addEventListener('click',()=>{
  const fits=[vessel.selectedIndex!==0,vessel.selectedIndex===0,vessel.selectedIndex===2][plant];
  const soil=plant===2?'Gritty mix':'Moist loam';
  note.textContent=!fits?['Give the fern an open pot.','A closed jar holds moisture for moss.','Use a pot with drainage holes.'][plant]:mix.value!==soil?`Try ${soil.toLowerCase()} for this plant.`:`Good match for ${buttons[plant].textContent}.`;
});
paint();
