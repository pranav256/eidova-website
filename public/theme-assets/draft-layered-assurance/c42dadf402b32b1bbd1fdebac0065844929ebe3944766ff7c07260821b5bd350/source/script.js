const get = selector => document.querySelector(selector);
const system = matchMedia('(prefers-color-scheme: dark)');
const mode = new URLSearchParams(location.search).get('mode');
function appearance() {
  document.documentElement.dataset.mode = ['dark', 'light'].includes(mode) ? mode : system.matches ? 'dark' : 'light';
}
system.addEventListener('change', appearance);
appearance();

const target = [false, false, true, false, true, false, false];
const colours = ['lavender', 'mint', 'peach', 'blue', 'peach', 'mint', 'lavender'];
const direction = across => across ? 'Cross' : 'Long';
let plies;
let pressed;
const layers = get('#layers');
layers.innerHTML = colours.map((colour, i) => `
  <g id="sheet${i}" class="sheet">
    <g transform="rotate(-19) skewX(24) scale(1 .78)">
      <use href="#shape" fill="var(--wood)" y="7"/>
      <use href="#shape" fill="var(--${colour})" stroke="var(--wood)" stroke-width="1.5"/>
      <use href="#shape" class="texture"/>
      <g fill="var(--wood)"><use href="#mount" x="-136"/><use href="#mount" x="136"/></g>
      <text x="-187" y="7" font-size="20" fill="var(--wood)">${i + 1}</text>
    </g>
  </g>`).reverse().join('');

const controls = target.map((across, i) => {
  const row = document.createElement('li');
  row.innerHTML = `<span style="background:var(--${colours[i]})">${i + 1}</span><button></button><span>${direction(across)}</span>`;
  const button = row.querySelector('button');
  button.onclick = () => {
    plies[i] = !plies[i];
    update();
  };
  get('ol').append(row);
  return button;
});

function update() {
  const matches = plies.filter((value, i) => value === target[i]).length;
  controls.forEach((button, i) => {
    const correct = plies[i] === target[i];
    button.textContent = (plies[i] ? '↕ Cross' : '↔ Long') + (correct ? ' ✓' : '');
    button.setAttribute('aria-label', `Layer ${i + 1}, ${direction(plies[i])}, target ${direction(target[i])}. Turn grain`);
    button.disabled = pressed;
    button.closest('li').classList.toggle('matched', correct);
    const sheet = get('#sheet' + i);
    sheet.style.transform = `translate(270px, ${pressed ? 238 + i * 7 : 110 + i * 51}px)`;
    sheet.querySelector('.texture').setAttribute('fill', plies[i] ? 'url(#cross)' : 'url(#long)');
  });
  get('output').textContent = `${matches} of 7 matched`;
  get('#press').disabled = matches !== 7;
  get('#press').textContent = pressed ? 'Separate layers' : 'Press deck';
  get('#view').textContent = pressed ? 'Pressed' : 'Separated';
  get('svg').setAttribute('aria-label', `${get('#view').textContent} maple deck. Grain from top to bottom, ${plies.map(direction).join(', ')}.`);
  get('[role=status]').textContent = pressed ? 'Deck pressed. Separate the layers to edit them.' : matches === 7 ? 'All seven layers line up. Ready to press.' : 'A check mark means the grain matches.';
}
function reset() {
  pressed = false;
  plies = [false, true, false, false, false, true, false];
  update();
}
get('#press').onclick = () => { pressed = !pressed; update(); };
get('#reset').onclick = reset;
reset();
