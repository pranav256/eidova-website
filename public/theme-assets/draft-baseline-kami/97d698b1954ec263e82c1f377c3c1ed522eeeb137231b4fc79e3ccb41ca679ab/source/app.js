const parent = { Ivo: 'Ada', Nell: 'Ada', Ren: 'Ivo', May: 'Ivo', Kai: 'Nell', Lia: 'Nell' };
const from = document.querySelector('#From');
const to = document.querySelector('#To');
const terms = { '00':'the same person', '01':'parent', '02':'grandparent', '10':'child', '20':'grandchild', '11':'sibling', '12':'parent’s sibling', '21':'sibling’s child', '22':'first cousin' };
function ancestors(name) {
  return parent[name] ? [name, ...ancestors(parent[name])] : [name];
}
function trace() {
  const a = ancestors(from.value);
  const b = ancestors(to.value);
  const common = a.find(name => b.includes(name));
  const x = a.indexOf(common);
  const y = b.indexOf(common);
  const path = [...a.slice(0, x + 1), ...b.slice(0, y).reverse()];
  document.querySelectorAll('svg g').forEach(g => g.classList.toggle('ink', path.includes(g.id)));
  document.querySelector('#relation').textContent = x + y === 0 ? 'Both names refer to ' + a[0] + '.' : a[0] + ' is ' + b[0] + '’s ' + terms[String(x) + y] + '.';
  document.querySelector('#path').textContent = path.join(' → ');
}
from.onchange = to.onchange = trace;
document.querySelector('button').onclick = () => {
  [from.value, to.value] = [to.value, from.value];
  trace();
};
trace();
