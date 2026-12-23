const form = document.querySelector('form');
const animal = document.querySelector('#animal');
const message = document.querySelector('#message');
const portrait = document.querySelector('svg');

function updateCard() {
  for (const face of portrait.querySelectorAll('g[id]')) {
    face.toggleAttribute('hidden', face.id !== animal.value);
  }
  portrait.setAttribute('aria-label', `${animal.selectedOptions[0].text} carrying a letter`);
  document.querySelector('figcaption').textContent = message.value;
}

const printButton = form.querySelector('button');
const printHelp = document.createElement('p');
printHelp.id = 'print-help';
printHelp.setAttribute('role', 'status');
printHelp.hidden = true;
form.append(printHelp);
const modalBlocked = window.origin === 'null' && location.protocol !== 'file:';
if (modalBlocked) printButton.textContent = 'Printing instructions';
form.addEventListener('input', () => {
  printHelp.hidden = true;
  updateCard();
});
form.addEventListener('submit', event => {
  event.preventDefault();
  if (!modalBlocked) return window.print();
  printHelp.hidden = false;
  printHelp.textContent = 'Your postcard is ready. Use your browser’s Print command (Ctrl+P or ⌘P) to print it or save a PDF.';
});
window.addEventListener('pageshow', updateCard);
updateCard();
