const moths = [
  ['io', 'Io moth', 'Yellow forewings and dark blue eyespots on the hindwings.'],
  ['luna', 'Luna moth', 'Green wings with purple edges and a pair of long, curved tails.'],
  ['maple', 'Rosy maple moth', 'A band of yellow between two patches of rose pink.'],
];
const get = id => document.getElementById(id);
const answers = [...get('answers').querySelectorAll('button')];
let current = 0;
let question = 0;
let score = 0;

function show() {
  const [species, name, description] = moths[current];
  document.querySelector('figure').dataset.species = species;
  get('drawing').textContent = question ? 'Study the wing markings shown on the plate.' : description;
  get('name').textContent = question ? 'Which moth is this?' : name;
  get('clue').textContent = question ? 'Use the visible markings to identify the moth.' : description;
  get('count').textContent = question ? `Question ${question} of 3` : `Plate 0${current + 1} / 03`;
  get('practice').textContent = question ? 'End test' : 'Test yourself';
  get('answers').hidden = !question;
  get('browse').hidden = Boolean(question);
  get('feedback').textContent = '';
  get('advance').hidden = true;
  for (const answer of answers) answer.disabled = false;
}
function move(by) {
  current = (current + by + moths.length) % moths.length;
  show();
}
get('prev').addEventListener('click', () => move(-1));
get('next').addEventListener('click', () => move(1));
get('practice').addEventListener('click', () => {
  question = question ? 0 : 1;
  score = 0;
  move(question);
  if (question) answers[0].focus();
});
answers.forEach((answer, index) => answer.addEventListener('click', () => {
  if (index === current) score++;
  for (const option of answers) option.disabled = true;
  get('feedback').textContent = `${index === current ? 'Correct.' : 'Look again.'} ${moths[current][1]}. Score ${score} of ${question}.`;
  get('advance').textContent = question === 3 ? 'Finish test' : 'Next question';
  get('advance').hidden = false;
  get('advance').focus();
}));
get('advance').addEventListener('click', () => {
  if (question === 3) {
    question = 0;
    show();
    get('feedback').textContent = `Final score ${score} of 3.`;
    get('practice').focus();
  } else {
    question++;
    move(1);
    answers[0].focus();
  }
});
show();
