const shuttle = document.querySelector('.shuttle');
const crossings = document.querySelector('#crossings');
const statusLine = shuttle.querySelector('p');
const over = document.querySelector('#over');
const under = document.querySelector('#under');
const undo = document.querySelector('#undo');
const restart = document.querySelector('#restart');

function draw() {
  const n = crossings.childElementCount;
  const done = n === 6;
  document.querySelector('#ribbon').setAttribute('width', done ? 448 : 20 + n * 70);
  const pointer = document.querySelector('#pointer');
  pointer.setAttribute('transform', `translate(${n * 70} 0)`);
  pointer.setAttribute('visibility', done ? 'hidden' : 'visible');
  document.querySelector('#count').textContent = `${n} of 6 woven`;
  over.hidden = under.hidden = done;
  restart.hidden = !done;
  undo.disabled = n === 0;
  statusLine.textContent = done ? 'Row complete. The last crossing goes under. Begin the return row over it.' : `Upright ${n + 1} of 6. ${n ? 'Alternate from your last crossing.' : 'Start over the upright.'}`;
  if (done) restart.focus();
}

function weave(onTop) {
  const n = crossings.childElementCount;
  if (onTop !== (n % 2 === 0)) {
    statusLine.textContent = `Try ${onTop ? 'under' : 'over'} at upright ${n + 1}. The ribbon should alternate sides.`;
    return;
  }
  const crossing = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  crossing.setAttribute('href', '#thread');
  crossing.setAttribute('x', 101 + 70 * n);
  if (onTop) crossing.setAttribute('visibility', 'hidden');
  crossings.append(crossing);
  draw();
}

over.addEventListener('click', () => weave(true));
under.addEventListener('click', () => weave(false));
undo.addEventListener('click', () => {
  crossings.lastElementChild.remove();
  draw();
  if (undo.disabled) over.focus();
});
restart.addEventListener('click', () => {
  crossings.replaceChildren();
  draw();
  over.focus();
});
shuttle.hidden = false;
draw();
