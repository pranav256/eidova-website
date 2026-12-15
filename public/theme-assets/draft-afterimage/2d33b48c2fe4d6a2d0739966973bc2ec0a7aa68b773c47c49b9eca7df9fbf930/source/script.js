const cards = [...document.querySelectorAll('.proof-card')];
const progress = document.getElementById('progress');
const result = document.getElementById('result');
const explanations = {
  scumming: 'Scumming: stray ink reached the non-image area. Reject this sheet and clean the plate before another pull.',
  hickey: 'Hickey: debris blocked a small area of ink. Reject this sheet and remove the obstruction.',
  weak: 'Weak impression: the right side received too little ink. Reject this sheet and check the ink film.',
  slur: 'Slur: movement left a doubled edge. Reject this sheet and check pressure and sheet handling.',
  paper: 'Paper damage: the torn edge is a stock defect. Reject this sheet and inspect the next blank.',
  clean: 'Clean impression: the ink film and paper are even, with no visible defect. Keep this sheet for the edition.'
};

function updateProgress() {
  const count = cards.filter(card => card.querySelector('select').value && card.querySelector('input:checked')).length;
  progress.textContent = `${count} of ${cards.length} inspected`;
}

for (const card of cards) {
  card.addEventListener('change', () => {
    card.querySelector('.feedback').textContent = '';
    card.removeAttribute('data-correct');
    result.textContent = '';
    updateProgress();
  });
}

document.getElementById('check').addEventListener('click', () => {
  const incomplete = cards.find(card => !card.querySelector('select').value || !card.querySelector('input:checked'));
  if (incomplete) {
    result.textContent = 'Inspect every proof first: choose an observed condition and a keep or reject decision.';
    const target = incomplete.querySelector('select').value ? incomplete.querySelector('input') : incomplete.querySelector('select');
    target.focus();
    return;
  }
  let correct = 0;
  for (const card of cards) {
    const select = card.querySelector('select');
    const answer = select.dataset.answer;
    const decision = card.querySelector('input:checked').value;
    const passed = select.value === answer && decision === (answer === 'clean' ? 'keep' : 'reject');
    if (passed) correct++;
    card.dataset.correct = String(passed);
    card.querySelector('.feedback').textContent = `${passed ? 'Correct. ' : 'Look again. '}${explanations[answer]}`;
  }
  result.textContent = `${correct} of ${cards.length} correct. ${correct === cards.length ? 'Edition checked: keep proof 06 and separate the five rejects.' : 'Read the notes, adjust your decisions, and check again.'}`;
});

document.getElementById('reset').addEventListener('click', () => {
  for (const card of cards) {
    card.querySelector('select').value = '';
    card.querySelectorAll('input').forEach(input => { input.checked = false; });
    card.querySelector('.feedback').textContent = '';
    card.removeAttribute('data-correct');
  }
  result.textContent = 'Decisions cleared. Inspect the batch again.';
  updateProgress();
  cards[0].querySelector('select').focus();
});

updateProgress();
