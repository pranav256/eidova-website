const get = id => document.getElementById(id);
const specimens = [...document.querySelectorAll('.folios article')];
const form = document.querySelector('form');
const progress = document.querySelector('progress');
const review = document.querySelector('#finish ol');
let position = 0;
let score = 0;

function showSpecimen() {
  const image = specimens[position].querySelector('img').cloneNode();
  get('clue').textContent = image.alt;
  image.alt = '';
  document.querySelector('figure').replaceChildren(image);
  get('number').textContent = `Specimen ${position + 1} of ${specimens.length}`;
  get('answer').hidden = true;
  form.reset();
  form.hidden = false;
  get('finish').hidden = true;
  get('desk').hidden = false;
}

form.addEventListener('submit', event => {
  event.preventDefault();
  const specimen = specimens[position];
  const pick = form.querySelector(':checked');
  if (!pick) { form.reportValidity(); return; }
  const correct = pick.value === specimen.dataset.answer;
  const name = specimen.querySelector('h3').textContent;
  if (correct) score++;
  get('finding').textContent = correct ? `That’s right. It’s ${name.toLowerCase()}.` : `Take another look at the ${name.toLowerCase()}.`;
  get('reason').textContent = specimen.querySelector('h3 + p').textContent;
  const item = document.createElement('li');
  const link = document.createElement('a');
  link.href = '#' + specimen.id;
  link.textContent = name;
  item.append(link, ` · ${pick.parentElement.textContent.trim()} · ${correct ? 'Correct' : 'Review'}`);
  review.append(item);
  progress.value = position + 1;
  form.hidden = true;
  get('answer').hidden = false;
  get('advance').textContent = position + 1 === specimens.length ? 'See results' : 'Next specimen';
  get('finding').focus();
});

get('advance').addEventListener('click', () => {
  position++;
  if (position === specimens.length) {
    get('desk').hidden = true;
    get('finish').hidden = false;
    const heading = get('finish').querySelector('h2');
    heading.textContent = `${score} of ${specimens.length} correct`;
    heading.focus();
  } else {
    showSpecimen();
    get('clue').focus();
  }
});

get('restart').addEventListener('click', () => {
  position = 0;
  score = 0;
  progress.value = 0;
  review.replaceChildren();
  showSpecimen();
  get('clue').focus();
});

progress.max = specimens.length;
showSpecimen();
