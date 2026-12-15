const traders = [...document.querySelectorAll('#roster button')];
const pitches = [...document.querySelectorAll('#map button')];
const message = document.querySelector('#message');
const undo = document.querySelector('#undo');
const save = document.querySelector('#save');
const historyStack = [];
let plan = pitches.map(() => null);
let selected = traders[0];

function render() {
  const rows = [];
  for (const trader of traders) {
    const position = plan.indexOf(trader);
    trader.setAttribute('aria-pressed', String(trader === selected));
    trader.dataset.position = position < 0 ? '—' : position + 1;
    trader.style.setProperty('--paper', trader.dataset.color);
    trader.setAttribute('aria-label', trader.textContent + (position < 0 ? ', unplaced' : `, pitch ${position + 1}`));
  }
  pitches.forEach((pitch, i) => {
    const trader = plan[i];
    const label = trader?.textContent ?? 'Open';
    pitch.textContent = label;
    pitch.dataset.number = i + 1;
    pitch.style.setProperty('--paper', trader?.dataset.color ?? 'var(--surface)');
    pitch.setAttribute('aria-label', `Pitch ${i + 1}, ${label}`);
    rows.push(trader ? `${label} · ${trader.dataset.load}` : 'Open');
  });
  const count = plan.filter(Boolean).length;
  document.querySelector('#count').textContent = `${count} of ${pitches.length} placed`;
  document.querySelector('ol').replaceChildren(...rows.map(row => {
    const item = document.createElement('li');
    item.textContent = row;
    return item;
  }));
  const sheet = ['Mill Lane · Saturday, 5 June 2027', '07:30 · Deliveries at Gate A', ...rows.map((row, i) => `${i + 1}. ${row}`)];
  save.href = 'data:text/plain;charset=utf-8,' + encodeURIComponent(sheet.join('\n'));
  save.hidden = false;
  undo.disabled = !historyStack.length;
}

for (const trader of traders) {
  trader.addEventListener('click', () => {
    selected = trader;
    render();
    message.textContent = `Choose a pitch for ${selected.textContent}.`;
  });
}

pitches.forEach((pitch, i) => pitch.addEventListener('click', () => {
  const previous = plan.indexOf(selected);
  const occupant = plan[i];
  if (occupant === selected) {
    message.textContent = `${selected.textContent} is already at pitch ${i + 1}.`;
    return;
  }
  historyStack.push({plan: plan.slice(), selected});
  if (previous >= 0) plan[previous] = occupant;
  plan[i] = selected;
  const moved = occupant ? `${occupant.textContent} ${previous < 0 ? 'is unplaced' : `moved to ${previous + 1}`}. ` : '';
  const placed = `${selected.textContent} at pitch ${i + 1}. `;
  const next = traders.find(trader => !plan.includes(trader));
  if (next) selected = next;
  message.textContent = placed + moved + (next ? `Choose a pitch for ${next.textContent}.` : 'All pitches filled. You can still swap traders.');
  render();
}));

undo.addEventListener('click', () => {
  ({plan, selected} = historyStack.pop());
  render();
  message.textContent = `Move undone. Choose a pitch for ${selected.textContent}.`;
  if (undo.disabled) selected.focus();
});

render();
message.textContent = `Choose a pitch for ${selected.textContent}.`;
