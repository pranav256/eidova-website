const filterButtons = [...document.querySelectorAll('[data-filter]')];
const sessions = [...document.querySelectorAll('.session')];
filterButtons.forEach(button => button.addEventListener('click', () => {
  filterButtons.forEach(option => option.setAttribute('aria-pressed', String(option === button)));
  let count = 0;
  sessions.forEach(session => {
    session.hidden = button.dataset.filter !== 'all' && session.dataset.medium !== button.dataset.filter;
    if (!session.hidden) count++;
  });
  document.querySelector('#filter-status').textContent = `${count} ${count === 1 ? 'session' : 'sessions'} on the table`;
}));

const dialog = document.querySelector('#reservation');
const form = document.querySelector('#reservation-form');
const places = document.querySelector('#places');
const feedback = document.querySelector('#reservation-status');
let price = 0;
let chosenTitle = '';
let opener = null;

function updateTotal() {
  document.querySelector('#reservation-total').textContent = `Preview total: £${price * Number(places.value)} · No payment is taken`;
  feedback.textContent = '';
}

document.querySelectorAll('[data-reserve]').forEach(button => button.addEventListener('click', () => {
  opener = button;
  price = Number(button.dataset.price);
  chosenTitle = button.dataset.reserve;
  document.querySelector('#chosen-session').textContent = chosenTitle;
  updateTotal();
  dialog.showModal();
  document.querySelector('#visitor-name').focus();
}));
places.addEventListener('change', updateTotal);
form.addEventListener('input', () => { feedback.textContent = ''; });
document.querySelector('[data-close]').addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => opener?.focus({ preventScroll: true }));
form.addEventListener('submit', event => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  feedback.textContent = `${places.value} ${places.value === '1' ? 'place' : 'places'} selected for “${chosenTitle}” in this preview. No booking, personal data or payment was sent.`;
});
