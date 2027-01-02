const appearance = matchMedia('(prefers-color-scheme: dark)');
function setMode() {
  const mode = new URLSearchParams(location.search).get('mode');
  document.documentElement.dataset.mode = ['light', 'dark'].includes(mode) ? mode : appearance.matches ? 'dark' : 'light';
}
setMode();
appearance.addEventListener('change', setMode);

const pieces = document.querySelectorAll('article');
const printList = document.querySelector('#print');
const list = document.querySelector('#packing ul');

function recalculate() {
  let total = 0;
  let count = 0;
  list.replaceChildren();
  for (const piece of pieces) {
    const quantity = Number(piece.querySelector('.quantity span').textContent);
    if (!quantity) continue;
    const amount = quantity * Number(piece.dataset.price);
    const item = document.createElement('li');
    const price = document.createElement('span');
    price.textContent = `£${amount}`;
    item.append(`${quantity} × ${piece.querySelector('h2').textContent}`, price);
    list.append(item);
    count += quantity;
    total += amount;
  }
  document.querySelector('#count').textContent = count;
  document.querySelector('#empty').hidden = count > 0;
  document.querySelector('#summary span').textContent = `${count} ${count === 1 ? 'piece' : 'pieces'}`;
  document.querySelector('#summary b').textContent = `£${total}`;
  printList.disabled = count === 0;
  if (!count) printHelp.hidden = true;
}

for (const piece of pieces) {
  const [remove, add] = piece.querySelectorAll('button');
  const number = piece.querySelector('.quantity span');
  function change(delta) {
    const quantity = Number(number.textContent) + delta;
    number.textContent = quantity;
    if (!quantity) add.focus();
    remove.disabled = quantity === 0;
    recalculate();
  }
  remove.addEventListener('click', () => change(-1));
  add.addEventListener('click', () => change(1));
}
const printHelp = document.createElement('p');
printHelp.id = 'print-help';
printHelp.setAttribute('role', 'status');
printHelp.hidden = true;
printList.after(printHelp);
const modalBlocked = window.origin === 'null' && location.protocol !== 'file:';
if (modalBlocked) printList.textContent = 'Printing instructions';
printList.addEventListener('click', () => {
  if (!modalBlocked) return window.print();
  printHelp.hidden = false;
  printHelp.textContent = 'Your packing list is ready. Use your browser’s Print command (Ctrl+P or ⌘P) to print it or save a PDF.';
});
