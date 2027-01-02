const get = selector => document.querySelector(selector);
const scheme = matchMedia('(prefers-color-scheme: dark)');
const mode = new URLSearchParams(location.search).get('mode');
function appearance() {
  document.documentElement.dataset.mode = ['dark', 'light'].includes(mode) ? mode : scheme.matches ? 'dark' : 'light';
}
scheme.addEventListener('change', appearance);
appearance();

const colours = [
  ['Amber', '#ffc567'], ['Lagoon', '#4ed4ca'], ['Iris', '#ac89ff'],
  ['Coral', '#fc7a79'], ['Cobalt', '#648df8'], ['Pearl', '#fff1cf']
];
const panes = [
  ['Upper left', 'M0 141A141 141 0 0 1 70.5 18.89L141 141Z'],
  ['Crown', 'M70.5 18.89A141 141 0 0 1 211.5 18.89L141 141Z'],
  ['Upper right', 'M211.5 18.89A141 141 0 0 1 282 141L141 141Z'],
  ['Middle left', 'M0 141H141Q48 170 91 259H0Z'],
  ['Centre', 'M141 141Q234 170 191 259H91Q48 170 141 141Z'],
  ['Middle right', 'M141 141H282V259H191Q234 170 141 141Z'],
  ['Lower left', 'M0 259H91L111 375H0Z'],
  ['Base', 'M91 259H191L171 375H111Z'],
  ['Lower right', 'M191 259H282V375H171Z']
];
const original = [2, 0, 2, 4, 5, 4, 1, 3, 1];
const changes = [];
let glass = original;
let brush = 3;
const swatches = colours.map(([name, colour], index) => {
  const button = document.createElement('button');
  button.style.setProperty('--paint', colour);
  button.textContent = name;
  button.onclick = () => choose(index);
  get('.palette').append(button);
  return button;
});
function choose(index) {
  brush = index;
  swatches.forEach((button, i) => button.setAttribute('aria-pressed', String(i === brush)));
  get('output').textContent = colours[brush][0] + ' selected.';
}
const drawing = get('#window');
drawing.innerHTML = panes.map(([, d]) => `<path role="button" tabindex="0" d="${d}"/>`).join('');
const pieces = [...drawing.children];
function render() {
  const shapes = panes.map(([name, d], i) => {
    const [label, colour] = colours[glass[i]];
    pieces[i].setAttribute('fill', colour);
    pieces[i].setAttribute('aria-label', `${name} pane, ${label}`);
    return `<path d="${d}" fill="${colour}"/>`;
  }).join('');
  get('#reflection').innerHTML = shapes;
  get('#undo').disabled = changes.length === 0;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 290 383" width="580" height="766"><title>Lantern Court</title><g stroke="#17182e" stroke-width="6" stroke-linejoin="round">${shapes}</g></svg>`;
  get('#save').href = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
function apply(next, message) {
  if (next.some((colour, i) => colour !== glass[i])) {
    changes.push(glass);
    glass = next;
    render();
  }
  get('output').textContent = message;
}
pieces.forEach((piece, index) => {
  piece.onclick = () => apply(glass.map((colour, i) => i === index ? brush : colour), `${panes[index][0]} pane in ${colours[brush][0]}.`);
  piece.onkeydown = event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      piece.onclick();
    }
  };
});
get('#restore').onclick = () => apply(original, 'Original window restored.');
get('#undo').onclick = () => {
  glass = changes.pop();
  render();
  get('output').textContent = 'Last change undone.';
  if (!changes.length) swatches[brush].focus({ preventScroll: true });
};
choose(brush);
render();
