const observations = [
  ['North Point',1,'Two pale stripes cross the right lobe.'],
  ['Bell Rock',2,'A white patch covers each tip.'],
  ['South Sound',0,'A dark spot sits in a white oval on the left.'],
  ['North Point',2,'Both ends of the tail are white.']
];
const get = id => document.getElementById(id);
const cards = [...document.querySelectorAll('.cards button')];
const counts = document.querySelectorAll('#log li b');
const record = get('record');
let index = 0;
let choice = -1;
function sighting() {
  const [place,whale,clue] = observations[index];
  document.querySelectorAll('.pattern').forEach((mark,i) => mark.toggleAttribute('hidden',i !== whale));
  get('number').textContent = 'Sighting '+(index+1)+' of '+observations.length;
  get('location').textContent = place;
  get('description').textContent = get('clue').textContent = clue;
  cards.forEach(card => card.setAttribute('aria-pressed',false));
  choice = -1;
  record.disabled = true;
}
cards.forEach((card,i) => card.onclick = () => {
  choice = i;
  cards.forEach(button => button.setAttribute('aria-pressed',button === card));
  get('feedback').textContent = 'Check your match for '+card.querySelector('b').textContent+'.';
  record.disabled = false;
});
record.onclick = () => {
  const [place,whale] = observations[index];
  if (choice !== whale) {
    get('feedback').textContent = 'Look again at the pale marks. Choose another whale.';
    return;
  }
  const name = cards[whale].querySelector('b').textContent;
  counts[whale].textContent = Number(counts[whale].textContent)+1;
  index++;
  get('summary').textContent = index+' of '+observations.length+' sightings recorded.';
  if (index === observations.length) {
    get('survey').hidden = true;
    get('summary').textContent = 'Four sightings. '+name+' visited twice.';
    get('again').hidden = false;
    get('again').focus();
  } else {
    sighting();
    get('feedback').textContent = 'Recorded '+name+' at '+place+'. Choose the next whale.';
    cards[0].focus({preventScroll:true});
    get('survey').scrollIntoView({block:'start'});
  }
};
get('again').onclick = () => {
  index = 0;
  counts.forEach(item => item.textContent = '0');
  get('again').hidden = true;
  get('survey').hidden = false;
  get('feedback').textContent = 'Choose a whale to compare.';
  get('summary').textContent = 'No sightings recorded yet.';
  sighting();
  cards[0].focus();
};
sighting();
