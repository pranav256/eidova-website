const form = document.querySelector('#journey');
const field = id => document.getElementById(id);
const minute = 60_000;
const day = 1440 * minute;
const log = [];
let crossing;
const dateText = (time, options) => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...options }).format(time);
const date = time => dateText(time, { day: 'numeric', month: 'short', year: 'numeric' });
const clock = time => dateText(time, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const offsetText = value => 'UTC' + (value < 0 ? '−' : '+') + String(Math.floor(Math.abs(value))).padStart(2, '0') + ':' + String(Math.round((Math.abs(value) % 1) * 60)).padStart(2, '0');

function reconstruct() {
  if (!form.reportValidity()) return;
  const local = Date.parse(field('departure').value + 'Z');
  const origin = Number(field('origin').value), destination = Number(field('destination').value);
  const hours = field('hours').valueAsNumber, minutes = field('minutes').valueAsNumber;
  const duration = (hours * 60 + minutes) * minute;
  const departure = local - origin * 60 * minute;
  const arrival = departure + duration;
  const localArrival = arrival + destination * 60 * minute;
  const shift = Math.floor(localArrival / day) - Math.floor(local / day);
  field('day-shift').textContent = shift === 0 ? 'Same calendar date' : shift === -1 ? 'Previous calendar date' : shift === 1 ? 'Next calendar date' : Math.abs(shift) + ' calendar dates ' + (shift > 0 ? 'later' : 'earlier');
  field('arrival-date').textContent = dateText(localArrival, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  field('arrival-time').textContent = clock(localArrival);
  field('arrival-offset').textContent = offsetText(destination);
  const difference = destination - origin;
  field('explanation').textContent = hours + ' hours ' + minutes + ' minutes have passed. ' + (difference === 0 ? 'Both clocks use the same UTC offset.' : 'The arrival clock is ' + Math.abs(difference) + ' hours ' + (difference < 0 ? 'behind' : 'ahead of') + ' the departure clock.');
  field('utc-departure').textContent = date(departure) + ', ' + clock(departure);
  field('elapsed').textContent = '+' + hours + 'h ' + minutes + 'm';
  field('utc-arrival').textContent = date(arrival) + ', ' + clock(arrival);
  field('offset-step').textContent = (destination < 0 ? '−' : '+') + Math.abs(destination) + 'h';
  crossing = { departure: date(local) + ' ' + clock(local) + ' ' + offsetText(origin), arrival: date(localArrival) + ' ' + clock(localArrival) + ' ' + offsetText(destination), duration: hours + 'h ' + minutes + 'm', shift: field('day-shift').textContent };
}
form.addEventListener('submit', event => { event.preventDefault(); reconstruct(); });
const examples = {
  east: ['2026-06-16T00:30', '12', '-10', 8, 30],
  west: ['2026-11-30T21:15', '-10', '12', 8, 45],
  leap: ['2028-02-29T23:00', '14', '-12', 4, 0]
};
document.querySelectorAll('[data-example]').forEach(button => button.addEventListener('click', () => {
  const values = examples[button.dataset.example];
  ['departure', 'origin', 'destination', 'hours', 'minutes'].forEach((id, i) => { field(id).value = values[i]; });
  reconstruct();
}));
field('pin').addEventListener('click', () => {
  if (!form.reportValidity()) return;
  reconstruct();
  if (log.length === 10) { field('log-status').textContent = 'The ten-record log is full. Download it before opening a fresh page.'; return; }
  log.push({ ...crossing });
  const item = document.createElement('li');
  for (const [text, detail] of [[crossing.departure, 'Departure · ' + crossing.duration + ' elapsed'], [crossing.arrival, crossing.shift]]) {
    const span = document.createElement('span'), small = document.createElement('small');
    span.textContent = text;
    small.textContent = detail;
    span.append(small);
    item.append(span);
  }
  field('entries').append(item);
  field('log-status').textContent = log.length + ' of 10 crossings kept in this page. Refreshing clears the log.';
  field('export').disabled = false;
});
field('export').addEventListener('click', () => {
  const rows = [['Departure local', 'Arrival local', 'Elapsed', 'Calendar shift'], ...log.map(entry => [entry.departure, entry.arrival, entry.duration, entry.shift])];
  const csv = rows.map(row => row.map(value => '"' + value.replaceAll('"', '""') + '"').join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url; link.download = 'other-meridian-crossings.csv'; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
reconstruct();
