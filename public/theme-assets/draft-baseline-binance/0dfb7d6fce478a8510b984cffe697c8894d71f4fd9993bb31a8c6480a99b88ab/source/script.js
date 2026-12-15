const scheme = matchMedia('(prefers-color-scheme: dark)');
function appearance() {
  const mode = new URLSearchParams(location.search).get('mode');
  document.documentElement.dataset.mode = ['dark','light'].includes(mode) ? mode : scheme.matches ? 'dark' : 'light';
}
scheme.addEventListener('change', appearance);
appearance();

const get = selector => document.querySelector(selector);
const form=get('form');
const seats=get('#seats');
for(let i=1;i<=12;i++) seats.add(new Option(i,i,i===3,i===3));
const dollars=cents=>'$'+(cents/100).toFixed(2);
function calculate(){
  const bill=get('#bill').value.trim();
  const tip=get('#tip');
  const count=Number(seats.value);
  const invalidBill=!/^\d{1,5}(\.\d{1,2})?$/.test(bill)||Number(bill)<=0;
  const invalidTip=!tip.value||!tip.validity.valid;
  get('#bill').setAttribute('aria-invalid',String(invalidBill));
  tip.setAttribute('aria-invalid',String(invalidTip));
  get('[role=alert]').textContent=invalidBill?'Enter $0.01 to $99999.99 with up to two decimal places.':invalidTip?'Use a whole tip percentage from 0 to 100.':'';
  get('#shares').hidden=invalidBill||invalidTip;
  get('.receipt').hidden=invalidBill||invalidTip;
  if(invalidBill||invalidTip) return;
  const cents=Math.round(Number(bill)*100);
  const gratuity=Math.round(cents*Number(tip.value)/100);
  const total=cents+gratuity;
  const extra=total%count;
  const lines=[];
  const seatsArt=[];
  const list=get('ol');
  list.replaceChildren();
  for(let i=0;i<count;i++){
    const angle=2*Math.PI*i/count-Math.PI/2;
    const x=160+128*Math.cos(angle),y=105+84*Math.sin(angle);
    seatsArt.push('<circle cx="'+x+'" cy="'+y+'" r="17" fill="#f0b90b" stroke="'+(i<extra?'white':'none')+'" stroke-width="3"/><text x="'+x+'" y="'+(y+5)+'" text-anchor="middle" fill="#1e2026">'+(i+1)+'</text>');
    const amount=dollars(Math.floor(total/count)+(i<extra?1:0));
    const name='Seat '+(i+1);
    const item=document.createElement('li');
    const price=document.createElement('b');
    price.textContent=amount;
    item.append(name,price);
    list.append(item);
    lines.push(name+' · '+amount);
  }
  get('g').innerHTML=seatsArt.join('');
  get('svg').setAttribute('aria-label','Table for '+count+' diners. '+extra+' seats pay an extra cent.');
  get('output').textContent=dollars(total);
  get('#detail').textContent=dollars(cents)+' bill + '+dollars(gratuity)+' tip';
  get('#note').textContent=extra?'The first '+extra+(extra===1?' seat pays':' seats pay')+' one extra cent to cover the remainder.':'The total divides evenly.';
  get('a').href='data:text/plain;charset=utf-8,'+encodeURIComponent(['Fair Tab · USD',get('#detail').textContent,...lines,'Total '+dollars(total)].join('\n'));
}
form.oninput=calculate;
form.onsubmit=e=>e.preventDefault();
form.onreset=()=>requestAnimationFrame(calculate);
calculate();
