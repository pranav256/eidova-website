const guests = document.querySelector('#guests');
function serve() {
  const oils = [...document.querySelectorAll('input:checked')].map(input => input.value);
  const total = oils.length * 10 * Number(guests.value);
  document.querySelector('#order').value = oils.length ? oils.join(' → ') + ' · ' + total + ' ml total' : 'Choose an oil to start your flight.';
}
document.querySelector('main').addEventListener('change', serve);
serve();
