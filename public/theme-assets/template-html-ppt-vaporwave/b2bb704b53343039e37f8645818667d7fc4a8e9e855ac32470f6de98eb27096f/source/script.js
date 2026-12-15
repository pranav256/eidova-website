const get = id => document.getElementById(id);
const parts = ['boot', 'wheel', 'lace'].map(get);
const figure = document.querySelector('figure');
function paint() {
  for (const part of parts) figure.style.setProperty(`--${part.id}`, `var(--${part.value})`);
  const [boot, wheels, laces] = parts.map(part => part.selectedOptions[0].textContent);
  const spec = `${boot} boot. ${wheels} wheels. ${laces} laces.`;
  get('spec').textContent = spec;
  get('drawing').textContent = `${figure.classList.contains('left') ? 'Left' : 'Right'} skate. ${spec}`;
  get('price').textContent = get('wheel').value === 'cyan' ? '$138 per pair' : '$156 per pair';
}
get('parts').addEventListener('change', paint);
get('flip').addEventListener('click', () => {
  const left = figure.classList.toggle('left');
  get('flip').setAttribute('aria-pressed', String(left));
  get('flip').textContent = left ? 'Show right skate' : 'Show left skate';
  paint();
});
get('reset').addEventListener('click', () => {
  for (const part of parts) part.selectedIndex = 0;
  paint();
});
paint();
