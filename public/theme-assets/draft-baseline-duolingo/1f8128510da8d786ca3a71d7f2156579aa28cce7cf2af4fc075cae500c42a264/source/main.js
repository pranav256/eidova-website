const bar = document.querySelector('progress');
const note = document.querySelector('[role=status]');
const choices = document.querySelectorAll('section button');
const again = document.querySelector('#again');
const clues = ['Look for a cluster in jelly.', 'Find the swimmer with no legs.', 'Find legs and a tail together.', 'Which one has lost its tail?'];
for (const key of choices) key.onclick = () => {
  if (Number(key.dataset.step) !== bar.value) {
    note.textContent = 'Try again. ' + clues[bar.value];
    return;
  }
  key.disabled = true;
  bar.value++;
  key.append(' · ' + bar.value);
  note.textContent = clues[bar.value] || 'All four in order! Adult frogs can lay the next batch of eggs.';
  (document.querySelector(`button[data-step="${bar.value}"]`) ?? again).focus();
};
again.onclick = () => {
  bar.value = 0;
  note.textContent = 'What comes first?';
  for (const key of choices) {
    if (key.disabled) key.lastChild.remove();
    key.disabled = false;
  }
  document.querySelector('button[data-step="0"]').focus();
};
