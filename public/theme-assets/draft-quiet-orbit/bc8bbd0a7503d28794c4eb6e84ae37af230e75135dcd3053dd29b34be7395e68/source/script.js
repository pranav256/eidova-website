const mode = matchMedia('(prefers-color-scheme: dark)');
function followMode() {
  document.documentElement.dataset.mode = mode.matches ? 'dark' : 'light';
}
followMode();
mode.addEventListener('change', followMode);

const get = id => document.getElementById(id);
function hang() {
  const mass = Number(get('mass').value);
  const distance = get('reach').valueAsNumber;
  const difference = mass * distance - 120;
  const tilt = Math.atan(difference / 460);
  get('beam').setAttribute('transform', 'rotate(' + tilt * 180 / Math.PI + ' 330 135)');
  function suspend(id, arm) {
    const x = 330 + arm * Math.cos(tilt);
    const y = 135 + arm * Math.sin(tilt);
    get(id).setAttribute('transform', 'translate(' + x + ' ' + y + ')');
  }
  suspend('moon', -160);
  suspend('disc', distance * 4);
  get('weight').setAttribute('r', 30 * Math.sqrt(mass));
  get('cm').textContent = distance + ' cm';
  get('caption').value = difference === 0 ? 'Balanced' : difference > 0 ? 'Disc hangs lower' : 'Crescent hangs lower';
}
document.querySelector('.strip').addEventListener('input', hang);
hang();
