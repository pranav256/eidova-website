const get = id => document.getElementById(id);
const seeds = [...document.querySelectorAll('#seed button')];
const examples = [...document.querySelectorAll('#examples button')];
const rules = [90,30,110,150];
function grow() {
  const rule = +get('rule').value;
  const rows = +get('rows').value;
  get('number').value = rule;
  get('height').value = rows;
  examples.forEach((button,i) => button.setAttribute('aria-pressed',rules[i] === rule));
  let cells = new Uint8Array(129);
  seeds.forEach((button,i) => cells[62+i] = button.getAttribute('aria-pressed') === 'true' ? 1 : 0);
  const inks = [[],[]];
  let filled = 0;
  for (let y = 0; y < rows; y++) {
    const next = new Uint8Array(cells.length);
    for (let x = 0; x < cells.length; x++) {
      if (cells[x]) {
        inks[y % 2].push('M'+x+' '+y+'h1v1h-1Z');
        filled++;
      }
      const group = (cells[x-1] || 0)*4 + cells[x]*2 + (cells[x+1] || 0);
      next[x] = (rule >> group) & 1;
    }
    cells = next;
  }
  get('dark').setAttribute('d',inks[0].join(''));
  get('shade').setAttribute('d',inks[1].join(''));
  const result = 'Rule '+rule+' / '+rows+(rows === 1 ? ' row' : ' rows')+' / '+filled+' filled';
  get('caption').textContent = filled ? result : result+'. Try switching on a starting square.';
  get('pattern').textContent = result+' squares. Starting strip '+seeds.map(b => b.getAttribute('aria-pressed') === 'true' ? 'on' : 'off').join(', ');
}
seeds.forEach(button => button.onclick = () => {
  button.setAttribute('aria-pressed',button.getAttribute('aria-pressed') !== 'true');
  grow();
});
examples.forEach((button,i) => button.onclick = () => { get('rule').value = rules[i]; grow(); });
get('rule').oninput = get('rows').oninput = grow;
function reset() {
  seeds.forEach((button,i) => button.setAttribute('aria-pressed',i === 2));
  get('rule').value = 90;
  get('rows').value = 63;
  grow();
}
get('reset').onclick = reset;
reset();
