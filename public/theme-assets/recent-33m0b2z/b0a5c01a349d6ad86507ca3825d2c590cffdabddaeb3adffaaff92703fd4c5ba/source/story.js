const friends = document.querySelector('fieldset');
const twist = document.querySelector('details');
const scenes = [
  ['the midnight train', 'The train pulled away with nobody at the wheel.', 'At the next station, an old umbrella climbed aboard and asked for a ticket to yesterday.'],
  ['the floating orchard', 'Outside the window, an apple tree floated past with a ladder hanging from its lowest branch.', 'Every apple whispered a different secret about the person who picked it.'],
  ['the upside-down town', 'Across the river, all the houses had turned upside down.', 'A baker needed help catching the loaves as they fell up into the sky.'],
  ['the sleepy sea', 'A sea of pillows spread all the way to the horizon.', 'One pillow sneezed, and a flock of tiny clouds flew out.'],
];
const introductions = {
  Pip: 'Pip heard a tiny wish rattling in an empty suitcase.',
  Bean: 'Bean had one silver seed left and a whole night to find it a home.',
  Rue: 'Rue opened a jar of echoes and heard a voice calling for help.',
  Moss: 'Moss found a map tucked in a book nobody remembered borrowing.',
  Kit: 'Kit packed a spool of starlight and set out to mend a hole in the sky.',
};
let index = 0;
function tell() {
  const name = friends.querySelector(':checked').value;
  const [title, place, surprise] = scenes[index];
  document.querySelector('#chapter').textContent = `${name} and ${title}`;
  document.querySelector('#opening').textContent = `${introductions[name]} ${place}`;
  twist.open = false;
  document.querySelector('#twist').textContent = surprise;
}
friends.addEventListener('change', tell);
document.querySelector('#change').addEventListener('click', () => {
  index = (index + 1) % scenes.length;
  tell();
});
const printButton = document.querySelector('#print');
const printHelp = document.createElement('p');
printHelp.id = 'print-help';
printHelp.setAttribute('role', 'status');
printHelp.hidden = true;
printButton.after(printHelp);
const modalBlocked = window.origin === 'null' && location.protocol !== 'file:';
if (modalBlocked) printButton.textContent = 'Printing instructions';
printButton.addEventListener('click', () => {
  if (!modalBlocked) return window.print();
  printHelp.hidden = false;
  printHelp.textContent = 'Your story is ready. Use your browser’s Print command (Ctrl+P or ⌘P) to print it or save a PDF.';
});
tell();
