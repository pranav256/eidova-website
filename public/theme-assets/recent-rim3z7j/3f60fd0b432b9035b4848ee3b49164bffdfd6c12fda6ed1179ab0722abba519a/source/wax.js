const rub=document.querySelector('#rub');
let passes=0;
function show(){
  const lifted=passes===6;
  document.querySelector('rect').setAttribute('height',Math.min(passes,5)*82);
  document.querySelector('figure').classList.toggle('lifted',lifted);
  document.querySelector('output').textContent=lifted?'Impression complete':passes+' of 5 passes';
  rub.textContent=lifted?'View plate':passes===5?'Lift the sheet':'Rub with wax';
  document.querySelector('#note').textContent=lifted?'The eye and wing are gaps in the wax. Look for the thin lines along the reeds.':'Wax catches on raised lines. The grooves stay red.';
}
rub.onclick=()=>{passes+=passes===6?-1:1;show()};
document.querySelector('#new').onclick=()=>{passes=0;show();rub.focus()};
show();
