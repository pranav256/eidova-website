(() => {
  'use strict';
  const preference = matchMedia('(prefers-color-scheme: dark)');
  function applyMode() {
    const mode = new URLSearchParams(location.search).get('mode');
    document.documentElement.dataset.mode = ['dark', 'light'].includes(mode) ? mode : preference.matches ? 'dark' : 'light';
  }
  preference.addEventListener('change', applyMode);
  applyMode();
  const find = selector => document.querySelector(selector);
  const form = find('#experiment-form');
  const diameter = find('#diameter');
  const duration = find('#duration');
  const prediction = find('#prediction');
  const speed = micrometres => 1650 * 9.81 * (micrometres / 1e6) ** 2 / (18 * 0.001);
  const depth = (size, seconds) => Math.min(100, speed(size) * seconds * 100);
  let hasResult = false;
  function mark(selector, centimetres) {
    const y = 40 + centimetres * 4;
    if (selector === '#grain-a') find(selector).setAttribute('cy', y);
    else find(selector).setAttribute('d', `M290 ${y - 10}L300 ${y}L290 ${y + 10}L280 ${y}Z`);
  }
  function clearResult() {
    hasResult = false;
    for (const key of ['speed-a', 'speed-b', 'depth-a', 'depth-b']) find('#' + key).textContent = 'Not run';
    find('#size-b').textContent = diameter.value + ' µm';
    find('#run-label').textContent = 'The table will show model results after you run a comparison.';
    find('#relationship').textContent = 'Try doubling the diameter. Does the settling speed double too?';
    find('#column-description').textContent = 'Both grains start at the surface. Run a comparison to calculate their depths; the same results appear in the table below.';
    mark('#grain-a', 0);
    mark('#grain-b', 0);
  }
  for (const control of [diameter, duration]) control.addEventListener('change', () => {
    const previous = hasResult;
    clearResult();
    prediction.value = '';
    find('#feedback').textContent = previous ? 'Settings changed. The previous result is cleared. Make a new prediction and run again.' : 'Settings changed. Choose a prediction, then run the comparison.';
  });
  prediction.addEventListener('change', () => {
    if (hasResult) clearResult();
    find('#feedback').textContent = 'Prediction changed. Run the comparison to check it.';
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const size = Number(diameter.value);
    const seconds = Number(duration.value);
    if (![10, 20, 40].includes(size) || ![60, 300, 600].includes(seconds) || !['a', 'same', 'b'].includes(prediction.value)) {
      find('#feedback').textContent = 'Choose a listed grain size, observation time and prediction before running.';
      prediction.focus();
      return;
    }
    const a = depth(20, seconds), b = depth(size, seconds);
    const winner = a === b ? 'same' : a > b ? 'a' : 'b';
    find('#speed-a').textContent = (speed(20) * 1000).toFixed(3) + ' mm/s';
    find('#speed-b').textContent = (speed(size) * 1000).toFixed(3) + ' mm/s';
    find('#depth-a').textContent = a.toFixed(1) + ' cm';
    find('#depth-b').textContent = b.toFixed(1) + ' cm';
    find('#size-b').textContent = size + ' µm';
    find('#run-label').textContent = `Observation after ${seconds / 60} minute${seconds === 60 ? '' : 's'}.`;
    find('#relationship').textContent = `B has ${(size / 20).toFixed(1)} times A’s diameter and ${(speed(size) / speed(20)).toFixed(2)} times its terminal speed. Depths are limited by the base of the column.`;
    const result = `A: ${a.toFixed(1)} cm. B: ${b.toFixed(1)} cm. ${winner === 'same' ? 'Both sink equally far.' : winner.toUpperCase() + ' sinks farther.'}`;
    find('#feedback').textContent = (prediction.value === winner ? 'Your prediction matches the model. ' : 'The model gives a different result. ') + result;
    find('#column-description').textContent = result + ' Blue circle is A; ochre diamond is B. Equivalent numeric values are in the observation table.';
    mark('#grain-a', a);
    mark('#grain-b', b);
    hasResult = true;
  });
  form.addEventListener('reset', () => {
    diameter.value = '40';
    duration.value = '300';
    prediction.value = '';
    clearResult();
    find('#feedback').textContent = 'Bench reset. Choose a prediction, then run the comparison.';
  });
  form.reset();
})();
