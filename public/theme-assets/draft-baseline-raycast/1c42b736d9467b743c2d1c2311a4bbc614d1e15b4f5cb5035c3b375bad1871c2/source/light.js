const form = document.querySelector('form');
const goal = document.querySelector('#goal');
const feedback = document.querySelector('#feedback');
const sliders = [...form.querySelectorAll('input')];
const target = () => goal.value.split(',').map(Number);

function render() {
  const levels = sliders.map(slider => slider.valueAsNumber);
  const wanted = target();
  sliders.forEach((slider, i) => {
    slider.labels[0].querySelector('output').textContent = levels[i];
    const channel = levels.map((level, j) => i === j ? level : 0);
    document.getElementById(slider.id[0]).setAttribute('fill', `rgb(${channel.join(',')})`);
  });
  document.querySelector('#hex').textContent = window.rgbToHex(levels);
  document.querySelector('#sample').style.backgroundColor = `rgb(${wanted.join(',')})`;
  document.querySelector('#answer').textContent = `Red ${wanted[0]}, green ${wanted[1]}, blue ${wanted[2]}.`;
  feedback.textContent = 'Check your mix for a hint.';
}

document.querySelector('#check').addEventListener('click', () => {
  const wanted = target();
  const hints = sliders.flatMap((slider, i) => {
    const delta = wanted[i] - slider.valueAsNumber;
    return delta ? [`${delta > 0 ? 'Raise' : 'Lower'} ${slider.id} by ${Math.abs(delta)}.`] : [];
  });
  feedback.textContent = hints.length ? hints.join(' ') : `Exact match for ${goal.selectedOptions[0].textContent}. Choose another target to try again.`;
});

goal.addEventListener('change', render);
form.addEventListener('input', render);
form.addEventListener('reset', event => {
  event.preventDefault();
  for (const slider of sliders) slider.value = slider.defaultValue;
  render();
});
form.hidden = false;
render();
