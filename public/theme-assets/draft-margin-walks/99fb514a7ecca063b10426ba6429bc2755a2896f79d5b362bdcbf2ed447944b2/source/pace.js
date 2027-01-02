const form=document.querySelector('form'),trial=document.querySelector('#trial'),count=document.querySelector('#count');
const entries=[];
function calculate(){
  const result=document.querySelector('output');
  if(!entries.length){
    document.querySelector('#length').textContent='Add a crossing to get your step length.';
    result.value='Waiting for a crossing';return;
  }
  const step=20*entries.length/entries.reduce((sum,n)=>sum+n,0);
  document.querySelector('#length').textContent=(step*100).toFixed(1)+' cm per step'+(entries.length===5?' · Five crossings recorded.':'');
  result.value=count.validity.valid?'About '+(step*count.valueAsNumber).toFixed(1)+' m':'Use a whole count from 0 to 1000000.';
}
function refresh(){
  form.querySelector('button').disabled=entries.length>=5;
  document.querySelector('ol').replaceChildren(...entries.map((n,i)=>{
    const row=document.createElement('li'),remove=document.createElement('button');
    row.textContent='Walk '+(i+1)+' · '+n+' steps';
    remove.textContent='Remove walk '+(i+1);
    remove.onclick=()=>{entries.splice(i,1);refresh();trial.focus()};
    row.append(remove);return row;
  }));
  calculate();
}
form.onsubmit=e=>{
  e.preventDefault();
  if(entries.length>=5)return;
  entries.push(trial.valueAsNumber);refresh();
  if(entries.length<5){trial.focus();trial.select()}else count.focus();
};
count.oninput=calculate;
refresh();
