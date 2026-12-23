const samples = [
  ['Copper', '#e78561'], ['Amber', '#edbd63'], ['Lime', '#afdb64'],
  ['Jade', '#47cbbb'], ['Azure', '#53acf0'], ['Iris', '#9382eb'], ['Orchid', '#d88ada']
];
const angle = document.querySelector('#angle');
const strip = document.querySelector('ol');
const statusLine = document.querySelector('[role=status]');
const clear = document.querySelector('#clear');

function illuminate() {
  const [name, color] = samples[angle.valueAsNumber / 15];
  document.querySelector('#hue').setAttribute('stop-color', color);
  document.querySelector('#sheen').setAttribute('gradientTransform', `rotate(${angle.valueAsNumber - 45} .5 .5)`);
  document.querySelector('#degrees').value = `${angle.value}°`;
  document.querySelector('#color').value = name;
  angle.setAttribute('aria-valuetext', `${angle.value} degrees, ${name}`);
}

angle.addEventListener('input', illuminate);
document.querySelector('#pin').addEventListener('click', () => {
  if ([...strip.children].some(item => item.dataset.angle === angle.value)) {
    statusLine.textContent = 'Already pinned. Try another angle.';
    return;
  }
  if (strip.children.length === 3) {
    statusLine.textContent = 'Clear the strip to begin another set.';
    return;
  }
  const [name, color] = samples[angle.valueAsNumber / 15];
  const item = document.createElement('li');
  item.dataset.angle = angle.value;
  item.style.setProperty('--sample', color);
  item.textContent = `${angle.value}° · ${name}`;
  strip.append(item);
  clear.disabled = false;
  statusLine.textContent = `${strip.children.length} of 3 colors pinned.`;
});
clear.addEventListener('click', () => {
  strip.replaceChildren();
  clear.disabled = true;
  statusLine.textContent = 'Room for three angles.';
  angle.focus();
});
illuminate();
