const tide = document.querySelector('#tide');
const labels = ['Low tide', 'Rising tide', 'High tide'];
const descriptions = [
  'The mud is open. Look for oystercatchers along the shell bank.',
  'The shell bank is under water. Watch the curlew probe the last strip of mud.',
  'The channel is full. A great egret waits beside the reeds.'
];
function reveal() {
  const stage = tide.valueAsNumber;
  document.querySelector('#level').textContent = labels[stage];
  tide.setAttribute('aria-valuetext', labels[stage]);
  document.querySelector('#view').textContent = descriptions[stage];
  document.querySelector('#water').setAttribute('transform', `translate(0 259) scale(1 ${1 + stage * .42}) translate(0 -259)`);
  document.querySelectorAll('#flock use').forEach((bird, i) => {
    bird.style.display = i < stage ? 'none' : '';
  });
}
tide.addEventListener('input', reveal);
reveal();
const counts = [];
document.querySelectorAll('article').forEach((entry, index) => {
  entry.querySelector('button').addEventListener('click', () => {
    tide.value = index;
    reveal();
    tide.focus({ preventScroll: true });
    document.querySelector('.stage').scrollIntoView({ block: 'center' });
  });
  const name = entry.querySelector('h3').textContent;
  const row = document.createElement('div');
  const number = document.createElement('span');
  number.textContent = '0';
  counts.push(0);
  const remove = document.createElement('button');
  const add = document.createElement('button');
  remove.textContent = '−';
  remove.disabled = true;
  add.textContent = '+';
  remove.setAttribute('aria-label', `Remove one ${name}`);
  add.setAttribute('aria-label', `Add one ${name}`);
  function change(delta) {
    counts[index] += delta;
    number.textContent = counts[index];
    remove.disabled = counts[index] === 0;
    const total = counts.reduce((sum, n) => sum + n, 0);
    document.querySelector('#total').textContent = `${total} ${total === 1 ? 'bird' : 'birds'}`;
  }
  add.addEventListener('click', () => change(1));
  remove.addEventListener('click', () => change(-1));
  row.append(name, remove, number, add);
  document.querySelector('#counts').append(row);
});
document.querySelector('#dusk').addEventListener('click', event => {
  const dark = document.documentElement.dataset.mode !== 'dark';
  document.documentElement.dataset.mode = dark ? 'dark' : 'light';
  event.currentTarget.setAttribute('aria-pressed', String(dark));
});
