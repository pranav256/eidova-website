const stands = [...document.querySelectorAll('.bench button')];
const size = document.querySelector('#size');
const undo = document.querySelector('#undo');
const moves = [];
let piles, lifted;

function render(message) {
  const won = piles[2].length === Number(size.value);
  stands.forEach((button, i) => {
    const letter = 'ABC'[i];
    button.replaceChildren(letter);
    button.setAttribute('aria-pressed', String(lifted === i));
    button.setAttribute('aria-label', `${letter}${piles[i].map(value => ' ' + value).join('')}, ${piles[i].length ? 'bottom to top' : 'empty'}`);
    for (const value of piles[i]) {
      const disc = document.createElement('span');
      disc.textContent = ' ' + value;
      disc.style.width = `${29 + value * 13}%`;
      disc.dataset.size = value;
      button.append(disc);
    }
  });
  undo.disabled = !moves.length && lifted === null;
  document.querySelector('#count').textContent = `${moves.length} ${moves.length === 1 ? 'move' : 'moves'} · Best possible ${2 ** Number(size.value) - 1}`;
  document.querySelector('#message').textContent = won ? `Complete in ${moves.length} moves. Try another size.` : message;
}
function start() {
  piles = [Array.from({length:Number(size.value)}, (_,i) => Number(size.value) - i), [], []];
  lifted = null;
  moves.length = 0;
  render('Start on A. A larger disc cannot rest on a smaller one.');
}
stands.forEach((button,i) => button.addEventListener('click', () => {
  if (piles[2].length === Number(size.value)) return;
  if (lifted === null) {
    if (!piles[i].length) return render('This stand is empty. Choose a disc to lift.');
    lifted = i;
    return render(`Disc ${piles[i].at(-1)} lifted. Where should it go?`);
  }
  if (lifted === i) {
    lifted = null;
    return render('Disc put back.');
  }
  if (piles[i].at(-1) < piles[lifted].at(-1)) return render('Too large. Choose a different stand.');
  piles[i].push(piles[lifted].pop());
  moves.push([lifted,i]);
  lifted = null;
  render(`Disc ${piles[i].at(-1)} landed on ${'ABC'[i]}.`);
}));
undo.addEventListener('click', () => {
  if (lifted === null) {
    const [from,to] = moves.pop();
    piles[from].push(piles[to].pop());
  }
  lifted = null;
  render('Previous position restored.');
});
size.addEventListener('change', start);
document.querySelector('#reset').addEventListener('click', start);
const scheme = matchMedia('(prefers-color-scheme: dark)');
function appearance() {
  document.documentElement.dataset.mode = new URLSearchParams(location.search).get('mode') || (scheme.matches ? 'dark' : 'light');
}
scheme.addEventListener('change', appearance);
appearance();
start();
