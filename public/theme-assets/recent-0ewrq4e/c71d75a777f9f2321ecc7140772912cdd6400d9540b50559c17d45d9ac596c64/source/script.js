const spots = document.querySelectorAll('[data-zone]');
const list = document.querySelector('ol');
const undo = document.querySelector('#undo');
const edits = [];
const symbols = { Crystal: '◆', Needle: '╱', Feather: '≋' };

function render(message) {
  list.replaceChildren();
  for (const spot of spots) {
    const { zone, mark } = spot.dataset;
    spot.textContent = symbols[mark] || '+';
    spot.setAttribute('aria-label', `${zone}, ${mark || 'empty'}`);
    if (mark) {
      const row = document.createElement('li');
      row.textContent = `${symbols[mark]} ${mark} / ${zone}`;
      list.append(row);
    }
  }
  undo.disabled = !edits.length;
  document.querySelector('#status').textContent = message;
}

for (const spot of spots) spot.addEventListener('click', () => {
  const feature = document.querySelector('[name=feature]:checked').value;
  const { zone, mark = '' } = spot.dataset;
  edits.push({ spot, mark });
  spot.dataset.mark = feature === mark ? '' : feature;
  render(`${zone} · ${spot.dataset.mark || 'cleared'}`);
});

undo.addEventListener('click', () => {
  if (!edits.length) return;
  const { spot, mark } = edits.pop();
  spot.dataset.mark = mark;
  render(`Restored ${spot.dataset.zone.toLowerCase()} · ${mark || 'empty'}`);
  spot.focus();
});
document.querySelector('#print').addEventListener('click', () => window.print());
render('No marks yet.');
