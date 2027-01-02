const stops = document.querySelectorAll('.guide article');
const previous = document.querySelector('#previous');
const next = document.querySelector('#next');
const end = document.querySelector('#end');
let position = 0;

function visit(index) {
  const count = Number(document.querySelector('[name=time]:checked').value);
  position = index;
  const finished = position === count;
  const current = stops[Math.min(position, count - 1)];
  for (const stop of stops) stop.hidden = stop !== current;
  document.querySelector('#marker').setAttribute('transform', `translate(${current.dataset.point})`);
  document.querySelector('#location').textContent = current.querySelector('h2').textContent;
  document.querySelector('#progress').textContent = finished ? 'Walk complete' : `Stop ${position + 1} of ${count}`;
  end.hidden = !finished;
  previous.hidden = position === 0;
  next.textContent = finished ? 'Walk again ↻' : position === count - 1 ? 'Finish walk →' : 'Next stop →';
}

document.querySelector('fieldset').addEventListener('change', () => visit(0));
next.addEventListener('click', () => visit(end.hidden ? position + 1 : 0));
previous.addEventListener('click', () => {
  visit(position - 1);
  if (previous.hidden) next.focus();
});
visit(0);
