const prints = [
  ['hoof','By the reeds','Two pointed halves meet at the top.','Deer','Look for a divided hoof.'],
  ['web','On the slipway','Three tips spread out from a broad heel.','Duck','Which foot can push against water?'],
  ['hand','Near the stones','Five narrow fingers leave a small handprint.','Raccoon','Count all five long fingers.'],
  ['pad','On the towpath','Four oval marks sit above a large pad.','Dog','Count four toes above the pad.']
];
const get = id => document.getElementById(id);
const buttons = [...document.querySelectorAll('#animals button')];
const list = document.querySelector('ol').children;
let index = 0;
function show() {
  const [,spot,clue] = prints[index];
  prints.forEach(([id],i) => get(id).toggleAttribute('hidden',i !== index));
  get('location').textContent = 'Print '+(index+1)+' of 4';
  get('spot').textContent = spot;
  get('desc').textContent = get('clue').textContent = clue;
  get('message').textContent = 'Choose the closest match.';
  buttons.forEach(button => button.setAttribute('aria-pressed',false));
  get('next').disabled = true;
  get('next').textContent = index === 3 ? 'New walk' : 'Next print';
}
buttons.forEach(button => button.onclick = () => {
  const [,,,answer,hint] = prints[index];
  const correct = button.textContent === answer;
  buttons.forEach(key => key.setAttribute('aria-pressed',key === button));
  get('message').textContent = correct ? 'Correct. '+answer+' added to your notebook.' : hint+' Try again.';
  if (correct) list[index].textContent = answer;
  get('next').disabled = !correct;
});
get('next').onclick = () => {
  index = (index+1)%prints.length;
  if (!index) Array.from(list).forEach(item => item.textContent = 'Unknown');
  show();
  buttons[0].focus();
};
show();
