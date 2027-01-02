const clues = [
  {fish:1, name:'Poppy', question:'Which fish wears a single round cap?', hint:'Look between the eyes.'},
  {fish:2, name:'Pebble', question:'Who has a spot just before the tail?', hint:'Look past the two golden patches.'},
  {fish:0, name:'Ribbon', question:'Whose back has three dark bands?', hint:'The stripes get narrower towards the tail.'}
];
const fish = document.querySelectorAll('#pond button');
const next = document.querySelector('#next');
const result = document.querySelector('#result');
let round = 0;

fish.forEach((button, index) => {
  button.addEventListener('click', () => {
    const clue = clues[round];
    if (index !== clue.fish) {
      result.textContent = `Try again. ${clue.hint}`;
      return;
    }
    button.classList.add('found');
    const finished = round === clues.length - 1;
    result.textContent = `You found ${clue.name}. ${round + 1} of 3 found.`;
    next.textContent = finished ? 'Play again' : 'Next clue';
    next.hidden = false;
    next.focus();
    fish.forEach(item => item.disabled = true);
  });
});
next.addEventListener('click', () => {
  round = (round + 1) % clues.length;
  fish.forEach(item => {
    item.disabled = false;
    item.classList.remove('found');
  });
  document.querySelector('#clue').textContent = clues[round].question;
  result.textContent = `${round} of 3 found. Choose a fish.`;
  next.hidden = true;
  fish[0].focus();
});
