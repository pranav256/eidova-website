const controls = [...document.querySelectorAll('input')];
const labels = [...document.querySelectorAll('output')];
const statusLine = document.querySelector('[role=status]');
const jobs = ['A','B','C'];
function schedule(lengths,slice){
  const remaining = lengths.slice(), trace = [], completion = [];
  while(remaining.some(Boolean)){
    remaining.forEach((ticks,i)=>{
      if(!ticks) return;
      const used = Math.min(slice,ticks);
      trace.push(...Array(used).fill(jobs[i]));
      remaining[i] -= used;
      if(!remaining[i]) completion[i] = trace.length;
    });
  }
  return {trace,completion};
}
function describe(){
  controls.forEach((input,i)=>{
    labels[i].value = input.value+(input.value==='1'?' tick':' ticks');
  });
  statusLine.textContent = 'Settings changed. Run the schedule to update both traces.';
}
function run(){
  const lengths = controls.slice(0,3).map(input=>input.valueAsNumber);
  const slice = controls[3].valueAsNumber;
  const first = schedule(lengths,Infinity), turns = schedule(lengths,slice);
  document.querySelectorAll('.trace').forEach((row,i)=>{
    const order = i?turns.trace:first.trace;
    row.innerHTML = order.map(letter=>'<span class="'+letter+'">'+letter+'</span>').join('');
  });
  document.querySelector('#duration').textContent = turns.trace.length+' ticks';
  document.querySelector('tbody').innerHTML = jobs.map((job,i)=>'<tr><th scope="row">'+job+'</th><td>'+first.completion[i]+'</td><td>'+turns.completion[i]+'</td></tr>').join('');
  const winner = jobs[turns.completion.indexOf(Math.min(...turns.completion))];
  statusLine.textContent = first.trace.join('')===turns.trace.join('')?'Both schedules have the same order.':'Job A finishes first in arrival order. Job '+winner+' finishes first in round robin.';
}
controls.forEach(input=>input.oninput=describe);
document.querySelector('button').onclick = run;
describe();
run();
