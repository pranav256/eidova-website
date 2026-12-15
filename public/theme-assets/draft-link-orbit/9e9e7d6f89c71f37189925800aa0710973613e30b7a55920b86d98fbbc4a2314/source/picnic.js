const lessons = [
  ['I eat an apple.', ['Je', 'mange', 'une', 'pomme']],
  ['You drink some lemonade.', ['Tu', 'bois', 'de la', 'limonade']],
  ['We share the bread.', ['Nous', 'partageons', 'le', 'pain']]
];
const words = document.querySelector('#words');
const line = document.querySelector('#line');
const hint = document.querySelector('#hint');
const next = document.querySelector('#next');
let lesson = 0;

function start(focus) {
  const [english, french] = lessons[lesson];
  document.querySelector('#prompt').textContent = english;
  document.querySelector('#progress').textContent = `Sentence ${lesson + 1} of ${lessons.length}`;
  words.replaceChildren();
  line.textContent = '';
  hint.textContent = '';
  next.hidden = true;
  let count = 0;
  for (const index of [[2, 0, 3, 1], [3, 1, 0, 2], [1, 3, 2, 0]][lesson]) {
    const button = document.createElement('button');
    button.textContent = french[index];
    button.lang = 'fr';
    button.addEventListener('click', () => {
      if (index !== count) {
        const word = document.createElement('span');
        word.lang = 'fr';
        word.textContent = french[count];
        hint.replaceChildren('Try “', word, '” next.');
        return;
      }
      button.disabled = true;
      hint.textContent = '';
      count++;
      line.textContent = french.slice(0, count).join(' ');
      if (count === french.length) {
        line.textContent += '.';
        hint.textContent = lesson === lessons.length - 1 ? 'All three sentences complete.' : 'That’s right.';
        next.textContent = lesson === lessons.length - 1 ? 'Play again' : 'Next sentence';
        next.hidden = false;
        next.focus();
      } else words.querySelector(':enabled').focus();
    });
    words.append(button);
  }
  if (focus) words.firstElementChild.focus();
}
document.querySelector('#again').addEventListener('click', () => start(true));
next.addEventListener('click', () => {
  lesson = (lesson + 1) % lessons.length;
  start(true);
});
document.querySelector('#activity').hidden = false;
start(false);
