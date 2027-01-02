const catalog = [['Preamp', 1], ['Compressor', 2], ['Patch panel', 1], ['Power amp', 3]];
const selector = document.querySelector('#unit');
const cabinet = document.querySelector('#cabinet');
const statusLine = document.querySelector('#status');
const rack = [1];
catalog.forEach(([name, size], i) => selector.add(new Option(name + ' · ' + size + 'U', i)));
function draw(message) {
  cabinet.replaceChildren();
  let free = 6;
  rack.forEach((id, index) => {
    const [name, size] = catalog[id];
    const module = document.createElement('button');
    module.className = size > 1 ? 'module tall' : 'module';
    module.style.gridRow = 'span ' + size;
    module.textContent = name + ' · ' + size + 'U';
    module.setAttribute('aria-label', 'Remove ' + module.textContent + ' in position ' + (index + 1));
    module.append(document.createElement('em'));
    module.onclick = () => {
      rack.splice(index, 1);
      draw(name + ' removed.');
      (cabinet.querySelectorAll('button')[index] || selector).focus();
    };
    cabinet.append(module);
    free -= size;
  });
  for (let i = 0; i < free; i++) {
    const empty = document.createElement('div');
    empty.className = 'empty';
    cabinet.append(empty);
  }
  document.querySelector('#space').value = free + 'U free of 6U';
  document.querySelector('#clear').disabled = rack.length === 0;
  statusLine.textContent = message;
}
document.querySelector('#add').onclick = () => {
  const id = Number(selector.value);
  const [name, size] = catalog[id];
  if (size > cabinet.querySelectorAll('.empty').length) {
    statusLine.textContent = name + ' needs ' + size + 'U. Remove a module first.';
    return;
  }
  rack.unshift(id);
  draw(name + ' added.');
};
document.querySelector('#clear').onclick = () => { rack.length = 0; draw('Rack cleared.'); selector.focus(); };
draw('');
