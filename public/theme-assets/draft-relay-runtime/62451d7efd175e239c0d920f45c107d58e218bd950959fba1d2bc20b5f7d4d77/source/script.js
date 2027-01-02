const scheme = matchMedia('(prefers-color-scheme: dark)');
function appearance() {
  document.documentElement.dataset.mode = scheme.matches ? 'dark' : 'light';
}
appearance();
scheme.addEventListener('change', appearance);

const get = id => document.getElementById(id);
const sunlight = get('sunlight');
const switches = [...document.querySelectorAll('fieldset input')];
const watts = value => `${value.toLocaleString('en-US')} W`;

function update() {
  const solar = 30 * sunlight.valueAsNumber;
  const load = switches.reduce((sum, item) => sum + (item.checked ? Number(item.value) : 0), 200);
  const net = solar - load;
  const direction = net > 0 ? 'To grid' : net < 0 ? 'From grid' : 'Balanced';
  get('level').textContent = `${sunlight.value}%`;
  get('solar').textContent = watts(solar);
  get('load').textContent = watts(load);
  get('direction').textContent = direction;
  get('balance').textContent = watts(Math.abs(net));
  get('flow').textContent = `Solar ${watts(solar)}. Home use ${watts(load)}. ${direction} ${watts(Math.abs(net))}.`;
  get('day').style.opacity = sunlight.valueAsNumber / 100;
  get('supply').style.opacity = solar ? 1 : .2;
  get('wire').style.opacity = net ? 1 : .2;
  get('solar-arrow').style.visibility = solar ? 'visible' : 'hidden';
  get('grid-arrow').style.visibility = net ? 'visible' : 'hidden';
  get('grid-arrow').setAttribute('transform', net < 0 ? 'rotate(180 528 266)' : '');
}
document.querySelector('.board').addEventListener('input', update);
get('reset').addEventListener('click', () => {
  sunlight.value = sunlight.defaultValue;
  for (const item of switches) item.checked = item.defaultChecked;
  update();
});
update();
