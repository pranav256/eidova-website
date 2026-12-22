const departure = document.querySelector('#time');
const party = document.querySelector('#party');
const preview = document.querySelector('#preview');
function plan() {
  const dusk = departure.value === 'dusk';
  const count = Number(party.value);
  document.querySelector('figure').classList.toggle('evening', dusk);
  document.querySelector('#caption').textContent = dusk ? 'Last light on the ridge' : 'First light over the valley';
  document.querySelector('#view').textContent = `Striped balloons drift over a wooded valley at ${dusk ? 'sunset' : 'sunrise'}.`;
  preview.textContent = dusk ? 'See morning sky' : 'See evening sky';
  document.querySelector('#total').textContent = `£${count * (dusk ? 195 : 165)} for ${count} ${count === 1 ? 'passenger' : 'passengers'}`;
  document.querySelector('#itinerary').textContent = `Meet at Alder Farm at ${dusk ? '5 pm' : '5 am'}. Expect to return by ${dusk ? '8 pm' : '8 am'}.`;
}
preview.addEventListener('click', () => {
  departure.value = departure.value === 'dawn' ? 'dusk' : 'dawn';
  plan();
});
departure.addEventListener('change', plan);
party.addEventListener('change', plan);
plan();
