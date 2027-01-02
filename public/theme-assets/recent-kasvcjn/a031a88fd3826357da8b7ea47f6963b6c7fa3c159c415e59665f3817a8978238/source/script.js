const print = document.querySelector('svg');
const art = document.querySelector('.art');
const shapes = [...art.children];
const names = ['square','circle','triangle','bracket'];
const choices = document.querySelector('.options');
const buttons = [...choices.children];
const begin = document.querySelector('#begin');
const next = document.querySelector('#next');
const statusLine = document.querySelector('[role=status]');
let order = [0,1,2,3];
let hiddenShape = -1;
let rounds = 0, correct = 0;
function paint(){
  const labels = shapes.map((shape,i)=>{
    const hidden = i===hiddenShape;
    shape.classList.toggle('missing',hidden);
    shape.setAttribute('fill','var(--ink-'+order[i]+')');
    return (hidden?'Blank':buttons[order[i]].textContent)+' '+names[i];
  });
  print.setAttribute('aria-label',labels.join(', '));
  document.querySelector('#score').textContent = correct+' correct in '+rounds+(rounds===1?' round':' rounds');
}
function study(){
  const previous = order.join('');
  for(let i=3;i>0;i--){
    const j = Math.floor(Math.random()*(i+1));
    [order[i],order[j]] = [order[j],order[i]];
  }
  if(order.join('')===previous) order.push(order.shift());
  art.setAttribute('transform',rounds%2?'translate(600 0) scale(-1 1)':'');
  hiddenShape = -1;
  next.hidden = choices.hidden = true;
  begin.hidden = false;
  statusLine.textContent = 'Study the painting. When you’re ready, hide one colour.';
  document.querySelector('figcaption').textContent = 'Print '+String(rounds+1).padStart(2,'0');
  paint();
}
begin.onclick = () => {
  hiddenShape = Math.floor(Math.random()*4);
  begin.hidden = true;
  choices.hidden = false;
  statusLine.textContent = 'Which ink is missing from the '+names[hiddenShape]+'?';
  paint();
  buttons[0].focus();
};
buttons.forEach((button,i)=>button.onclick = () => {
  if(hiddenShape<0) return;
  const answer = order[hiddenShape];
  rounds++;
  if(answer===i) correct++;
  statusLine.textContent = (answer===i?'Correct. ':'Try another print. ')+'The '+names[hiddenShape]+' was '+buttons[answer].textContent.toLowerCase()+'.';
  hiddenShape = -1;
  choices.hidden = true;
  next.hidden = false;
  paint();
  next.focus();
});
next.onclick = () => { study(); begin.focus(); };
document.querySelector('#reset').onclick = () => { rounds=correct=0; study(); begin.focus(); };
study();
