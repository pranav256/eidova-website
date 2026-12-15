const passes = [
  {runner: 14, defender: 21, ball: 36, reason: 'The runner is ahead of both the ball and the second-last opponent.'},
  {runner: 22, defender: 22, ball: 29, reason: 'The runner is level with the second-last opponent.'},
  {runner: 18, defender: 24, ball: 12, reason: 'The ball is nearer the goal than the runner.'},
  {runner: 9, defender: 15, ball: 11, reason: 'The runner is two metres beyond the ball and ahead of the second-last opponent.'}
];
const buttons = document.querySelectorAll('.choices button');
const advance = document.querySelector('#advance');
const feedback = document.querySelector('[role=status]');
const line = document.querySelector('#line');
let round = 0;
let score = 0;
const x = metres => 655 - metres * 12;
function showScore() {
  document.querySelector('#score').textContent = `${score} of ${passes.length} correct`;
}
function showPass() {
  const {runner, defender, ball} = passes[round];
  const reading = `Distance to goal line. Runner ${runner} m, second-last opponent ${defender} m, ball ${ball} m.`;
  document.querySelector('h2').textContent = `Pass ${round + 1} of ${passes.length}`;
  document.querySelector('#reading').textContent = reading;
  document.querySelector('#description').textContent = `Attack to the right. ${reading}`;
  document.querySelector('#runner').setAttribute('transform', `translate(${x(runner)} 0)`);
  document.querySelector('#rival').setAttribute('cx', x(defender));
  document.querySelector('#ball').setAttribute('transform', `translate(${x(ball)} 0)`);
  line.setAttribute('transform', `translate(${x(Math.min(defender, ball))} 0)`);
  line.setAttribute('hidden', '');
  buttons.forEach(button => { button.disabled = false; });
  advance.hidden = true;
  feedback.textContent = '';
  showScore();
}
buttons.forEach((button, i) => button.addEventListener('click', () => {
  const {runner, defender, ball, reason} = passes[round];
  const answer = runner < Math.min(defender, ball) ? 0 : 1;
  if (i === answer) score++;
  showScore();
  line.removeAttribute('hidden');
  feedback.textContent = `${i === answer ? 'Correct' : 'Check the line'}. ${buttons[answer].textContent}. ${reason}`;
  buttons.forEach(choice => { choice.disabled = true; });
  advance.textContent = round === passes.length - 1 ? 'Play again' : 'Next pass';
  advance.hidden = false;
  advance.focus();
}));
advance.addEventListener('click', () => {
  round = (round + 1) % passes.length;
  if (!round) score = 0;
  showPass();
  buttons[0].focus();
});
document.querySelector('#mode').addEventListener('click', event => {
  const light = document.documentElement.dataset.mode === 'dark';
  document.documentElement.dataset.mode = light ? 'light' : 'dark';
  event.currentTarget.setAttribute('aria-pressed', String(light));
});
showPass();
