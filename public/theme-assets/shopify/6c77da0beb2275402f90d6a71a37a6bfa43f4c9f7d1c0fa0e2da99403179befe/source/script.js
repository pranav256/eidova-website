const scheme = matchMedia('(prefers-color-scheme: dark)');
function appearance() {
  const mode = new URLSearchParams(location.search).get('mode');
  document.documentElement.dataset.mode = ['dark','light'].includes(mode) ? mode : scheme.matches ? 'dark' : 'light';
}
scheme.addEventListener('change', appearance);
appearance();

const get = s => document.querySelector(s);
const products = [
  {name:'Skip',price:16,weight:55,colour:'#36f4a4',finish:'Mint',count:8,description:'Light and compact, with rounded sides for a soft catch.'},
  {name:'Drift',price:22,weight:62,colour:'#98acff',finish:'Periwinkle',count:5,description:'A wider opening makes it easier to land the yo-yo on a string.'},
  {name:'Halo',price:28,weight:67,colour:'#ff9861',finish:'Tangerine',count:12,description:'A weighted outer rim holds its spin while you set up the next trick.'},
  {name:'Spare strings',price:4}
];
const models = [...document.querySelectorAll('.models button')];
const counts = [0,0,0,0];
let selected = 0;
function choose(i) {
  selected=i;
  const product=products[i];
  models.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
  get('figure').style.setProperty('--resin',product.colour);
  get('svg').setAttribute('aria-label',product.finish+' '+product.name+' yo-yo with '+product.count+' rim markings');
  get('#cuts').innerHTML = Array.from({length:product.count},(_,j)=>'<ellipse cx="0" cy="-117" rx="'+[12,23,6][i]+'" ry="'+[16,26,25][i]+'" fill="var(--resin)" transform="rotate('+j*360/product.count+')"/>').join('');
  get('#name').textContent=product.name+' · $'+product.price;
  get('#description').textContent=product.finish+' · '+product.weight+' g. '+product.description;
  get('#feedback').textContent='';
  limits();
}
function limits() {
  get('#pack').disabled=counts[selected]>=9;
  get('#string').disabled=counts[3]>=9;
}
function change(i,delta) {
  counts[i]=Math.max(0,Math.min(9,counts[i]+delta));
  update();
  get('#feedback').textContent=products[i].name+' · '+counts[i]+' in kit'+(counts[i]===9?' (maximum)':'');
}
function update() {
  const list=get('ul');
  const save=get('#save');
  const count=counts.reduce((sum,n)=>sum+n,0);
  const lines=[];
  const focused=document.activeElement.dataset.control;
  let total=0;
  list.replaceChildren();
  products.forEach((product,i)=>{
    if (!counts[i]) return;
    const amount=product.price*counts[i];
    total+=amount;
    lines.push(product.name+' × '+counts[i]+' at $'+product.price+' = $'+amount);
    const row=document.createElement('li');
    const controls=document.createElement('div');
    controls.className='stepper';
    const price=document.createElement('b');
    price.textContent='$'+amount;
    for (const delta of [-1,1]) {
      const button=document.createElement('button');
      button.textContent=delta>0?'+':'−';
      button.setAttribute('aria-label',(delta>0?'Add one ':'Remove one ')+product.name);
      button.dataset.control=i+'-'+delta;
      button.disabled=delta===1 && counts[i]===9;
      button.onclick=()=>change(i,delta);
      if (delta>0) controls.append(String(counts[i]));
      controls.append(button);
    }
    row.append(product.name,controls,price);
    list.append(row);
  });
  get('#items').textContent='('+count+')';
  get('#total').textContent='Total $'+total;
  if (!count) {
    const empty=document.createElement('li');
    empty.textContent='Choose a yo-yo or a pack of strings to begin.';
    list.append(empty);
  }
  save.hidden=!count;
  save.href='data:text/plain;charset=utf-8,'+encodeURIComponent(['Loose Loop · Kit list',...lines,'Total $'+total+' USD'].join('\n'));
  limits();
  if (focused) (get('[data-control="'+focused+'"]:enabled') || get('.stepper button') || get('#string')).focus({preventScroll:true});
}
models.forEach((button,i)=>button.onclick=()=>choose(i));
get('#pack').onclick=()=>change(selected,1);
get('#string').onclick=()=>change(3,1);
choose(0);
update();
