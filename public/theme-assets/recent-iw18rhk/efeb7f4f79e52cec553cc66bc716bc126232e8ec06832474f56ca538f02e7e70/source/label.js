const form = document.querySelector('form');
const care = document.querySelector('#care');
const dry = {low:'Tumble dry on low heat.', normal:'Tumble dry on normal heat.', none:'Do not tumble dry.'};
const iron = {low:'Iron on low heat.', medium:'Iron on medium heat.', none:'Do not iron.'};

function markDots(id, value, y) {
  const centers = value === 'none' ? [] : value === 'low' ? [35] : [26,44];
  document.querySelector(id).setAttribute('d',centers.map(x=>`M${x} ${y}h.1`).join(' '));
}

function update() {
  const {wash, dry:dryer, iron:press} = form.elements;
  const number = wash.value === 'cool' ? '30' : wash.value === 'warm' ? '40' : '';
  document.querySelector('#temp').textContent = number;
  document.querySelector('#noWash').toggleAttribute('hidden', Boolean(number));
  document.querySelector('#noDry').toggleAttribute('hidden', dryer.value !== 'none');
  document.querySelector('#noIron').toggleAttribute('hidden', press.value !== 'none');
  markDots('#dryDots',dryer.value,35);
  markDots('#ironDots',press.value,51);
  const water = number ? `Machine wash at up to ${number}°C.` : 'Do not wash in water.';
  care.textContent = `${water} ${dry[dryer.value]} ${iron[press.value]}`;
}
form.addEventListener('change',update);
document.querySelector('#reset-label').addEventListener('click', () => {
  form.reset();
  update();
});
update();
