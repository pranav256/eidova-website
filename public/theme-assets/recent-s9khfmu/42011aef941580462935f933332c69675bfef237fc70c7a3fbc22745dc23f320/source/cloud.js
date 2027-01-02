const descriptions = {
  stratus: 'Stratus forms low layers that soften the garden horizon.',
  cumulus: 'Cumulus rises in bright heaps with a fairly level base.',
  cirrus: 'Cirrus appears as high strands of ice crystals that trail in the wind.',
  clear: 'Clear sky. Choose another outline to compare it with the hills.'
};
const controls = document.querySelectorAll('.switcher button');
function show(form) {
  for (const item of controls) item.setAttribute('aria-pressed', String(item.value === form));
  for (const cloud of document.querySelectorAll('[data-form]')) cloud.style.display = cloud.dataset.form === form ? '' : 'none';
  document.querySelector('#sky').dataset.sky = form;
  document.querySelector('#shape-title').textContent = form === 'clear' ? 'A clear garden sky' : `Garden sky with ${form}`;
  document.querySelector('#shape-description').textContent = descriptions[form];
  document.querySelector('output').value = descriptions[form];
}
for (const button of controls) button.addEventListener('click', () => show(button.value));
document.querySelector('#again').addEventListener('click', () => show('clear'));
