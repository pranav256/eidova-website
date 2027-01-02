const byId = id => document.getElementById(id);
const patterns = [
  [3, 6, 12, 9, 3, 6, 12, 9],
  [5, 10, 5, 10, 5, 10, 5, 10],
  [3, 3, 6, 12, 12, 9, 6, 9]
];
const presets = [...document.querySelectorAll('[data-plan]')];
const yarns = ['Rose', 'Ink', 'Flax', 'Lagoon', 'Amber', 'Iris'];
const shafts = [1, 2, 4, 8];
const colors = getComputedStyle(document.documentElement);
const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const historyStack = [];
let draft = { picks: patterns[0], warp: 'Rose', weft: 'Ink' };
let reverse = false;

function drawCloth() {
  const color = name => colors.getPropertyValue(`--${name.toLowerCase()}`).trim();
  const thread = (name, vertical) => {
    const gradient = ctx.createLinearGradient(0, 0, vertical ? 20 : 0, vertical ? 0 : 20);
    for (const [offset, shade] of [[0, 36], [.18, 78], [.45, 100], [.7, 89], [1, 39]]) {
      gradient.addColorStop(offset, `color-mix(in srgb, ${color(name)} ${shade}%, black)`);
    }
    return gradient;
  };
  const warp = thread(draft.warp, true);
  const weft = thread(draft.weft, false);
  // Each 20-unit crossing shows the thread facing the viewer.
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 48; x++) {
      const shaft = shafts[(reverse ? 47 - x : x) % 4];
      const onTop = Boolean(draft.picks[y % 8] & shaft) !== reverse;
      ctx.setTransform(1, 0, 0, 1, x * 20, y * 20);
      ctx.fillStyle = onTop ? warp : weft;
      ctx.fillRect(0, 0, 20, 20);
      ctx.fillStyle = colors.getPropertyValue('--fiber');
      for (let line = 2; line < 20; line += 4) {
        if (onTop) ctx.fillRect(line, 0, 1, 20);
        else ctx.fillRect(0, line, 20, 1);
      }
    }
  }
}

function render() {
  byId('validation').textContent = '';
  const { picks, warp, weft } = draft;
  for (const channel of ['warp', 'weft']) byId(channel).value = draft[channel];
  byId('undo').disabled = !historyStack.length;
  byId('face').setAttribute('aria-pressed', String(reverse));
  presets.forEach((button, i) => button.setAttribute('aria-pressed', String(picks.every((p, j) => p === patterns[i][j]))));
  const lines = picks.map((mask, i) => {
    const raised = [];
    shafts.forEach((bit, j) => {
      const up = Boolean(mask & bit);
      const key = keys[i][j];
      key.setAttribute('aria-pressed', String(up));
      key.textContent = up ? '↑' : '−';
      if (up) raised.push(j + 1);
    });
    const line = raised.join(' + ');
    byId('picks').children[i].textContent = line;
    return `Pick ${i + 1}: ${line}`;
  });
  byId('threading').textContent = `Straight threading, shafts 1 to 4. Warp in ${warp.toLowerCase()} and weft in ${weft.toLowerCase()}.`;
  const loose = shafts.filter(bit => picks.every(p => (p & bit) === (picks[0] & bit)));
  const warning = loose.length ? `Shaft ${loose.map(bit => shafts.indexOf(bit) + 1).join(', ')} never changes position. Change a pick to bind the loose warp.` : '';
  byId('status').textContent = `${reverse ? 'Reverse' : 'Front'} face. ${warning || 'Four repeats.'}`;
  const card = ['Night Shuttle', byId('threading').textContent, 'Rising shed. Raise the listed shafts. Repeat after pick 8.', ...lines, warning].join('\n');
  byId('save').href = `data:text/plain;charset=utf-8,${encodeURIComponent(card)}`;
  drawCloth();
}

function edit(changes) {
  historyStack.push(draft);
  if (historyStack.length > 100) historyStack.shift();
  draft = { ...draft, ...changes };
  render();
}

const keys = draft.picks.map((_, i) => {
  const row = document.querySelector('tbody').insertRow();
  const label = document.createElement('th');
  label.scope = 'row';
  label.textContent = i + 1;
  row.append(label);
  return shafts.map((bit, j) => {
    const key = document.createElement('button');
    key.setAttribute('aria-label', `Pick ${i + 1}, shaft ${j + 1}`);
    key.addEventListener('click', () => {
      const picks = [...draft.picks];
      picks[i] ^= bit;
      if (picks[i] === 0 || picks[i] === 15) {
        byId('validation').textContent = `Keep one shaft up and one down on pick ${i + 1}.`;
        return;
      }
      edit({ picks });
    });
    key.addEventListener('keydown', event => {
      const delta = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[event.key];
      if (!delta) return;
      event.preventDefault();
      keys[(i + delta[0] + 8) % 8][(j + delta[1] + 4) % 4].focus();
    });
    row.insertCell().append(key);
    return key;
  });
});
for (const channel of ['warp', 'weft']) {
  const field = byId(channel);
  for (const yarn of yarns) field.add(new Option(yarn, yarn));
  field.addEventListener('change', () => {
    const other = channel === 'warp' ? 'weft' : 'warp';
    if (field.value === draft[other]) edit({ warp: draft.weft, weft: draft.warp });
    else edit({ [channel]: field.value });
  });
}
presets.forEach((button, i) => button.addEventListener('click', () => {
  if (button.getAttribute('aria-pressed') !== 'true') edit({ picks: patterns[i] });
}));
byId('swap').addEventListener('click', () => edit({ warp: draft.weft, weft: draft.warp }));
byId('reverse').addEventListener('click', () => edit({ picks: [...draft.picks].reverse() }));
byId('face').addEventListener('click', () => { reverse = !reverse; render(); });
byId('undo').addEventListener('click', () => {
  if (historyStack.length) draft = historyStack.pop();
  render();
});
render();
document.querySelector('.bench').hidden = false;
byId('save').hidden = false;
