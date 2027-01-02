const sources = [
  ['Milk Street, Monday', '06:15 scheduled. Fog held the vessel at the pontoon. Lines cast off at 06:40. Old Quay arrival at 06:55.', 'Harbour dispatcher'],
  ['Persons on board', '42 adults and 3 children boarded at Milk Street. The master signed for a crew of three. Total on board was 48.', 'Purser, sailing 01'],
  ['Ticket window', 'From Monday a single adult ticket costs £4. Children travel for £2. Last week’s £3 introductory ticket has expired.', 'Quay office']
];
const buttons = document.querySelectorAll('aside button');
const feedback = document.querySelector('#feedback');
const form = document.querySelector('#edit');
const fieldNames = ['departure time', 'passenger count', 'adult fare'];
function openSource(index) {
  buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
  const [title, record, byline] = sources[index];
  document.querySelector('#source-title').textContent = title;
  document.querySelector('#record').textContent = record;
  document.querySelector('#byline').textContent = byline;
}
buttons.forEach((button, i) => button.addEventListener('click', () => openSource(i)));
form.addEventListener('submit', event => {
  event.preventDefault();
  const expected = ['06:40', '45', '£4'];
  const missing = expected.flatMap((value, i) => form.elements[i].value === value ? [] : [fieldNames[i]]);
  feedback.textContent = missing.length ? `${3 - missing.length} of 3 confirmed. Recheck ${missing.join(', ')}.` : 'All three details match the records. Your copy is ready.';
});
form.addEventListener('input', () => { feedback.textContent = ''; });
form.addEventListener('reset', () => { feedback.textContent = 'Original draft restored.'; openSource(0); });
openSource(0);
