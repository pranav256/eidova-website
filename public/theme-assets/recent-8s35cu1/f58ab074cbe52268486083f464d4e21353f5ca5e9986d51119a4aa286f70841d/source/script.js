const notes = [
  [['Lemon','Lemon peel snaps between your fingers.','#f6d773'],['Pear','A cut pear cools on the windowsill.','#c1d391']],
  [['Iris','Iris brings the softness of a powdered glove.','#9580c2'],['Rose','Rose petals cling to a damp sleeve.','#de8d96']],
  [['Cedar','The last trace is a dry cedar drawer.','#925738'],['Moss','Moss leaves the smell of shaded stone.','#577060']]
];
const stages = ['Opening','Heart','Base'];
const selected = [0,0,0];
const rack = document.querySelector('#notes');
function readCard() {
  const chosen = notes.map((row,i) => row[selected[i]]);
  const description = chosen.map(note => note[1]).join(' ');
  const names = chosen.map(note => note[0]).join(', ');
  document.querySelector('#reading').textContent = description;
  document.querySelector('#art').textContent = 'Layers of ' + names;
  document.querySelector('#save').href = 'data:text/plain;charset=utf-8,' + encodeURIComponent(names + '\n\n' + description);
  chosen.forEach((note,i) => {
    document.querySelector('#layers').children[i].setAttribute('fill', note[2]);
    rack.children[i].querySelectorAll('button').forEach((button,j) => button.setAttribute('aria-pressed', selected[i] === j));
  });
}
notes.forEach((row,i) => {
  const group = document.createElement('fieldset');
  const label = document.createElement('legend');
  label.textContent = stages[i];
  group.append(label);
  row.forEach(([name],j) => {
    const button = document.createElement('button');
    button.textContent = name;
    button.addEventListener('click', () => { selected[i] = j; readCard(); });
    group.append(button);
  });
  rack.append(group);
});
readCard();
