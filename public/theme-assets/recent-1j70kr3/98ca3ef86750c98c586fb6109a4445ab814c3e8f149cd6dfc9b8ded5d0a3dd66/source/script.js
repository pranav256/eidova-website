const wind = document.getElementById('wind');
const bag = document.getElementById('bag');
function compare() {
  const speed = wind.valueAsNumber;
  document.getElementById('speed').textContent = speed + ' km/h';
  let count = 0;
  for (const kite of document.querySelectorAll('.sails article')) {
    const {low, high, length} = kite.dataset;
    const issues = [];
    if (speed < Number(low)) issues.push('Too little wind');
    if (speed > Number(high)) issues.push('Too much wind');
    if (bag.checked && Number(length) > 60) issues.push('Bag too short');
    if (!issues.length) count++;
    kite.classList.toggle('match', !issues.length);
    kite.querySelector('.fit').textContent = issues.join(' · ') || 'Fits your choice';
  }
  document.getElementById('matches').value = count === 0 ? 'No matches at this speed and bag size.' : count + (count === 1 ? ' kite fits' : ' kites fit');
}
wind.addEventListener('input', compare);
bag.addEventListener('change', compare);
compare();
