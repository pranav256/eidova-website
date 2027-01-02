const sprig = document.querySelector('#sprig');
const artwork = document.querySelector('#art');
const cuttings = document.querySelector('#cuttings');
const places = document.querySelector('#places');
const message = document.querySelector('#message');
const undo = document.querySelector('#undo');
const clear = document.querySelector('#clear');
const save = document.querySelector('#save');
const previous = [];
const names = Object.fromEntries([...sprig.options].map(option => [option.value, option.textContent]));
let ring = ['rose', 'bay', 'berry', 'daisy', 'rose', 'bay', 'berry', 'daisy'];

function exportDrawing() {
  const copy = artwork.cloneNode(true);
  const palette = getComputedStyle(artwork);
  for (const element of copy.querySelectorAll('[fill], [stroke]')) {
    for (const name of ['fill', 'stroke']) {
      const token = element.getAttribute(name)?.match(/^var\((--[\w-]+)\)$/);
      if (token) element.setAttribute(name, palette.getPropertyValue(token[1]).trim());
    }
  }
  copy.setAttribute('width', '620');
  copy.setAttribute('height', '620');
  const xml = new XMLSerializer().serializeToString(copy);
  save.href = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`;
}

function render() {
  cuttings.replaceChildren();
  ring.forEach((kind, i) => {
    const point = places.children[i];
    point.setAttribute('aria-label', `Position ${i + 1}, ${kind === 'empty' ? 'empty' : names[kind]}`);
    if (kind === 'empty') return;
    const use = document.createElementNS(artwork.namespaceURI, 'use');
    use.setAttribute('href', `#${kind}`);
    use.setAttribute('transform', `rotate(${45 * i} 310 310) translate(310 139)`);
    cuttings.append(use);
  });
  const list = document.querySelector('dl');
  list.replaceChildren();
  const summary = [];
  for (const [kind, name] of Object.entries(names)) {
    if (kind === 'empty') continue;
    const quantity = ring.filter(item => item === kind).length;
    const term = document.createElement('dt');
    const amount = document.createElement('dd');
    term.textContent = name;
    amount.textContent = quantity;
    list.append(term, amount);
    if (quantity) summary.push(`${name} ${quantity}`);
  }
  document.querySelector('#description').textContent = summary.length ? `Willow wreath. ${summary.join(', ')}.` : 'Empty willow ring';
  undo.disabled = previous.length === 0;
  clear.disabled = summary.length === 0;
  save.hidden = clear.disabled;
  if (save.hidden) save.removeAttribute('href');
  else exportDrawing();
}
ring.forEach((_, i) => {
  const button = document.createElement('button');
  const angle = i * Math.PI / 4;
  button.textContent = i + 1;
  button.style.left = `${50 + 44 * Math.sin(angle)}%`;
  button.style.top = `${50 - 44 * Math.cos(angle)}%`;
  button.addEventListener('click', () => {
    const kind = sprig.value;
    if (ring[i] === kind) {
      message.textContent = `Position ${i + 1} already has that setting.`;
      return;
    }
    previous.push([...ring]);
    ring[i] = kind;
    message.textContent = kind === 'empty' ? `Position ${i + 1} is empty.` : `${names[kind]} placed at position ${i + 1}.`;
    render();
  });
  places.append(button);
});
clear.addEventListener('click', () => {
  previous.push([...ring]);
  ring.fill('empty');
  message.textContent = 'Ring cleared. Choose a position to start again.';
  render();
  sprig.focus({preventScroll:true});
});
undo.addEventListener('click', () => {
  ring = previous.pop();
  message.textContent = 'Last change undone.';
  render();
  if (undo.disabled) sprig.focus({preventScroll:true});
});
document.querySelector('#dusk').addEventListener('click', event => {
  const dark = document.documentElement.dataset.mode === 'light';
  document.documentElement.dataset.mode = dark ? 'dark' : 'light';
  event.currentTarget.setAttribute('aria-pressed', String(dark));
});
render();
