const items = [
  ['Chipped mug', 'Glazed ceramic with a broken rim', 2, 'Ceramics melt at a different temperature from glass. Wrap the sharp rim.'],
  ['Apple core', 'Fruit scraps with seeds', 1, 'Take off any sticker first. The seeds can stay.'],
  ['Empty drinks can', 'Aluminium with no liquid left', 0, 'The sorting line can separate this metal. Put it in loose.'],
  ['Crisp packet', 'Plastic film laminated with foil', 2, 'Briar Town cannot separate the two layers.'],
  ['Banana peel', 'Loose fruit skin without a sticker', 1, 'The skin breaks down with other vegetable and fruit scraps.'],
  ['Parcel box', 'Clean, dry corrugated cardboard', 0, 'Flatten the box so the whole collection fits.']
];
const bins = [...document.querySelectorAll('#bins button')];
const pictures = [...document.querySelector('#items').children];
const next = document.querySelector('#next');
const feedback = document.querySelector('#feedback');
const meter = document.querySelector('progress');
const all = items.map((_, i) => i);
let round, missed, position;

function showItem() {
  const index = round[position];
  pictures.forEach((picture, i) => picture.style.display = i === index ? 'inline' : 'none');
  document.querySelector('#name').textContent = items[index][0];
  document.querySelector('#material').textContent = items[index][1];
  document.querySelector('#counter').textContent = `Item ${position + 1} of ${round.length}`;
  feedback.textContent = '';
  next.hidden = true;
  bins.forEach(button => button.disabled = false);
}
function start(queue) {
  round = queue;
  position = 0;
  missed = [];
  meter.max = queue.length;
  meter.value = 0;
  document.querySelector('ol').replaceChildren();
  document.querySelector('#empty').hidden = false;
  showItem();
}
bins.forEach((button, choice) => button.addEventListener('click', () => {
  const index = round[position];
  const [name, , answer, reason] = items[index];
  if (choice !== answer) missed.push(index);
  const result = choice === answer ? 'Correct.' : `Use ${bins[answer].textContent.toLowerCase()}.`;
  feedback.textContent = `${result} ${reason}`;
  const note = document.createElement('li');
  note.textContent = `${name}. You chose ${button.textContent.toLowerCase()}. ${result}`;
  document.querySelector('ol').append(note);
  document.querySelector('#empty').hidden = true;
  bins.forEach(bin => bin.disabled = true);
  meter.value = ++position;
  const finished = position === round.length;
  if (finished) feedback.textContent += ` You got ${round.length - missed.length} of ${round.length} right.`;
  next.textContent = !finished ? 'Next item' : missed.length ? 'Retry missed items' : 'Practise again';
  next.hidden = false;
  next.focus({preventScroll:true});
}));
next.addEventListener('click', () => {
  if (position === round.length) start(missed.length ? missed : all);
  else showItem();
  bins[0].focus({preventScroll:true});
  document.querySelector('#lesson').scrollIntoView();
});
document.querySelector('#reset').addEventListener('click', () => start(all));
start(all);
