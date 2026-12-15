const plates = [
  ['Cygnus', 'The Swan', document.querySelector('#hint').textContent, document.querySelector('#sky-shape').textContent],
  ['Cassiopeia', 'The Queen', 'Trace the five points of a tilted W.', 'Five bright stars in a tilted W.'],
  ['Corona Borealis', 'The Crown', 'Find Alphecca at the base of the broken ring.', 'Seven stars in a curved chain open at the top.']
];
const plate = document.querySelector('#plate');
const choices = document.querySelectorAll('#choices button');
const quiz = document.querySelector('#quiz');
const exit = document.querySelector('#exit');
const guide = document.querySelector('#guide input');
const answer = document.querySelector('#answer');
const count = document.querySelector('#count');
const nameplate = document.querySelector('#name');
const hint = document.querySelector('#hint');
let round = [];
let score = 0;

function show() {
  const testing = round.length > 0;
  const index = round[0] ?? plate.selectedIndex;
  const [latin, title, clue, shape] = plates[index];
  document.querySelectorAll('[data-plate]').forEach((pattern, i) => pattern.setAttribute('display', i === index ? 'inline' : 'none'));
  document.querySelector('#sky-shape').textContent = shape;
  document.querySelector('.lens').classList.toggle('bare', testing || !guide.checked);
  document.querySelector('#study').hidden = testing;
  document.querySelector('#choices').hidden = !testing;
  exit.hidden = !testing;
  answer.textContent = '';
  quiz.hidden = testing;
  quiz.textContent = 'Test your memory';
  count.textContent = testing ? `Question ${4 - round.length} of 3` : `0${index + 1} / 03　${latin}`;
  nameplate.textContent = testing ? 'Which pattern?' : title;
  hint.textContent = testing ? 'Choose the name that matches the stars.' : clue;
  choices.forEach(button => { button.disabled = false; });
}

choices.forEach((button, index) => button.addEventListener('click', () => {
  const correct = round[0] === index;
  if (correct) score++;
  answer.textContent = `${correct ? 'Correct!' : 'Look again.'} ${plates[round[0]][1]} · ${score} of ${4 - round.length} correct.`;
  document.querySelector('.lens').classList.remove('bare');
  quiz.hidden = false;
  quiz.textContent = round.length === 1 ? 'Return to viewer' : 'Next pattern';
  exit.hidden = round.length === 1;
  quiz.focus();
  choices.forEach(choice => { choice.disabled = true; });
}));

function finish() {
  round = [];
  show();
  plate.focus();
}

quiz.addEventListener('click', () => {
  if (round.length) {
    round.shift();
    if (!round.length) return finish();
  } else {
    score = 0;
    round = [0, 1, 2];
    for (let i = round.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [round[i], round[j]] = [round[j], round[i]];
    }
  }
  show();
  choices[0].focus();
});
exit.addEventListener('click', finish);
plate.addEventListener('change', show);
guide.addEventListener('change', show);
show();
document.querySelector('#controls').hidden = false;
