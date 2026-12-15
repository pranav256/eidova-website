const fields=[...document.querySelectorAll('input')];
const money=cents=>'$'+(Math.abs(cents)/100).toFixed(2);
const target=document.querySelector('strong'),net=document.querySelector('#net'),figure=document.querySelector('figure');
function calculate(){
  const bad=fields.find(f=>!f.validity.valid);
  figure.hidden=!!bad;
  if(bad){
    target.textContent='Check your figures';
    net.textContent=bad===fields[3]?'Enter a whole number of items from 0 to 100000.':'Use an amount from $0 to $100000 with up to two decimal places.';
    return;
  }
  const [fee,cost,price,units]=fields.map((f,i)=>Math.round(f.valueAsNumber*(i===3?1:100)));
  const margin=price-cost,sales=units*price,outlay=fee+units*cost,balance=sales-outlay;
  const needed=fee===0?0:margin>0?Math.ceil(fee/margin):null;
  target.textContent=needed===null?'Out of reach':needed+' item'+(needed===1?'':'s');
  const warning=margin<0?'Each sale loses '+money(margin)+'. ':margin===0?'No margin on sales. ':'';
  net.textContent=warning+money(balance)+(balance<0?' loss':balance>0?' profit':' balance')+' at '+units+' sold.';
  document.querySelectorAll('rect').forEach((rect,i)=>rect.setAttribute('width',400*(i?outlay:sales)/Math.max(1,sales,outlay)));
  document.querySelector('figcaption').textContent=money(sales)+' sales · '+money(outlay)+' costs';
}
fields.forEach(f=>f.oninput=calculate);
document.querySelector('button').onclick=()=>{fields.forEach(f=>f.value=f.defaultValue);calculate();fields[0].focus()};
calculate();
