const get = id => document.getElementById(id);
const order = [5, 0, 4, 1, 3, 2];
const stanzas = [[0, 1, 2, 3, 4, 5]];
while (stanzas.length < 6) stanzas.push(order.map(i => stanzas.at(-1)[i]));
function arrange() {
  const words = get('words').value.trim().split(/\s+/).filter(Boolean);
  const trace = get('trace');
  const selected = Math.max(0, trace.selectedIndex);
  const valid = words.length === 6 && new Set(words.map(w => w.toLowerCase())).size === 6;
  get('plan').hidden = !valid;
  get('words').setAttribute('aria-invalid', !valid);
  document.querySelector('header a').hidden = !valid;
  trace.disabled = !valid;
  if (!valid) {
    get('message').value = words.length === 6 ? 'Replace repeated words.' : 'Enter six words separated by spaces.';
    trace.replaceChildren();
    return;
  }
  if (words.some((word, i) => trace.options[i]?.text !== word)) {
    trace.replaceChildren(...words.map(word => new Option(word)));
    trace.selectedIndex = selected;
  }
  const lineNumbers = stanzas.map(row => row.indexOf(selected) + 1);
  get('message').value = words[selected] + ' appears on lines ' + lineNumbers.join(', ') + '.';
  get('description').textContent = get('message').value;
  const paths = get('paths');
  paths.replaceChildren();
  function draw(tag, attrs) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
    paths.append(node);
  }
  const layers = stanzas[0].filter(word => word !== selected).concat(selected);
  for (const word of layers) {
    const focus = word === selected;
    const color = focus ? 'var(--key)' : 'var(--line)';
    let path = '';
    let previous;
    stanzas.forEach((row, i) => {
      const x = 20 + i * 120;
      const y = 20 + row.indexOf(word) * 34;
      path += i ? 'C' + (x - 60) + ' ' + previous + ' ' + (x - 60) + ' ' + y + ' ' + x + ' ' + y : 'M20 ' + y;
      draw('circle', {cx:x, cy:y, r:focus ? 8 : 4, fill:color});
      previous = y;
    });
    draw('path', {d:path, fill:'none', stroke:color, 'stroke-width':focus ? 4 : 2});
  }
  function list(id, rows) {
    get(id).replaceChildren();
    for (const row of rows) {
      const line = document.createElement('li');
      row.forEach((word, i) => {
        if (i) line.append(' · ');
        const text = document.createElement(word === selected ? 'mark' : 'span');
        text.textContent = words[word];
        line.append(text);
      });
      get(id).append(line);
    }
  }
  list('stanzas', stanzas);
  list('pairs', [[1, 4], [3, 2], [5, 0]]);
}
get('words').oninput = arrange;
get('trace').onchange = arrange;
arrange();
