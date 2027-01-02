const get = id => document.getElementById(id);
function draw() {
  const angle = get('angle').valueAsNumber;
  const stages = Number(get('stages').value);
  const rise = Math.sin(angle * Math.PI / 180) * 200;
  const span = Math.cos(angle * Math.PI / 180) * 200;
  const left = 220 - span / 2;
  const right = 220 + span / 2;
  const top = 414 - rise * stages;
  const arms = get('arms');
  arms.replaceChildren();
  function shape(tag, attrs) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    arms.append(node);
  }
  for (let i = 0; i < stages; i++) {
    const y = 414 - i * rise;
    for (const [x1, x2] of [[left, right], [right, left]]) {
      shape('line', {x1, x2, y1:y, y2:y - rise, stroke:'currentColor', 'stroke-width':14});
      shape('line', {x1, x2, y1:y, y2:y - rise, stroke:'var(--panel)', 'stroke-width':9});
    }
    shape('use', {href:'#joint', x:220, y:y - rise / 2});
  }
  for (let i = 0; i <= stages; i++) {
    for (const x of [left, right]) shape('use', {href:'#joint', x, y:414 - i * rise});
  }
  get('deck').setAttribute('transform', 'translate(0 ' + top + ')');
  get('span').setAttribute('d', 'M' + left + ' 442v18m0 -9h' + span + 'm0 -9v18');
  get('rise').setAttribute('d', 'M389 414h18m-9 0V' + top + 'm-9 0h18');
  get('vertical').setAttribute('transform', 'translate(430 ' + (top + 414) / 2 + ') rotate(-90)');
  get('degrees').textContent = angle + '°';
  get('height').value = get('vertical').textContent = (rise * stages / 2).toFixed(1) + ' cm';
  get('width').value = get('horizontal').textContent = (span / 2).toFixed(1) + ' cm';
  get('desc').textContent = 'Height ' + get('height').value + ', span ' + get('width').value;
}
get('angle').oninput = draw;
get('stages').onchange = draw;
draw();
