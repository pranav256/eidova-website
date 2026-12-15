const specimens = [[10,72],[30,78],[8,84]];
const names = ['Fossil A', 'Fossil B', 'Fossil C'];
const form = document.querySelector('form');
const answer = document.querySelector('#answer');
const again = document.querySelector('#again');
const status = document.querySelector('[role=status]');
const notes = document.querySelectorAll('li');
let current = 0;
function show() {
  const [left, right] = specimens[current];
  names.forEach((name, i) => document.querySelector('#shell' + i).classList.toggle('away', i !== current));
  document.querySelector('#specimen').textContent = names[current] + ' / ' + (current + 1) + ' of 3';
  document.querySelector('#drawing').textContent = names[current] + ' has edges at ' + left + ' and ' + right + ' mm on the field ruler.';
  answer.value = '';
}
form.addEventListener('submit', event => {
  event.preventDefault();
  const [left, right] = specimens[current];
  const width = right - left;
  if (answer.valueAsNumber !== width) {
    status.textContent = 'Check the two marks. The shell begins at ' + left + ' mm and ends at ' + right + ' mm.';
    answer.select();
    return;
  }
  const reading = names[current] + ' measures ' + width + ' mm.';
  notes[current].textContent = reading;
  current++;
  if (current === specimens.length) {
    status.textContent = reading + ' Your three field notes are complete.';
    form.hidden = true;
    again.hidden = false;
    again.focus();
  } else {
    status.textContent = reading + ' Now measure ' + names[current] + '.';
    show();
    answer.focus();
  }
});
again.addEventListener('click', () => {
  current = 0;
  form.hidden = false;
  again.hidden = true;
  status.textContent = '';
  notes.forEach((entry, i) => entry.textContent = names[i]);
  show();
  answer.focus();
});
show();
