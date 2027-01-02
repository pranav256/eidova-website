const board = document.querySelector('#board');
const message = document.querySelector('[role=status]');
const positions = [12,20,6,19,2];
let round = 0;
let answers;
function start() {
  const origin = positions[round];
  board.replaceChildren();
  answers = [];
  for(let i=0;i<25;i++){
    const square = document.createElement('button');
    const label = 'abcde'[i%5]+(5-Math.floor(i/5));
    square.innerHTML = '<small>'+label+'</small><span></span>';
    if(i===origin){
      square.setAttribute('aria-label','Knight on '+label);
      square.disabled = true;
      square.append(document.querySelector('template').content.cloneNode(true));
      document.querySelector('#number').textContent = 'Puzzle '+(round+1)+' of 5 · Knight on '+label;
    }else{
      square.setAttribute('aria-label',label);
      square.setAttribute('aria-pressed','false');
      const dx = Math.abs(i%5-origin%5), dy = Math.abs(Math.floor(i/5)-Math.floor(origin/5));
      if(dx*dy===2) answers.push(square);
      square.onclick = () => {
        mark(square,square.getAttribute('aria-pressed')!=='true');
        message.textContent = selected().length+' marked';
      };
    }
    board.append(square);
  }
  message.textContent = 'No squares marked yet.';
}
function selected(){ return [...board.querySelectorAll('[aria-pressed=true]')]; }
function mark(button,on){
  button.setAttribute('aria-pressed',on);
  button.querySelector('span').textContent = on ? '●' : '';
}
document.querySelector('#check').onclick = () => {
  const picked = selected();
  const right = picked.filter(square=>answers.includes(square)).length;
  message.textContent = right===answers.length && right===picked.length ? 'Correct. You found all '+right+' moves.' : right+' correct, '+(picked.length-right)+' extra, '+(answers.length-right)+' still to find.';
};
document.querySelector('#show').onclick = () => {
  selected().forEach(square=>mark(square,false));
  answers.forEach(square=>mark(square,true));
  message.textContent = 'Legal moves from here include only '+answers.map(s=>s.getAttribute('aria-label')).join(', ')+'.';
};
document.querySelector('#next').onclick = () => { round = (round+1)%positions.length; start(); };
start();
