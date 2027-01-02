const size = document.querySelector('#size');
const ice = document.querySelector('#ice');
const water = document.querySelector('#water');
const tank = document.querySelector('#tank');
function draw() {
  const thickness = size.valueAsNumber;
  const fraction = Number(ice.value) / Number(water.value);
  const below = thickness * fraction;
  const above = thickness - below;
  const midpoint = 110 + below / 2;
  const freeboard = above.toFixed(1) + ' cm';
  const draft = below.toFixed(1) + ' cm';
  document.querySelector('#block').setAttribute('transform', 'translate(0 ' + (110 - above) + ') scale(1 ' + thickness / 200 + ')');
  document.querySelector('#measure').setAttribute('d', 'M620 110h28m-14 0v' + below + 'm-14 0h28');
  const label = document.querySelector('#below');
  label.setAttribute('y', midpoint + 8);
  label.textContent = draft;
  document.querySelector('#percent').textContent = (fraction * 100).toFixed(1) + '% submerged';
  document.querySelector('#sizeLabel').value = thickness + ' cm';
  document.querySelector('#height').textContent = freeboard;
  document.querySelector('#depth').textContent = draft + ' below water';
  tank.setAttribute('aria-label', 'Ice block with ' + freeboard + ' above and ' + draft + ' below the surface.');
}
size.oninput = water.onchange = ice.onchange = draw;
document.querySelector('button').onclick = () => {
  ice.value = '917';
  water.value = '1025';
  size.value = size.defaultValue;
  draw();
};
draw();
