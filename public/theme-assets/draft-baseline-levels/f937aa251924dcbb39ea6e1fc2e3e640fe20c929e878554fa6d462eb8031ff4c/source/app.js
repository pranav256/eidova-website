const original = [4,3,2,1,0,-1,-2,-1,1,3,5,8,10,12,13,11,9,7,6,6,5,5,4,4];
const readings = [...original];
const hour = document.querySelector('#hour');
const temp = document.querySelector('#temp');
const statusLine = document.querySelector('#state');
const counts = value => value >= 0 && value <= 7;
const stamp = i => String(i).padStart(2,'0') + ':00';
function render() {
  const i = hour.valueAsNumber;
  const x = h => 63 + h * 24;
  const y = t => 200 - 9 * t;
  const total = readings.filter(counts).length;
  document.querySelector('#total').value = total + (total === 1 ? ' chill hour' : ' chill hours');
  document.querySelector('#stamp').value = stamp(i);
  document.querySelector('#cursor').setAttribute('x1',x(i));
  document.querySelector('#cursor').setAttribute('x2',x(i));
  document.querySelector('#trace').setAttribute('points',readings.map((v,h) => x(h) + ',' + y(v)).join(' '));
  const points = document.querySelector('#points');
  const table = document.querySelector('tbody');
  points.replaceChildren();
  table.replaceChildren();
  readings.forEach((v,h) => {
    const dot = document.createElementNS(points.namespaceURI,'circle');
    dot.setAttribute('cx',x(h));
    dot.setAttribute('cy',y(v));
    dot.setAttribute('r',h === i ? 9 : 6);
    dot.setAttribute('fill',counts(v) ? 'var(--primary)' : 'var(--card)');
    dot.setAttribute('stroke','var(--primary)');
    dot.setAttribute('stroke-width','3');
    points.append(dot);
    const row = table.insertRow();
    for (const text of [stamp(h), v + ' °C', counts(v) ? 'Yes' : 'No']) row.insertCell().textContent = text;
  });
  statusLine.textContent = stamp(i) + (counts(readings[i]) ? ' counts towards winter chill.' : ' is outside the chill range.');
}
function choose() {
  temp.value = readings[hour.valueAsNumber];
  render();
}
temp.oninput = () => {
  if (!temp.validity.valid) {
    statusLine.textContent = 'Enter −10 to 20 in steps of 0.5. The chart keeps the last valid reading.';
    return;
  }
  readings[hour.valueAsNumber] = temp.valueAsNumber;
  render();
};
hour.oninput = choose;
document.querySelector('button').onclick = () => {
  readings.splice(0, readings.length, ...original);
  hour.value = hour.defaultValue;
  choose();
};
choose();
