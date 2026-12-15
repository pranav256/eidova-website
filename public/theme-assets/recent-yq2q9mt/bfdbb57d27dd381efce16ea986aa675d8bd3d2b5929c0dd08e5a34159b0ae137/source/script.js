const from = document.querySelector('#from');
const after = document.querySelector('#after');
const answer = document.querySelector('#answer');
const later = document.querySelector('#later');
const firstCar = 9 * 60;
const lastCar = 17 * 60 + 40;

function clock(minutes) {
  return [Math.floor(minutes / 60), minutes % 60].map(n => String(n).padStart(2, '0')).join(':');
}

function station(name, minutes) {
  const row = document.createElement('p');
  const time = document.createElement('strong');
  time.textContent = clock(minutes);
  row.append(name, time);
  return row;
}

function findCar() {
  later.textContent = '';
  if (!after.value) {
    answer.textContent = 'Enter your earliest departure time.';
    return;
  }
  const [hour, minute] = after.value.split(':').map(Number);
  const departure = Math.max(firstCar, Math.ceil((hour * 60 + minute) / 20) * 20);
  const destination = from.options[1 - from.selectedIndex].text;
  if (departure > lastCar) {
    answer.textContent = `The last car has gone. The first car from ${from.value} tomorrow leaves at ${clock(firstCar)}.`;
    return;
  }
  const ride = document.createElement('span');
  ride.textContent = '7 minutes';
  answer.replaceChildren(station(from.value, departure), ride, station(destination, departure + 7));
  const more = [departure + 20, departure + 40].filter(time => time <= lastCar).map(clock);
  later.textContent = more.length ? `Later ${more.length === 1 ? 'car' : 'cars'} at ${more.join(' and ')}.` : 'This is the last car today.';
}

document.querySelector('form').addEventListener('submit', event => {
  event.preventDefault();
  findCar();
  answer.focus();
});
from.addEventListener('change', findCar);
after.addEventListener('input', findCar);
answer.tabIndex = -1;
findCar();
