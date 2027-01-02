const menu=[...document.querySelectorAll('#menu button')],box=document.querySelector('#box'),contents=Array(6).fill(null);
const countLabel=document.querySelector('#count');
const wells=contents.map((_,i)=>{
  const button=document.createElement('button');box.append(button);
  button.type='button';
  button.addEventListener('click',()=>{const previous=contents[i];if(previous===null)return;contents[i]=null;render();menu[previous].focus()});return button;
});
function render(){
  const count=contents.filter(x=>x!==null).length;
  wells.forEach((well,i)=>{
    const choice=contents[i];well.disabled=choice===null;
    well.replaceChildren(well.disabled?String(i+1):menu[choice].querySelector('svg').cloneNode(true));
    well.setAttribute('aria-label',well.disabled?'Empty cup '+(i+1):`Remove ${menu[choice].textContent} from cup ${i+1}`);
  });
  const label=[];
  menu.forEach((b,i)=>{b.disabled=count===6;const n=contents.filter(value=>value===i).length;if(n)label.push(n+' '+b.textContent)});
  countLabel.textContent=[count===6?'Box full':count+' of 6 filled',...label].join(' · ');
  box.setAttribute('aria-label',`Chocolate box: ${count} of 6 pieces selected`);
}
menu.forEach((b,i)=>{b.type='button';b.addEventListener('click',()=>{const empty=contents.indexOf(null);if(empty<0)return;contents[empty]=i;render();if(contents.every(value=>value!==null))wells[0].focus()})});
document.querySelector('#clear').addEventListener('click',event=>{contents.fill(null);render();menu[0].focus();event.currentTarget.blur()});render();
