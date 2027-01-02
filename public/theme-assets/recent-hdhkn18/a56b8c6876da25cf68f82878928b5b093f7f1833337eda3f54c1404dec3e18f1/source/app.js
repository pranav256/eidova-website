const animals = [...document.querySelectorAll('nav button')];
const clues = ['Four toe pads sit ahead of a separate heel pad.', 'Two pointed halves form a narrow cleft.', 'Webbing spans three forward toes.', 'Five toes form a broad arc with long claw marks.'];
const trail = document.querySelector('#trail');
const prints = document.querySelector('#imprints');
let active = 0;
let sequence = false;
function show(index) {
  active = index;
  const animal = animals[index].textContent;
  animals.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
  trail.setAttribute('aria-pressed', String(sequence));
  trail.textContent = sequence ? 'Show one print' : 'Show trail';
  document.querySelector('#caption').textContent = animal;
  document.querySelector('#clue').textContent = clues[index];
  const feature = document.querySelector('select');
  const match = document.querySelector('#match');
  if (feature.value && feature.value !== animal) {
    feature.value = '';
    match.textContent = '';
  }
  document.querySelector('#print-title').textContent = `${animal} ${sequence ? 'trail' : 'print'}. ${clues[index]}`;
  prints.replaceChildren();
  const offset = [11, 22, 48, 33][index];
  for (let i = 0; i < (sequence ? 5 : 1); i++) {
    const mark = document.createElementNS(prints.namespaceURI, 'use');
    mark.setAttribute('href', `#${animal}`);
    mark.setAttribute('transform', sequence ? `translate(${80 + i * 120} ${205 + (i % 2 ? offset : -offset)}) rotate(90) scale(.81)` : 'translate(320 205) scale(2.6)');
    prints.append(mark);
  }
}
animals.forEach((button, i) => button.addEventListener('click', () => show(i)));
trail.addEventListener('click', () => { sequence = !sequence; show(active); });
document.querySelector('select').addEventListener('change', event => {
  const name = event.target.value;
  document.querySelector('#match').textContent = name ? `Possible match in this atlas: ${name}.` : '';
  if (name) show(animals.findIndex(button => button.textContent === name));
});
show(0);
