const choices = document.querySelectorAll('.choices button');
const repeat = document.querySelector('#repeat');
const cue = document.querySelector('#cue');
const balls = document.querySelectorAll('.ball');
const marks = Array.from({length:6}, () => document.createElement('span'));
document.querySelector('#track').append(...marks);
let count = 0;

function draw() {
  const right = count % 2 === 0;
  const positions = [[422,312],[161,312],[498,312]];
  positions.forEach(([x,y], i) => {
    balls[(count + i) % 3].setAttribute('transform', 'translate(' + (right ? x : 600-x) + ' ' + y + ')');
  });
  document.querySelector('#arc').setAttribute('transform', right ? 'translate(0)' : 'translate(600 0) scale(-1 1)');
  document.querySelector('#drawing').textContent = 'Ball ' + (count % 3 + 1) + ' is on the ' + (right ? 'right.' : 'left.');
  choices.forEach(button => button.disabled = count === marks.length);
}
choices.forEach((button, hand) => button.addEventListener('click', () => {
  if (hand === count % 2) {
    cue.textContent = 'Try the other hand. It has two balls.';
    return;
  }
  marks[count].textContent = hand ? 'R' : 'L';
  count++;
  draw();
  cue.textContent = count === 6 ? 'Six throws complete. Back where you started.' : count + ' of 6. Now throw ball ' + (count % 3 + 1) + '.';
  if (count === 6) repeat.focus();
}));
repeat.addEventListener('click', () => {
  count = 0;
  marks.forEach(mark => mark.textContent = '');
  cue.textContent = 'Start with ball 1 in your right hand.';
  draw();
  choices[1].focus();
});
draw();
