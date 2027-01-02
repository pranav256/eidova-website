const byId = id => document.getElementById(id);
const multiple = byId('multiple');
const points = byId('points');
const start = byId('start');

function draw() {
  const count = Number(points.value);
  const factor = multiple.valueAsNumber;
  start.max = count - 1;
  const pin = Math.min(start.valueAsNumber, count - 1);
  start.value = pin;
  const product = pin * factor;
  const end = product % count;
  const laps = Math.floor(product / count);
  function point(index, radius = 216) {
    const angle = index * 2 * Math.PI / count;
    return [Math.sin(angle) * radius, -Math.cos(angle) * radius];
  }
  const string = index => `M${point(index)}L${point(index * factor % count)}`;
  const pins = Array.from({length:count}, (_, i) => i);
  byId('strings').setAttribute('d', pins.map(string).join(''));
  byId('ticks').setAttribute('d', pins.map(i => `M${point(i,220)}L${point(i,226)}`).join(''));
  byId('string').setAttribute('d', string(pin));
  byId('begin').setAttribute('transform', `translate(${point(pin)})`);
  byId('end').setAttribute('transform', `translate(${point(end)})`);
  byId('end').setAttribute('r', end === pin ? 10 : 6);
  const labels = pins.filter(i => i % (count / 12) === 0).map(i => {
    const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    text.setAttribute('transform', `translate(${point(i,244)})`);
    text.textContent = i;
    return text;
  });
  byId('numbers').replaceChildren(...labels);
  byId('pin').value = pin;
  byId('factor').value = factor;
  byId('equation').textContent = `${pin} × ${factor} = ${product}`;
  byId('reason').textContent = `${laps} full ${laps === 1 ? 'lap' : 'laps'} of ${count}. Finish at pin ${end}.`;
  byId('diagram').textContent = `${count} pins, times ${factor}. The highlighted string connects pin ${pin} to pin ${end}.`;
}
document.querySelector('form').addEventListener('input', draw);
byId('restart').addEventListener('click', () => {
  start.max = 95;
  document.querySelector('form').reset();
  draw();
});
draw();
