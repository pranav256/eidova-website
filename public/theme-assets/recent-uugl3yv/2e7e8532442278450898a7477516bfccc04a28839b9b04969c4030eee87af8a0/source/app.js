const claims = [
  ['Rae', 'Mine has little white spots. The solicitor next to me had spots too, but I can hang mine by its handle.', 0],
  ['Kit', 'I brought the blue one that looks like a clear summer sky. There’s not a speck on it.', 2],
  ['Bea', 'The last train leaves in five minutes! I need the spotted one with the straight grip.', 1]
];
const rack = [...document.querySelectorAll('#rack button')];
const next = document.querySelector('#next');
const note = document.querySelector('blockquote');
const statusLine = document.querySelector('[role=status]');
const book = document.querySelector('ol');
let index = 0;
function readNote() {
  const [name, clue] = claims[index];
  note.textContent = `“${clue}” (${name})`;
  statusLine.textContent = `Note ${index + 1} of ${claims.length}`;
  next.hidden = true;
  rack.forEach(button => { button.disabled = button.hasAttribute('data-returned'); });
}
rack.forEach((button, i) => button.addEventListener('click', () => {
  const [name, , match] = claims[index];
  if (i !== match) {
    statusLine.textContent = `Try again. ${button.getAttribute('aria-label')}`;
    return;
  }
  if (!index) book.replaceChildren();
  const row = document.createElement('li');
  row.textContent = `${name} collected ${button.dataset.action.toLowerCase()}.`;
  book.append(row);
  button.dataset.returned = '';
  rack.forEach(item => { item.disabled = true; });
  statusLine.textContent = row.textContent;
  if (index + 1 < claims.length) {
    next.hidden = false;
    next.focus();
  } else {
    note.textContent = 'All three umbrellas are home.';
    document.querySelector('#restart').focus();
  }
}));
next.addEventListener('click', () => { index++; readNote(); rack.find(button => !button.disabled).focus(); });
document.querySelector('#restart').addEventListener('click', () => {
  index = 0;
  book.replaceChildren(document.createElement('li'));
  book.firstChild.textContent = 'No umbrellas returned yet.';
  rack.forEach(button => { delete button.dataset.returned; });
  readNote();
  document.querySelector('h1').scrollIntoView();
  rack[0].focus({preventScroll:true});
});
readNote();
