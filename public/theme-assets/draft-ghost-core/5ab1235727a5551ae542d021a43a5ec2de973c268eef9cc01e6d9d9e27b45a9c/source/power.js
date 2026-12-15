const battery = document.querySelector('#battery');
const reserve = document.querySelector('#reserve');
const devices = [...document.querySelectorAll('.devices input')];
const runtime = document.querySelector('#runtime');
const draw = document.querySelector('#draw');
const note = document.querySelector('#note');

function duration(energy, watts) {
  const minutes = Math.floor(60 * energy / watts);
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`;
}

function update() {
  const percent = 100 - Number(reserve.value);
  const energy = Number(battery.value) * percent / 100;
  document.querySelector('#usable').style.width = `${percent}%`;
  document.querySelector('#capacity').textContent = `${energy} Wh usable`;
  for (const device of devices) {
    device.setAttribute('aria-invalid', String(!device.validity.valid));
    device.closest('label').classList.toggle('off', !device.validity.valid || device.valueAsNumber === 0);
  }
  if (devices.some(device => !device.validity.valid)) {
    runtime.value = '—';
    draw.value = '—';
    note.textContent = 'Enter a whole number from 0 to 200 W for each device.';
    return;
  }
  const [camera, monitor, radio] = devices.map(device => device.valueAsNumber);
  const total = camera + monitor + radio;
  draw.value = `${total} W`;
  runtime.value = total ? duration(energy, total) : '—';
  if (!total) note.textContent = 'All devices are off. Add a load to estimate runtime.';
  else if (monitor && camera + radio) note.textContent = `With the monitor off, the kit lasts ${duration(energy, camera + radio)}.`;
  else note.textContent = `${reserve.value}% of the battery is held in reserve.`;
}

for (const control of [battery, reserve, ...devices]) control.addEventListener('input', update);
document.querySelector('#reset').addEventListener('click', () => {
  battery.value = '100';
  reserve.value = '10';
  devices.forEach(device => device.value = device.defaultValue);
  update();
});
update();
