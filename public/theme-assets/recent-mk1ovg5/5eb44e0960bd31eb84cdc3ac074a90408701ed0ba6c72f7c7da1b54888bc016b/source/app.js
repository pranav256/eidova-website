const steps = [...document.querySelectorAll('#strip button')];
const notes = [
  'The sky and the sun merge. The paper has barely darkened.',
  'Look for the faint edge of the sun and the pale distant ridge.',
  'The snow stays bright and both rows of trees are visible.',
  'Deep shadows bring the distant trees closer to the foreground.',
  'The two rows of trees merge and the snow turns grey.'
];
const print = document.querySelector('figure');
function inspect(step, index) {
  print.dataset.seconds = step.dataset.seconds;
  document.querySelector('#seconds').textContent = step.dataset.seconds + ' seconds';
  document.querySelector('#detail').textContent = notes[index];
  steps.forEach(key => key.setAttribute('aria-pressed', key === step));
}
steps.forEach((step,i) => step.addEventListener('click', () => inspect(step,i)));
document.querySelector('#keep').addEventListener('click', () => {
  document.querySelector('#saved').textContent = 'Marked for printing at ' + print.dataset.seconds + ' seconds.';
});
inspect(steps[2], 2);
