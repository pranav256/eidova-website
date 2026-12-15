const notes = [
  'A trotting fox can leave an almost straight line. Look for a central pad with four toes.',
  'A duck alternates left and right webbed feet. The broad triangular marks spread out on either side.',
  'A hare bounds. The two long hind feet land ahead of the smaller front feet. Each step here shows one whole bound.'
];
const choices = [...document.querySelectorAll('.shelf input')];
const trail = document.querySelector('#trail');
const more = document.querySelector('#more');
const undo = document.querySelector('#undo');
let animal = 0;
let steps = 5;
function draw() {
  trail.replaceChildren();
  for (let i = 0; i < steps; i++) {
    const mark = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    const side = i % 2 ? 1 : -1;
    const height = 110 + Math.cos(i * .78) * 25 + side * [4, 23, 0][animal];
    mark.setAttribute('href', '#print' + animal);
    mark.setAttribute('transform', 'translate(' + (65 + i * 90) + ' ' + height + ') rotate(' + (90 + side * [5, 16, 0][animal]) + ') scale(1.5)');
    trail.append(mark);
  }
  trail.parentNode.setAttribute('aria-label', choices[animal].closest('label').textContent.trim() + ' trail with ' + steps + ' marks');
  if (steps === 9 && document.activeElement === more) undo.focus();
  if (steps === 0 && document.activeElement === undo) more.focus();
  more.disabled = steps === 9;
  undo.disabled = steps === 0;
  document.querySelector('#progress').textContent = steps + ' of 9';
  document.querySelector('#note').textContent = notes[animal];
}
choices.forEach((choice,i) => choice.addEventListener('change', () => { animal = i; draw(); }));
more.onclick = () => { steps++; draw(); };
undo.onclick = () => { steps--; draw(); };
draw();
