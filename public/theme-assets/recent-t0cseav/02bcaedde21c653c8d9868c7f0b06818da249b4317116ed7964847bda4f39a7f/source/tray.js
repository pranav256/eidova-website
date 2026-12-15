const form = document.querySelector('#measure');
const note = document.querySelector('#hint');
const reminder = note.textContent;
const diagram = document.querySelector('#model');
const download = document.querySelector('#save');
const summary = document.querySelector('#summary');
const outer = document.querySelector('#outer');
const pieces = document.querySelector('#pieces');
const stack = document.querySelector('#stack');

function calculate() {
  const valid = form.checkValidity();
  download.hidden = pieces.hidden = stack.hidden = !valid;
  diagram.style.visibility = valid ? 'visible' : 'hidden';
  if (!valid) {
    note.textContent = 'Use whole millimeters. Length and width must be 10 to 1500 and depth 1 to 300.';
    summary.textContent = 'Correct the measurements to get a cut list.';
    outer.textContent = 'Waiting for valid measurements';
    download.removeAttribute('href');
    return;
  }
  note.textContent = reminder;
  const [length, width, depth, board, pad] = [...new FormData(form).values()].map(Number);
  const insideLength = length + 2 * pad;
  const insideWidth = width + 2 * pad;
  const wall = depth + pad;
  const baseLength = insideLength + 2 * board;
  const baseWidth = insideWidth + 2 * board;
  outer.textContent = `Outside ${baseLength} × ${baseWidth} × ${wall + board} mm`;
  summary.textContent = `Inside ${insideLength} × ${insideWidth} × ${wall} mm using ${board} mm board.`;
  const sizes = [[baseLength, baseWidth], [baseLength, wall], [insideWidth, wall]];
  const rows = [outer.textContent, summary.textContent, `Padding ${pad} mm`, ''];
  pieces.querySelectorAll('li').forEach((row, index) => {
    const size = `${sizes[index].join(' × ')} mm`;
    row.querySelector('output').textContent = size;
    rows.push(`${row.querySelector('span').textContent} ${row.querySelector('h3').textContent.toLowerCase()} — ${size}`);
  });
  download.href = `data:text/plain;charset=utf-8,${encodeURIComponent(rows.join('\n'))}`;
  diagram.querySelector('title').textContent = `Tray schematic. ${outer.textContent}.`;
  // Compress extreme proportions so the wall joints remain visible in the schematic.
  const ratio = Math.max(.7, Math.min(1.2, baseLength / baseWidth * .75));
  diagram.querySelector('#parts').setAttribute('transform', `translate(360 238) scale(${Math.min(ratio, 1)} ${Math.min(1, 1 / ratio)}) translate(-360 -238)`);
  diagram.querySelector('#guides').setAttribute('transform', diagram.querySelector('#parts').getAttribute('transform'));
}
form.addEventListener('input', calculate);
form.addEventListener('submit', event => {
  event.preventDefault();
  calculate();
  document.querySelector('#list').focus();
});
form.querySelector('[type=reset]').addEventListener('click', event => {
  event.preventDefault();
  form.reset();
  calculate();
});
stack.addEventListener('click', () => {
  const closed = stack.getAttribute('aria-pressed') !== 'true';
  stack.setAttribute('aria-pressed', String(closed));
  stack.textContent = closed ? 'Separate pieces' : 'Assemble tray';
  diagram.querySelector('#walls').setAttribute('transform', `translate(0 ${closed ? 58 : 0})`);
  diagram.querySelector('#album').setAttribute('transform', `translate(0 ${closed ? 49 : 0})`);
  diagram.querySelector('#guides').style.display = closed ? 'none' : '';
});
calculate();
