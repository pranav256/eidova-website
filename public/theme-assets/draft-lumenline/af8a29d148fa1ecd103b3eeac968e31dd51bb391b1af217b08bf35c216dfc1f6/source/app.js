const stops = [...document.querySelectorAll('li')];
const landings = ['110 343', '369 153', '624 45'];
const form = document.querySelector('form');
const select = document.querySelector('#crates');
const back = document.querySelector('#back');
const deliveries = [];
function update() {
  const current = deliveries.length;
  const stock = 12 - deliveries.reduce((sum, crates) => sum + crates, 0);
  const done = current === stops.length;
  const location = done ? 'End of the run' : stops[current].firstChild.textContent.trim();
  document.querySelector('#boat').setAttribute('transform', `translate(${landings[Math.min(current, 2)]})`);
  document.querySelector('#map-title').textContent = `Canal from Mill Yard through Old Weir to East Lock. ${location}.`;
  document.querySelector('#load').textContent = `${location}. Crates aboard: ${stock}.`;
  const errors = [];
  stops.forEach((stop, i) => {
    stop.setAttribute('aria-current', i === current ? 'step' : 'false');
    const label = stop.querySelector('span');
    const diners = parseInt(label.textContent, 10);
    label.textContent = `${diners} people`;
    if (i < current) {
      label.textContent += ` · ${deliveries[i]} delivered`;
      if (deliveries[i] * 6 !== diners) errors.push(stop.firstChild.textContent.trim());
    }
  });
  form.hidden = done;
  back.disabled = !current;
  document.querySelector('label').textContent = `Crates for ${location}`;
  select.replaceChildren();
  for (let n = 0; n <= stock; n++) select.add(new Option(String(n), String(n)));
  document.querySelector('#note').textContent = errors.length ? `Check the delivery at ${errors.join(', ')}.` : done ? 'All 72 diners supplied. The barge is empty.' : '';
}
form.addEventListener('submit', event => {
  event.preventDefault();
  deliveries.push(Number(select.value));
  update();
  (form.hidden ? back : select).focus();
});
back.addEventListener('click', () => {
  const previous = deliveries.pop();
  update();
  select.value = String(previous);
  select.focus();
});
document.querySelector('#reset').addEventListener('click', () => { deliveries.length = 0; update(); });
document.querySelector('#night').addEventListener('click', event => {
  const night = document.documentElement.dataset.mode === 'light';
  event.currentTarget.setAttribute('aria-pressed', String(night));
  document.documentElement.dataset.mode = night ? 'dark' : 'light';
});
update();
