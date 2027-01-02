const rides = document.querySelectorAll('[data-cost]');
const undo = document.querySelector('#undo');
const itinerary = [];
const holes = Array.from({length:12}, () => document.createElement('i'));
document.querySelector('.holes').append(...holes);

function printPass() {
  const used = itinerary.reduce((total, ride) => total + Number(ride.dataset.cost), 0);
  const left = holes.length - used;
  holes.forEach((hole, i) => hole.classList.toggle('used', i < used));
  document.querySelector('#balance').textContent = left;
  document.querySelector('.pass span').textContent = left === 1 ? 'credit left' : 'credits left';
  document.querySelector('#route').textContent = itinerary.map(ride => ride.firstChild.textContent.trim()).join(' / ') || 'No rides yet.';
  rides.forEach(ride => ride.disabled = Number(ride.dataset.cost) > left);
  undo.disabled = !itinerary.length;
}
rides.forEach(ride => ride.addEventListener('click', () => {
  itinerary.push(ride);
  printPass();
  if (ride.disabled) undo.focus();
}));
undo.addEventListener('click', () => {
  const last = itinerary.pop();
  if (!last) return;
  printPass();
  last.focus();
});
printPass();
