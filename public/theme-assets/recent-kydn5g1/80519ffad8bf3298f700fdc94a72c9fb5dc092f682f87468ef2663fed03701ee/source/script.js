const jacket = ['Kite','Toast','Duck'];
const club = ['Radio','Sock','Whale'];
const trays = [jacket, club];
const choice = document.querySelector('#choice');
const swap = document.querySelector('#swap');
const undo = document.querySelector('#undo');
const historyList = document.querySelector('ol');
const swaps = [];
const picks = [null, null];
const buttons = [...document.querySelectorAll('.tray')].map((tray, side) => trays[side].map((_, index) => {
  const button = document.createElement('button');
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 100 100');
  svg.setAttribute('aria-hidden','true');
  svg.append(document.createElementNS(svg.namespaceURI,'use'));
  button.append(svg, document.createElement('span'));
  button.addEventListener('click', () => {
    picks[side] = picks[side] === index ? null : index;
    const [a,b] = picks;
    render(a === null && b === null ? 'Choose your first pin.' : a === null ? `Pick a pin for ${club[b]}.` : b === null ? `Offer ${jacket[a]} for a club pin.` : `${jacket[a]} for ${club[b]}?`);
  });
  tray.append(button);
  return button;
}));
function render(message) {
  buttons.forEach((row, side) => row.forEach((button, i) => {
    const name = trays[side][i];
    button.querySelector('use').setAttribute('href','#' + name.toLowerCase());
    button.querySelector('span').textContent = name;
    button.setAttribute('aria-pressed',String(picks[side] === i));
  }));
  choice.textContent = message;
  swap.disabled = picks.includes(null);
  undo.disabled = swaps.length === 0;
  document.querySelector('#empty').hidden = swaps.length > 0;
}
function exchange(a, b) {
  [jacket[a],club[b]] = [club[b],jacket[a]];
  picks.fill(null);
  buttons[0][a].focus();
}
swap.addEventListener('click', () => {
  const [a,b] = picks;
  swaps.push([a,b]);
  const record = document.createElement('li');
  record.textContent = `Gave ${jacket[a]} and received ${club[b]}.`;
  historyList.prepend(record);
  exchange(a,b);
  render(`${jacket[a]} is on your jacket.`);
});
undo.addEventListener('click', () => {
  const [a,b] = swaps.pop();
  historyList.firstElementChild.remove();
  exchange(a,b);
  render(`${jacket[a]} is back on your jacket.`);
});
render(choice.textContent);
const scheme = matchMedia('(prefers-color-scheme: dark)');
function appearance() {
  document.documentElement.dataset.mode = new URLSearchParams(location.search).get('mode') || (scheme.matches ? 'dark' : 'light');
}
scheme.addEventListener('change', appearance);
appearance();
