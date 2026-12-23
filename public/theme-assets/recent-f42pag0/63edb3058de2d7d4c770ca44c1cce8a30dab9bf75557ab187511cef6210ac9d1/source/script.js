const get = id => document.getElementById(id);
const tray = get('mittens');
const message = get('message');
const patterns = [
  ['sun', 'stripes', 'poppy'], ['fir', 'ribs', 'pine'],
  ['sun', 'ribs', 'blue'], ['fir', 'stripes', 'plum']
];
const mittens = [0, 5, 3, 6, 7, 2, 4, 1].map((code, i) => {
  const [motif, cuff, colour] = patterns[code % 4];
  const hand = code < 4 ? 'Left' : 'Right';
  const label = `${hand}, ${motif}, ${cuff}`;
  const button = document.createElement('button');
  const drawing = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  drawing.setAttribute('viewBox', '0 0 134 176');
  drawing.setAttribute('aria-hidden', 'true');
  drawing.classList.add(colour, hand.toLowerCase());
  for (const part of ['wool', motif, cuff]) {
    const use = document.createElementNS(drawing.namespaceURI, 'use');
    use.setAttribute('href', '#' + part);
    drawing.append(use);
  }
  button.append(drawing, `No. ${i + 1}`);
  button.setAttribute('aria-label', `No. ${i + 1}. ${label}`);
  button.setAttribute('aria-pressed', 'false');
  const mitten = { button, drawing, hand, motif, cuff, label };
  button.onclick = () => pick(mitten);
  return mitten;
});

let first;
function pick(item) {
  if (!first) {
    first = item;
    item.button.setAttribute('aria-pressed', 'true');
    message.textContent = `${item.label}. Pick its partner or tap it again to put it down.`;
    return;
  }
  if (item === first) {
    first.button.setAttribute('aria-pressed', 'false');
    first = null;
    message.textContent = 'Pick any mitten to begin.';
    return;
  }
  const difference = first.hand === item.hand ? 'hand' : first.motif !== item.motif ? 'picture' : first.cuff !== item.cuff ? 'cuff' : '';
  if (difference) {
    message.textContent = `Try another ${difference}. You still have the ${first.label.toLowerCase()} mitten.`;
    return;
  }
  const pair = document.createElement('li');
  const pictures = document.createElement('span');
  for (const match of [first, item]) {
    match.button.setAttribute('aria-pressed', 'false');
    match.button.disabled = true;
    pictures.append(match.drawing.cloneNode(true));
  }
  pair.append(pictures, `${item.motif} / ${item.cuff}`);
  get('shelf').append(pair);
  const count = get('shelf').children.length;
  get('total').textContent = `${count} / 4`;
  message.textContent = count === 4 ? 'All four pairs found. The mittens are ready to go home.' : `Pair ${count} found. Pick another mitten.`;
  first = null;
  (tray.querySelector('button:enabled') || get('again')).focus();
}

function arrange(sorted) {
  get('pile').setAttribute('aria-pressed', String(!sorted));
  get('sort').setAttribute('aria-pressed', String(sorted));
  const order = sorted ? [...mittens].sort((a,b) => a.hand.localeCompare(b.hand)) : mittens;
  tray.replaceChildren(...order.map(item => item.button));
}

get('again').onclick = () => {
  first = null;
  for (const {button} of mittens) {
    button.disabled = false;
    button.setAttribute('aria-pressed', 'false');
  }
  get('shelf').replaceChildren();
  get('total').textContent = '0 / 4';
  message.textContent = 'Pick any mitten to begin.';
  arrange(false);
  mittens[0].button.focus();
};
get('pile').onclick = () => arrange(false);
get('sort').onclick = () => arrange(true);
arrange(false);
