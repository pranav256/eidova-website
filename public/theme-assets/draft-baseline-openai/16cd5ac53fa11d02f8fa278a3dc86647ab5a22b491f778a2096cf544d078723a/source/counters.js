const menu=document.querySelector('select');
function schedule(times,shared){
  const free=[0,0];
  const tickets=times.map((minutes,index)=>{
    const desk=shared?Number(free[1]<free[0]):index%2;
    const wait=free[desk];free[desk]+=minutes;
    return {desk,minutes,wait};
  });
  return {tickets,end:Math.max(...free)};
}
function compare(){
  const times=[Number(menu.value),2,5,3,2,4];
  document.querySelector('.tickets p').textContent='Tickets 2 to 6 take '+times.slice(1).join(', ')+' minutes in order.';
  const plans=[schedule(times,false),schedule(times,true)];
  const limit=Math.max(...plans.map(plan=>plan.end));
  document.querySelectorAll('.schedules section').forEach((panel,i)=>{
    const {tickets,end}=plans[i],rows=panel.querySelectorAll('.track');
    rows.forEach(row=>row.replaceChildren());
    tickets.forEach(({desk,minutes},j)=>{
      const bar=document.createElement('span');
      bar.style.width=(100*minutes/limit)+'%';bar.textContent=j+1;
      rows[desk].append(bar);
    });
    const mean=tickets.reduce((sum,item)=>sum+item.wait,0)/tickets.length;
    panel.querySelector('output').value='Average wait '+mean.toFixed(1)+' min · Finish at '+end+' min';
    const first=document.createElement('span');first.textContent='0';
    panel.querySelector('.axis').replaceChildren(first,limit+' min');
  });
  const table=document.querySelector('tbody');table.replaceChildren();
  times.forEach((_,i)=>{
    const row=table.insertRow();
    row.insertCell().textContent=i+1;
    plans.forEach(plan=>row.insertCell().textContent=plan.tickets[i].wait);
  });
}
menu.onchange=compare;compare();
