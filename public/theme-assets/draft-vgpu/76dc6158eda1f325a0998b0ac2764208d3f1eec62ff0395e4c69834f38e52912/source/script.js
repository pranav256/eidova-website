const element = id => document.getElementById(id);
const sample = element('sample');
const slider = element('stretch');
const hint = element('hint');
const shifts = [6, 13, 3];
const hydrogen = [410.2, 434, 486.1, 656.3];
const solved = new Set();
const systemAppearance = matchMedia('(prefers-color-scheme: dark)');
let appearanceChosen = false;

function setAppearance(dark) {
  document.documentElement.dataset.mode = dark ? 'dark' : 'light';
  element('mode').textContent = dark ? 'Light mode' : 'Dark mode';
}
setAppearance(systemAppearance.matches);
systemAppearance.addEventListener('change', event => {
  if (!appearanceChosen) setAppearance(event.matches);
});

function spectrum(group, label, percent) {
  const wavelengths = hydrogen.map(line => line * (1 + percent / 100));
  element(label).textContent = wavelengths[3].toFixed(1) + ' nm';
  element(group).replaceChildren(...wavelengths.map(line => {
    const bar = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    bar.setAttribute('x', (line - 380) * 2 - 2);
    bar.setAttribute('width', 4);
    bar.setAttribute('height', 80);
    return bar;
  }));
}

function adjust() {
  spectrum('trial', 'reference', slider.valueAsNumber);
  element('amount').value = slider.value + '%';
  slider.setAttribute('aria-valuetext', slider.value + ' percent');
  hint.textContent = 'Compare the rightmost line in each row.';
}

function observe() {
  spectrum('fixed', 'observed', shifts[sample.selectedIndex]);
  slider.value = 0;
  adjust();
}

element('check').onclick = () => {
  const target = shifts[sample.selectedIndex];
  if (slider.valueAsNumber !== target) {
    hint.textContent = slider.valueAsNumber < target ? 'The lower lines are too far left. Increase the stretch.' : 'The lower lines are too far right. Reduce the stretch.';
    return;
  }
  solved.add(sample.value);
  element('progress').textContent = `${solved.size} of 3 measured`;
  const next = solved.size === 3 ? 'All three galaxies measured.' : 'Choose another galaxy to compare.';
  hint.textContent = `${sample.value} matches at z = ${(target / 100).toFixed(2)}. ${next}`;
};
element('mode').onclick = () => {
  appearanceChosen = true;
  setAppearance(document.documentElement.dataset.mode !== 'dark');
};
slider.oninput = adjust;
sample.onchange = observe;
observe();
