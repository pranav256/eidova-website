const register = [
  ['W17', 'Blue', 'Suitcase', 'Belt 2', 'Hard shell with a silver side handle and four wheels.'],
  ['W21', 'Red', 'Backpack', 'Gate 6', 'A narrow top loop and one deep zipped pocket.'],
  ['W26', 'Green', 'Holdall', 'Taxi rank', 'Black webbing handles and a rounded end compartment.'],
  ['W33', 'Red', 'Suitcase', 'Belt 1', 'A ribbed cabin case. A small scuff crosses the underside.'],
  ['W42', 'Blue', 'Holdall', 'Exit C', 'Canvas sides and a spare zip pull inside the end pocket.'],
  ['W48', 'Green', 'Backpack', 'Belt 2', 'Green nylon with an empty sleeve for a name card inside.']
];
const form = document.querySelector('form');
const results = document.querySelector('#matches');
const ticket = document.querySelector('#ticket');
const illustration = document.querySelector('#case');
const saved = document.querySelector('#saved');
const clear = document.querySelector('#clear');
const promptText = saved.textContent;
function inspect([ref, colour, type, place, detail], button) {
  const caption = `${ref}. ${colour} ${type.toLowerCase()}`;
  for (const row of results.children) row.setAttribute('aria-pressed', String(row === button));
  illustration.dataset.colour = colour;
  illustration.dataset.type = type;
  document.querySelector('#bag-name').textContent = caption;
  document.querySelector('#selected').textContent = caption;
  document.querySelector('#ref').textContent = caption;
  document.querySelector('#detail').textContent = `Found near ${place}. ${detail}`;
  ticket.hidden = false;
}
function search(type, colour) {
  const bags = register.filter(bag => (!type || bag[2] === type) && (!colour || bag[1] === colour));
  results.replaceChildren();
  document.querySelector('#count').textContent = `${bags.length} ${bags.length === 1 ? 'match' : 'matches'}`;
  document.querySelector('#none').hidden = bags.length !== 0;
  ticket.hidden = !bags.length;
  document.querySelector('figure').hidden = !bags.length;
  for (const bag of bags) {
    const [ref, shade, shape, place] = bag;
    const row = document.createElement('button');
    for (const cell of [ref, `${shade} ${shape.toLowerCase()}`, place]) {
      const span = document.createElement('span');
      span.textContent = cell;
      row.append(span);
    }
    row.addEventListener('click', () => {
      inspect(bag, row);
      ticket.scrollIntoView({block:'nearest'});
    });
    results.append(row);
  }
  if (bags.length) inspect(bags[0], results.firstElementChild);
}
form.addEventListener('submit', event => {
  event.preventDefault();
  search(document.querySelector('#type').value, document.querySelector('#colour').value);
  document.querySelector('#board').focus();
});
form.addEventListener('reset', () => search('', ''));
document.querySelector('#keep').addEventListener('click', () => {
  saved.textContent = `Your reference is ${document.querySelector('#ref').textContent}.`;
  clear.hidden = false;
  document.querySelector('#desk').scrollIntoView();
});
clear.addEventListener('click', () => {
  saved.textContent = promptText;
  clear.hidden = true;
  document.querySelector(ticket.hidden ? '#board' : '#keep').focus();
});
search('', '');
