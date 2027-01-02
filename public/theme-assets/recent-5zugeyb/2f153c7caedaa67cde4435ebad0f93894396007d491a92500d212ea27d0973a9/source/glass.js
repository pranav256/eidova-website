const left = document.querySelector('#left');
const right = document.querySelector('#right');
const lights = document.querySelector('#lights');
const windows = document.querySelector('.windows');

function compare() {
  for (const shade of [left, right]) shade.closest('figure').dataset.glass = shade.value;
  const names = [left, right].map(shade => shade.selectedOptions[0].textContent);
  const lit = windows.classList.contains('lit');
  lights.setAttribute('aria-pressed', String(lit));
  document.querySelector('#pairing').textContent = `${names.join(' and ')}. Lights ${lit ? 'on' : 'off'}.`;
}

document.querySelector('.tools').hidden = false;
left.disabled = right.disabled = false;
windows.addEventListener('change', compare);
lights.addEventListener('click', () => {
  windows.classList.toggle('lit');
  compare();
});
document.querySelector('#swap').addEventListener('click', () => {
  [left.value, right.value] = [right.value, left.value];
  compare();
});
compare();
