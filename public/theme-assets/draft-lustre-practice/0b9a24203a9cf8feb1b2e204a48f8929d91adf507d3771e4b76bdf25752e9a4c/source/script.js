const samples = {
  reed: 'Reed green, amber and sea blue',
  rose: 'Old rose, apricot and plum',
  slate: 'Slate blue, pearl and indigo'
};
const hour = document.querySelector('#hour');
const room = document.querySelector('#mode');

function illuminate() {
  const glass = document.querySelector(':checked').value;
  const shift = Number(hour.value) - 12;
  const length = .17 + Math.abs(shift) * .014;
  const stamp = hour.value.padStart(2, '0') + ':00';
  const direction = shift < 0 ? 'to the right' : shift > 0 ? 'to the left' : 'straight ahead';
  document.documentElement.dataset.glass = glass;
  document.querySelector('#caption').textContent = samples[glass];
  document.querySelector('#time').value = stamp;
  hour.setAttribute('aria-valuetext', stamp);
  document.querySelector('#reflection').setAttribute('transform', `translate(0 489) skewX(${shift * -6}) scale(1 ${-length}) translate(0 -466)`);
  document.querySelector('#glint').setAttribute('transform', `translate(${shift * 42} 0)`);
  document.querySelector('#note').textContent = `The ${glass} glass casts a ${shift ? 'longer' : 'short'} reflection ${direction}.`;
}

document.querySelector('fieldset').addEventListener('change', illuminate);
hour.addEventListener('input', illuminate);
room.addEventListener('click', () => {
  const dark = document.body.dataset.mode !== 'dark';
  document.body.dataset.mode = dark ? 'dark' : 'light';
  room.textContent = dark ? 'Light room' : 'Dark room';
});
illuminate();
