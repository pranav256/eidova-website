const prizes = ['Boston fern', 'Silver pothos', 'Lemon thyme'];
const draw = document.querySelector('#draw');
const historyList = document.querySelector('ol');
const output = document.querySelector('output');
const title = document.querySelector('section h2');
const label = document.querySelector('small');
const next = document.querySelector('#next');
let stubs;
function reset() {
  stubs = Array.from({length:20}, (_, i) => String(i + 1).padStart(2,'0'));
  historyList.replaceChildren();
  output.value = '••';
  label.textContent = 'Prize 01';
  title.textContent = prizes[0];
  next.textContent = 'Draw the first number to begin.';
  draw.disabled = false;
  draw.textContent = 'Draw a stub';
}
draw.onclick = () => {
  const i = historyList.children.length;
  const [number] = stubs.splice(Math.floor(Math.random()*stubs.length),1);
  const item = document.createElement('li');
  item.textContent = prizes[i] + ' · Stub ' + number;
  historyList.append(item);
  label.textContent = 'Prize 0' + (i+1);
  title.textContent = prizes[i];
  output.value = number;
  if (!prizes[i+1] && document.activeElement === draw) document.querySelector('#reset').focus();
  draw.disabled = !prizes[i+1];
  draw.textContent = draw.disabled ? 'Draw complete' : 'Draw next prize';
  next.textContent = draw.disabled ? 'Three winners. The draw is over.' : 'Next prize · ' + prizes[i+1];
};
document.querySelector('#reset').onclick = reset;
reset();
