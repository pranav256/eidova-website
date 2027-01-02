const form = document.querySelector('form');
const pass = document.getElementById('pass');
const route = document.getElementById('route');
const save = document.getElementById('save');
const statusLine = document.getElementById('status');

form.addEventListener('change', event => {
  const hour = event.target.name;
  document.getElementById('time').textContent = `${hour}:00`;
  document.getElementById('wheel').setAttribute('transform', `rotate(${(Number(hour) - 19) * 30} 220 220)`);
  if (route.childElementCount) {
    route.replaceChildren();
    save.hidden = true;
    save.removeAttribute('href');
    statusLine.textContent = 'Your choices changed. Make a new pass to update the itinerary.';
  }
});

form.addEventListener('submit', event => {
  event.preventDefault();
  const plan = ['Fellbank Observatory | Night Circuit', '16 October 2027 | Personal plan only. No admission rights.'];
  route.replaceChildren();
  for (const choice of form.querySelectorAll('input:checked')) {
    const stop = document.createElement('li');
    const hour = document.createElement('strong');
    const room = choice.closest('label').querySelector('small').textContent;
    hour.textContent = `${choice.name}:00`;
    stop.append(hour, ` ${choice.value} · ${room}`);
    route.append(stop);
    plan.push(stop.textContent);
  }
  save.href = 'data:text/plain;charset=utf-8,' + encodeURIComponent(plan.join('\n'));
  save.hidden = false;
  statusLine.textContent = 'Three stops planned. This pass does not reserve admission.';
  pass.focus();
});
