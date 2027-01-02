const samples = [['Kingfisher',12],['Harbour wheel',9],['Marsh leaves',14]];
const gauge = document.querySelector('#gauge');
const button = document.querySelector('button');
const feedback = document.querySelector('#feedback');
const holes = document.querySelector('#holes');
const teeth = document.querySelector('#teeth');
let current = 0;
function drawGauge() {
  const count = gauge.valueAsNumber;
  document.querySelector('#number').value = count;
  feedback.textContent = '';
  teeth.replaceChildren();
  for (let i = 0; i <= count; i++) {
    const mark = document.createElementNS(teeth.namespaceURI,'path');
    mark.setAttribute('d','M' + (i * 320 / count) + ' 387l-6 17h12Z');
    teeth.append(mark);
  }
}
function load() {
  const [name, pitch] = samples[current];
  document.querySelector('figcaption').textContent = (current + 1) + ' of 3 · ' + name;
  document.querySelector('#value').textContent = (current + 1) * 15 + ' c';
  document.querySelectorAll('.art').forEach((item,i) => item.setAttribute('opacity', i === current ? 1 : 0));
  holes.replaceChildren();
  function hole(x,y) {
    const point = document.createElementNS(holes.namespaceURI,'circle');
    point.setAttribute('cx',x);
    point.setAttribute('cy',y);
    point.setAttribute('r',7);
    holes.append(point);
  }
  for (let i = 0; i <= pitch; i++) {
    hole(i * 320 / pitch,0);
    hole(i * 320 / pitch,380);
  }
  for (let i = 1; i < 15; i++) {
    hole(0, i * 380 / 15);
    hole(320, i * 380 / 15);
  }
  button.textContent = 'Check fit';
  gauge.disabled = false;
  gauge.value = gauge.defaultValue;
  drawGauge();
}
gauge.oninput = drawGauge;
button.onclick = () => {
  if (gauge.disabled) {
    current = (current + 1) % samples.length;
    load();
    gauge.focus();
    return;
  }
  const pitch = samples[current][1];
  if (gauge.valueAsNumber !== pitch) {
    feedback.textContent = gauge.valueAsNumber < pitch ? 'Teeth too far apart. Increase the gauge.' : 'Teeth too close together. Decrease the gauge.';
    return;
  }
  gauge.disabled = true;
  feedback.textContent = 'A match. This stamp measures ' + pitch + ' perforations per 20 mm.';
  button.textContent = current === samples.length - 1 ? 'Start again' : 'Next stamp';
};
load();
