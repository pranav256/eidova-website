const checkout = document.querySelector('#date');
const kind = document.querySelector('#kind');
const renew = document.querySelector('#renew');
const due = document.querySelector('#due');
const message = document.querySelector('#message');
const term = document.querySelector('#term');
const caption = document.querySelector('#caption');
const iso = date => date.toISOString().slice(0,10);
function closed(date) {
  return date.getUTCDay() === 0 || ['01-01','12-25'].includes(iso(date).slice(5));
}
function format(date) {
  return date.toLocaleDateString('en-GB', {day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
}
function calculate() {
  const date = checkout.valueAsDate;
  if (!checkout.validity.valid || !date || closed(date)) {
    due.removeAttribute('datetime');
    due.textContent = 'Choose a date';
    caption.textContent = 'Checkout unavailable';
    message.textContent = !checkout.validity.valid || !date ? 'Choose a date from 2000 through 2099.' : 'The branch is closed that day. Choose another checkout date.';
    term.textContent = '';
    return;
  }
  const days = Number(kind.value);
  const periods = renew.checked ? 2 : 1;
  const notes = [];
  for (let i = 0; i < periods; i++) {
    date.setUTCDate(date.getUTCDate() + days);
    const planned = format(date);
    if (closed(date)) {
      do date.setUTCDate(date.getUTCDate() + 1); while (closed(date));
      notes.push(planned + ' moved to ' + format(date) + ' for closure.');
    }
    if (!i && renew.checked) term.textContent = 'First return date ' + format(date);
  }
  if (!renew.checked) term.textContent = days + ' calendar days after checkout, adjusted for closures.';
  caption.textContent = renew.checked ? 'Return after renewal' : 'Return by';
  due.dateTime = iso(date);
  due.textContent = format(date);
  message.textContent = notes.join(' ') || 'The branch is open on the return date.';
}
checkout.oninput = kind.onchange = renew.onchange = calculate;
document.querySelector('button').onclick = () => {
  checkout.value = checkout.defaultValue;
  kind.selectedIndex = 0;
  renew.checked = false;
  calculate();
};
calculate();
