const phases = [
  ['New moon', 'The sunlit side faces away from Earth.'],
  ['Waxing crescent', 'A thin arc grows along the right edge.'],
  ['First quarter', 'Half the disk shines after a quarter of the orbit.'],
  ['Waxing gibbous', 'More than half is bright. Full moon comes next.'],
  ['Full moon', 'The sunlit half faces Earth.'],
  ['Waning gibbous', 'Darkness spreads from the right edge.'],
  ['Last quarter', 'The left half shines. A quarter of the orbit remains.'],
  ['Waning crescent', 'The last bright sliver fades toward new moon.']
];
const slider = document.querySelector('#phase');
function showPhase() {
  const i = slider.valueAsNumber;
  const [name, explanation] = phases[i];
  const radius = [150, 106, 0, 106][i % 4];
  const edge = i <= 4 ? 1 : 0;
  const curve = i >= 3 && i <= 4 || i === 7 ? 1 : 0;
  document.querySelector('#light').setAttribute('d', `M200 50A150 150 0 0 ${edge} 200 350A${radius} 150 0 0 ${curve} 200 50`);
  slider.setAttribute('aria-valuetext', name);
  document.querySelector('svg').setAttribute('aria-label', name + ' Moon');
  document.querySelector('figcaption h2').textContent = name;
  document.querySelector('figcaption p').textContent = explanation;
}
slider.addEventListener('input', showPhase);
showPhase();
for (const button of document.querySelectorAll('#quiz button')) {
  button.addEventListener('click', () => {
    document.querySelector('[role=status]').textContent = button.textContent === phases[3][0]
      ? 'Correct. The bright part grows beyond half before the full moon.'
      : 'Try again. Look for a growing Moon between half and full.';
  });
}
