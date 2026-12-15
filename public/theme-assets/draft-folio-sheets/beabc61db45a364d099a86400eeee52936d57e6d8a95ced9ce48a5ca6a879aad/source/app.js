const briefs = [
  { text: 'Make a folded leaflet: 210 mm wide × 297 mm high, with 4 layers. Keep the whole sheet joined.', layers: 4, whole: true },
  { text: 'Make a single card: 210 mm wide × 297 mm high, with 1 layer. Set the other pieces aside.', layers: 1, whole: false },
];
const start = () => ({ width: 420, height: 594, layers: 1, cuts: 0 });
function operate(piece, kind, axis) {
  if (!['fold', 'cut'].includes(kind) || !['width', 'height'].includes(axis)) throw new Error('Unknown paper operation');
  return { ...piece, [axis]: piece[axis] / 2, layers: piece.layers * (kind === 'fold' ? 2 : 1), cuts: piece.cuts + Number(kind === 'cut') };
}
function check(piece, brief) {
  if (piece.width !== 210 || piece.height !== 297) return 'Check the outline: the brief needs 210 mm across and 297 mm down. Undo a step or halve the other dimension.';
  if (piece.layers !== brief.layers) return `The outline fits. Count the layers: you have ${piece.layers}; this brief needs ${brief.layers}. A fold adds layers; a cut does not.`;
  if (brief.whole && piece.cuts) return 'The dimensions and layers fit, but a cut separated the sheet. Restart and keep the whole leaflet joined.';
  return 'Brief complete. Your dimensions and layers match. Read back your sequence to explain how you made the piece.';
}
if (typeof document !== 'undefined') {
  const get = id => document.getElementById(id);
  const steps = [];
  let active = 0;
  const current = () => steps.at(-1)?.piece ?? start();
  function draw() {
    const piece = current();
    get('target').textContent = briefs[active].text;
    get('dimensions').textContent = `${piece.width} mm wide × ${piece.height} mm high · ${piece.layers} ${piece.layers === 1 ? 'layer' : 'layers'}`;
    get('piece').style.width = `${piece.width / 420 * 100}%`;
    get('piece').style.height = `${piece.height / 594 * 100}%`;
    get('layer-mark').textContent = `${piece.layers}×`;
    get('history').replaceChildren();
    steps.forEach(step => { const li = document.createElement('li'); li.textContent = step.text; get('history').append(li); });
    get('empty').hidden = steps.length > 0;
    get('undo').disabled = !steps.length;
  }
  get('operation').addEventListener('submit', event => {
    event.preventDefault();
    if (steps.length === 4) { get('feedback').textContent = 'Four operations recorded. Undo or restart to try a different sequence.'; return; }
    const kind = get('operation').elements.kind.value;
    const axis = get('axis').value;
    const piece = operate(current(), kind, axis);
    steps.push({ piece, text: `${kind === 'fold' ? 'Fold' : 'Cut; keep one half'} — halve ${axis}. ${piece.width} × ${piece.height} mm, ${piece.layers} ${piece.layers === 1 ? 'layer' : 'layers'}.` });
    draw();
    get('feedback').textContent = `Operation ${steps.length} recorded. ${get('dimensions').textContent}. Check your piece when ready.`;
  });
  get('undo').addEventListener('click', () => { steps.pop(); draw(); get('feedback').textContent = 'Last operation undone. The previous piece is restored.'; if (!steps.length) get('operation').querySelector('button').focus(); });
  function reset(message) { steps.length = 0; get('operation').reset(); get('axis').value = 'width'; draw(); get('feedback').textContent = message; }
  get('reset').addEventListener('click', () => reset('This brief is reset to one A2 sheet.'));
  get('brief').addEventListener('change', event => { active = Number(event.target.value); reset('New brief. Start with one A2 sheet.'); });
  get('check').addEventListener('click', () => { get('feedback').textContent = check(current(), briefs[active]); });
  get('brief').value = '0';
  reset('Choose an operation. Start with one A2 sheet.');
}
if (typeof module !== 'undefined') module.exports = { start, operate, check, briefs };
