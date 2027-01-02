const rows = [...document.querySelectorAll('tbody tr')];
const garden = document.querySelector('#garden');
const time = document.querySelector('#time');
const cursor = document.querySelector('.cursor');
const level = lux => 1 - lux / 1000;

function plot(column) {
  return rows.map((row, index) => {
    const x = index * 960 / (rows.length - 1);
    return `${x},${level(Number(row.cells[column].textContent)) * 300}`;
  }).join(' ');
}

function showTime() {
  const cells = rows[time.valueAsNumber].cells;
  const other = document.getElementById(garden.value);
  const a = Number(cells[1].textContent);
  const b = Number(cells[other.cellIndex].textContent);
  const stamp = cells[0].textContent;
  time.setAttribute('aria-valuetext', stamp);
  document.querySelector('#chosen').value = stamp;
  document.querySelector('#roof').textContent = `${a} lx`;
  document.querySelector('#other').textContent = `${b} lx`;
  cursor.style.left = `${100 * time.valueAsNumber / (rows.length - 1)}%`;
  cursor.style.setProperty('--roof-y', `${100 * level(a)}%`);
  cursor.style.setProperty('--other-y', `${100 * level(b)}%`);
  const brighter = a > b ? 'Roof garden' : other.textContent;
  document.querySelector('#verdict').textContent = a === b
    ? `At ${stamp}, both benches receive ${a} lux.`
    : `At ${stamp}, the ${brighter.toLowerCase()} gets ${Math.abs(a - b)} lux more light.`;
}

function compareGarden() {
  document.querySelector('#other-line').setAttribute('points', plot(document.getElementById(garden.value).cellIndex));
  showTime();
}

document.querySelector('#roof-line').setAttribute('points', plot(1));
garden.addEventListener('change', compareGarden);
time.addEventListener('input', showTime);
compareGarden();
document.querySelector('.instrument').hidden = false;
