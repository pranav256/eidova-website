const drills = [
  {start:14, target:74, min:20, max:55, initial:35},
  {start:80, target:20, min:42, max:75, initial:62},
  {start:26, target:90, min:30, max:62, initial:43}
];
const choices = [...document.querySelectorAll('.list button')];
const aim = document.querySelector('#aim');
const result = document.querySelector('#result');
const returnLine = document.querySelector('#return');
const solved = new Set();
let table = 0;
const x = mark => 40 + 8.8 * mark;

function draw() {
  const {start, target} = drills[table];
  const mark = aim.valueAsNumber;
  document.querySelector('#mark').value = mark;
  document.querySelector('#contact').setAttribute('transform', `translate(${x(mark)} 0)`);
  document.querySelector('#incoming').setAttribute('d', `M${x(start)} 270L${x(mark)} 50`);
  document.querySelector('#route').textContent = `Ball at ${start}, cushion at ${mark}, striped ring at ${target}.`;
  returnLine.removeAttribute('d');
  result.textContent = `Table ${table + 1}. ${choices[table].firstChild.textContent.slice(4)}`;
}
function selectTable(index) {
  table = index;
  const {start, target, min, max, initial} = drills[table];
  aim.min = min;
  aim.max = max;
  aim.value = initial;
  document.querySelector('#position').textContent = `Ball at ${start}`;
  document.querySelector('#destination').textContent = `Ring at ${target}`;
  document.querySelector('#target').setAttribute('transform', `translate(${x(target)} 270)`);
  document.querySelector('#ball').setAttribute('transform', `translate(${x(start)} 270)`);
  choices.forEach((button, i) => button.setAttribute('aria-pressed', String(i === table)));
  draw();
}
function updateRecord() {
  document.querySelector('#record').value = `${solved.size} of ${drills.length} solved`;
  choices.forEach((button, i) => button.querySelector('span').textContent = solved.has(i) ? 'Solved' : 'Open');
}
aim.addEventListener('input', draw);
document.querySelector('#check').addEventListener('click', () => {
  const {start, target} = drills[table];
  const mark = aim.valueAsNumber;
  const landing = 2 * mark - start;
  const delta = landing - target;
  returnLine.setAttribute('d', `M${x(mark)} 50L${x(landing)} 270`);
  const hit = Math.abs(delta) <= 2;
  if (hit) solved.add(table);
  result.textContent = `Return at ${landing}. ` + (hit ? 'Inside the ring.' : `Move the mark ${Math.abs(delta) / 2} to the ${delta < 0 ? 'right' : 'left'}.`);
  updateRecord();
});
choices.forEach((button, index) => button.addEventListener('click', () => {
  selectTable(index);
  aim.focus({preventScroll:true});
  document.querySelector('#table').scrollIntoView();
}));
document.querySelector('#next').addEventListener('click', () => selectTable((table + 1) % drills.length));
document.querySelector('#reset').addEventListener('click', () => {
  solved.clear();
  updateRecord();
  choices[0].click();
});
selectTable(0);
