const captions = ['The long way home', 'The cat gets there first.', 'The baker is still awake.', 'One loaf for two.', 'We wait by the water.', 'Tea while it rains.', 'The door is open.', 'End of the walk'];
const field = document.querySelector('#caption');
const pages = document.querySelector('#pages');
const sheet = document.querySelector('#sheet');
let current = 0;

captions.forEach((caption, index) => {
  const leaf = document.createElement('button');
  leaf.innerHTML = `<span>Page ${index + 1}</span><svg viewBox="0 0 120 78" aria-hidden="true"><use href="#art${index + 1}"/></svg><strong></strong>`;
  leaf.querySelector('strong').textContent = caption;
  leaf.addEventListener('click', () => select(index, true));
  pages.append(leaf);
});

function select(index, edit = false) {
  current = index;
  field.value = captions[index];
  document.querySelector('#page').textContent = `Page ${index + 1} caption`;
  [...pages.children].forEach((page, i) => page.setAttribute('aria-pressed', String(i === index)));
  document.querySelector('#readout').textContent = `Editing page ${index + 1} of 8`;
  if (edit) field.select();
}

field.addEventListener('input', () => {
  captions[current] = field.value;
  pages.children[current].querySelector('strong').textContent = field.value;
});
document.querySelector('#back').addEventListener('click', () => select((current + 7) % 8));
document.querySelector('#next').addEventListener('click', () => select((current + 1) % 8));
window.addEventListener('beforeprint', () => {
  sheet.replaceChildren(...[5,4,3,2,6,7,8,1].map(page => {
    const panel = document.createElement('div');
    const leaf = pages.children[page - 1];
    for (const child of leaf.children) panel.append(child.cloneNode(true));
    return panel;
  }));
});
window.addEventListener('afterprint', () => sheet.replaceChildren());
const printButton = document.querySelector('#print');
const printHelp = document.createElement('p');
printHelp.id = 'print-help';
printHelp.setAttribute('role', 'status');
printHelp.hidden = true;
document.querySelector('#fold').append(printHelp);
const modalBlocked = window.origin === 'null' && location.protocol !== 'file:';
if (modalBlocked) printButton.textContent = 'Printing instructions';
printButton.addEventListener('click', () => {
  if (!modalBlocked) return window.print();
  printHelp.hidden = false;
  printHelp.textContent = 'Your sheet is ready. Use your browser’s Print command (Ctrl+P or ⌘P). Choose landscape paper and disable headers and footers.';
  printHelp.scrollIntoView({block: 'nearest'});
});
select(0);
