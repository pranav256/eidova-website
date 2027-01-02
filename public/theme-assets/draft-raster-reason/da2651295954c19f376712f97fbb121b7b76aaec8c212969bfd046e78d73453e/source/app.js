const inks = [...document.querySelectorAll('.inks button')];
const wards = [...document.querySelectorAll('.map button')];
const areas = document.querySelectorAll('svg path');
const undo = document.querySelector('#undo');
const clear = document.querySelector('#clear');
const names = wards.map(key => key.firstChild.textContent.trim());
const edges = names.slice(0, 5).flatMap((name, i) => [[i, (i + 1) % 5], [i, 5]]);
const colours = Array(6).fill(0);
const moves = [];
let ink = 1;
function render() {
  inks.forEach((key, i) => key.setAttribute('aria-pressed', i + 1 === ink));
  wards.forEach((key, i) => {
    const number = colours[i];
    key.querySelector('b').textContent = number || '–';
    key.setAttribute('aria-label', names[i] + ', ' + (number ? inks[number - 1].textContent : 'unpainted'));
    areas[i].dataset.ink = number;
  });
  const clash = edges.find(([a, b]) => colours[a] && colours[a] === colours[b]);
  const filled = colours.filter(Boolean).length;
  document.querySelector('#count').textContent = filled + ' of 6 wards painted';
  const hint = document.querySelector('#hint');
  if (clash) {
    hint.textContent = names[clash[0]] + ' and ' + names[clash[1]] + ' share a border. Change one of their inks.';
  } else if (filled === 6) {
    hint.textContent = 'Map complete. All ten borders separate different inks.';
  } else {
    hint.textContent = 'Choose a ward for ink ' + inks[ink - 1].textContent + '.';
  }
  clear.disabled = undo.disabled = !moves.length;
}
function paint(i) {
  if (colours[i] === ink) return;
  moves.push([i, colours[i]]);
  colours[i] = ink;
  render();
}
inks.forEach((key, i) => key.addEventListener('click', () => {
  ink = i + 1;
  render();
}));
wards.forEach((key, i) => {
  key.addEventListener('click', () => paint(i));
  areas[i].addEventListener('click', () => paint(i));
});
undo.addEventListener('click', () => {
  const [i, previous] = moves.pop();
  colours[i] = previous;
  render();
  wards[i].focus();
});
clear.addEventListener('click', () => {
  moves.length = 0;
  colours.fill(0);
  ink = 1;
  render();
  inks[0].focus();
});
render();
