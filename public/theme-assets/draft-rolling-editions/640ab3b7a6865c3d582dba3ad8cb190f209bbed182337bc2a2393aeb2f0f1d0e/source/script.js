const lines = [...document.querySelectorAll('.strip p')];
const alternatives = [
  ['Before the gulls wake', 'At the edge of winter'],
  ['a lantern spills its gold', 'the tide carries a whisper'],
  ['under the railway bridge.', 'past the sleeping boats.']
];
const choice = [0, 0, 0];
const file = document.querySelector('#download');
const sheet = document.querySelector('#poem');
const paper = document.querySelector('select');
function update() {
  lines.forEach((line, index) => line.textContent = alternatives[index][choice[index]]);
  const edition = choice.map(n => n + 1).join('');
  document.querySelector('output').textContent = `Edition ${edition} · ${lines.map(line => line.textContent).join(' ')}`;
  file.download = `third-bell-${edition}.txt`;
  file.href = 'data:text/plain;charset=utf-8,' + encodeURIComponent(lines.map(line => line.textContent).join('\n') + '\n\nThird Bell Press · ' + edition);
}
lines.forEach((line, index) => {
  alternatives[index].unshift(line.textContent);
  const button = line.nextElementSibling;
  button.hidden = false;
  button.addEventListener('click', () => {
    choice[index] = (choice[index] + 1) % alternatives[index].length;
    update();
  });
});
document.querySelector('#reset').addEventListener('click', () => {
  choice.fill(0);
  update();
});
paper.addEventListener('change', () => sheet.dataset.paper = paper.value);
sheet.dataset.paper = paper.value;
document.querySelector('#how').textContent = 'Try three versions of each line.';
document.querySelector('.actions').hidden = false;
update();
