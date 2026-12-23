const breadCount = document.querySelector('#breadCount');
const people = document.querySelector('#people');
const rounds = document.querySelector('#rounds');
let person = 0;

function highlight() {
  rounds.style.setProperty('--start', `${360 * person / Number(people.value)}deg`);
  document.querySelector('#person').textContent = `Blue shows person ${person + 1} of ${people.value}.`;
}

function share() {
  const breads = Number(breadCount.value);
  const diners = Number(people.value);
  rounds.replaceChildren();
  rounds.style.setProperty('--slice', `${360 / diners}deg`);
  for (let i = 0; i < breads; i++) rounds.append(document.createElement('div'));
  let divisor = Math.min(breads, diners);
  while (breads % divisor || diners % divisor) divisor--;
  const top = breads / divisor;
  const bottom = diners / divisor;
  const fraction = bottom === 1 ? String(top) : `${top}/${bottom}`;
  document.querySelector('#portion').value = fraction;
  document.querySelector('#unit').textContent = bottom === 1 ? (top === 1 ? 'whole flatbread' : 'whole flatbreads') : 'of a flatbread';
  document.querySelector('#equation').textContent = `${breads} ÷ ${diners} = ${breads}/${diners}` + (divisor > 1 ? ` = ${fraction}` : '');
  document.querySelector('#pieces').textContent = `Cut each bread into ${diners} equal slices. Give each person ${breads} ${breads === 1 ? 'slice' : 'slices'}.`;
  person = 0;
  highlight();
}

breadCount.addEventListener('change', share);
people.addEventListener('change', share);
document.querySelector('#next').addEventListener('click', () => {
  person = (person + 1) % Number(people.value);
  highlight();
});
document.querySelector('#reset').addEventListener('click', () => {
  breadCount.value = '3';
  people.value = '4';
  share();
});
document.querySelector('#example').addEventListener('click', () => {
  breadCount.value = '4';
  people.value = '6';
  share();
  breadCount.focus();
});
share();
