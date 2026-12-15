const driver = document.querySelector('#driver');
const follower = document.querySelector('#follower');
const angle = document.querySelector('#angle');
const left = document.querySelector('#left');
const right = document.querySelector('#right');

function wheel(group, teeth) {
  const radius = teeth * 4;
  const path = [];
  for (let i = 0; i < teeth; i++) {
    for (const [offset, height] of [[-.34, -9], [-.14, 7], [.14, 7], [.34, -9]]) {
      const theta = 2 * Math.PI * (i + offset) / teeth;
      path.push(`${Math.cos(theta) * (radius + height)},${Math.sin(theta) * (radius + height)}`);
    }
  }
  group.querySelector('path').setAttribute('d', `M${path.join('L')}Z`);
  group.querySelector('use').setAttribute('transform', `scale(${radius - 14})`);
  group.querySelector('circle').setAttribute('cy', 17 - radius);
}

function turn() {
  const a = Number(driver.value);
  const b = Number(follower.value);
  const degrees = angle.valueAsNumber;
  const output = degrees * a / b;
  // Centre the full pair and rotate the second wheel by half a tooth at rest.
  left.setAttribute('transform', `translate(${340 - 4 * b} 180) rotate(${degrees})`);
  right.setAttribute('transform', `translate(${340 + 4 * a} 180) rotate(${180 / b - output})`);
  document.querySelector('#inputAngle').textContent = `${degrees}°`;
  document.querySelector('#outputAngle').textContent = `${Number(output.toFixed(2))}°`;
  angle.setAttribute('aria-valuetext', `${degrees} degrees clockwise`);
}

function fit() {
  wheel(left, Number(driver.value));
  wheel(right, Number(follower.value));
  const revolutions = Number((driver.value / follower.value).toFixed(3));
  document.querySelector('#ratio').textContent = `One driver turn gives ${revolutions} follower ${revolutions === 1 ? 'turn' : 'turns'}.`;
  turn();
}
angle.addEventListener('input', turn);
driver.addEventListener('change', fit);
follower.addEventListener('change', fit);
document.querySelector('#swap').addEventListener('click', () => {
  [driver.value, follower.value] = [follower.value, driver.value];
  fit();
});
document.querySelector('#reset').addEventListener('click', () => {
  driver.value = '18';
  follower.value = '36';
  angle.value = '180';
  fit();
});
fit();
