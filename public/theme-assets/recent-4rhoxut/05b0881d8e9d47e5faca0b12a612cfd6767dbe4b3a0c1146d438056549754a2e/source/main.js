const book = document.querySelector('#book');
const pace = document.querySelector('#pace');
const trip = document.querySelector('#trip');
const cover = document.querySelector('#cover');
function plan() {
  const duration = Math.ceil(book.value / pace.value);
  const count = Math.ceil(duration / trip.value);
  cover.dataset.book = book.selectedIndex;
  cover.querySelector('h2').textContent = book.selectedOptions[0].text;
  cover.querySelector('small').textContent = ['By June Lea', 'By Robin Birch', 'By Alva Moss'][book.selectedIndex];
  document.querySelector('#minutes').textContent = `${trip.value} minutes`;
  document.querySelector('output').value = `${count} trips`;
  const last = duration % trip.value || trip.valueAsNumber;
  document.querySelector('#last').textContent = `${last} minute${last === 1 ? '' : 's'} on the final trip`;
  document.querySelector('#length').textContent = `Original length: ${book.value} minutes`;
}
document.querySelector('#shelf').addEventListener('input', plan);
plan();
