const form = document.querySelector('form');
const width = document.querySelector('#width');
const results = document.querySelectorAll('[data-size]');
const summary = document.querySelector('output');
function clearResults() {
  summary.textContent = '';
  for (const result of results) result.textContent = '';
}
form.addEventListener('input', clearResults);
form.addEventListener('reset', clearResults);
form.addEventListener('submit', event => {
  event.preventDefault();
  let count = 0;
  for (const result of results) {
    const gap = Math.round((width.valueAsNumber - Number(result.dataset.size)) * 10) / 10;
    if (gap > 0) count++;
    result.textContent = gap > 0 ? `${gap} cm to spare` : gap === 0 ? 'No clearance' : `${-gap} cm too wide`;
  }
  summary.textContent = `${count} of 3 have width to spare. Check the collection notes.`;
});
form.hidden = false;
