const scheme = matchMedia('(prefers-color-scheme: dark)');
function appearance() { const mode = new URLSearchParams(location.search).get('mode'); document.body.dataset.mode = ['light','dark'].includes(mode) ? mode : scheme.matches ? 'dark' : 'light'; }
scheme.addEventListener('change', appearance);
appearance();

const copy = [
  { text: 'Rain rattled the lighthouse windows.', spoken: false, paragraph: 0 },
  { text: 'Is the lamp ready?', spoken: true, paragraph: 1 },
  { text: 'asked Mira.', spoken: false, paragraph: 1 },
  { text: 'Almost,', spoken: true, paragraph: 2 },
  { text: 'said Len. The mirror needed a polish.', spoken: false, paragraph: 2 },
  { text: 'They wiped the glass together.', spoken: false, paragraph: 3 },
  { text: 'The boats can see us now,', spoken: true, paragraph: 4 },
  { text: 'Mira said.', spoken: false, paragraph: 4 },
  { text: 'A warm circle moved across the harbor.', spoken: false, paragraph: 5 }
];
const passage = document.querySelector('#passage');
const proof = document.querySelector('#proof');
const feedback = document.querySelector('#feedback');
const placed = document.querySelector('#placed');
const note = document.querySelector('#progress-note');
const marks = copy.map(() => [false, false]);
passage.replaceChildren();
copy.forEach((line, index) => {
  const row = document.createElement('div');
  row.className = 'copy-line';
  row.dataset.line = index + 1;
  const number = document.createElement('span');
  number.className = 'line-number';
  number.textContent = String(index + 1).padStart(2, '0');
  number.setAttribute('aria-hidden', 'true');
  const text = document.createElement('span');
  text.className = 'line-text';
  text.textContent = line.text;
  const message = document.createElement('p');
  message.className = 'line-feedback';
  message.id = `line-feedback-${index}`;
  const buttons = ['opening', 'closing'].map((edge, side) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'quote-mark';
    button.textContent = side === 0 ? '“' : '”';
    button.setAttribute('aria-label', `Line ${index + 1}: ${edge} quotation mark — ${line.text}`);
    button.setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-describedby', message.id);
    button.dataset.side = side;
    button.addEventListener('click', () => {
      marks[index][side] = !marks[index][side];
      button.setAttribute('aria-pressed', String(marks[index][side]));
      clearReview();
      renderProof();
      feedback.textContent = 'Working copy updated. Check the passage when you are ready.';
    });
    return button;
  });
  row.append(number, buttons[0], text, buttons[1], message);
  passage.append(row);
});

function clearReview() {
  document.querySelectorAll('.copy-line').forEach(row => {
    delete row.dataset.review;
    row.querySelector('.line-feedback').textContent = '';
  });
  note.textContent = 'Your working copy';
}

function renderProof() {
  proof.replaceChildren();
  let paragraph;
  copy.forEach((line, index) => {
    if (index === 0 || line.paragraph !== copy[index - 1].paragraph) {
      paragraph = document.createElement('p');
      proof.append(paragraph);
    } else {
      paragraph.append(' ');
    }
    paragraph.append(`${marks[index][0] ? '“' : ''}${line.text}${marks[index][1] ? '”' : ''}`);
  });
  const count = marks.flat().filter(Boolean).length;
  placed.textContent = `${count} ${count === 1 ? 'mark' : 'marks'} placed`;
}

document.querySelector('#check').addEventListener('click', () => {
  let errors = 0;
  copy.forEach((line, index) => {
    const row = passage.children[index];
    const correct = marks[index].every(mark => mark === line.spoken);
    row.dataset.review = correct ? 'correct' : 'needs-work';
    row.querySelector('.line-feedback').textContent = correct
      ? (line.spoken ? '✓ Spoken words enclosed.' : '✓ Storyteller’s words left outside.')
      : (line.spoken ? 'This is spoken aloud: use a mark at both ends.' : 'This is narration or a speaker tag: remove both marks.');
    if (!correct) errors++;
  });
  note.textContent = errors === 0 ? 'Ready to read aloud' : 'Revision in progress';
  feedback.textContent = errors === 0
    ? 'Proof complete. Three spoken stretches found; all nine lines are correctly marked. Read the passage below.'
    : `${errors} ${errors === 1 ? 'line needs' : 'lines need'} another look. Read the notes beneath those lines; your marks have been kept.`;
});

document.querySelector('#hint').addEventListener('click', () => {
  const index = copy.findIndex((line, i) => marks[i].some(mark => mark !== line.spoken));
  feedback.textContent = index < 0
    ? 'You have the right boundaries. Check the passage to finish.'
    : `Clue for line ${index + 1}: ${copy[index].spoken ? 'Imagine hearing these exact words from a person. They need a pair of marks.' : 'The storyteller is describing the scene or naming the speaker, not speaking in the scene.'}`;
  if (index >= 0) passage.children[index].querySelector('button').focus();
});

document.querySelector('#reset').addEventListener('click', () => {
  marks.forEach(pair => pair.fill(false));
  passage.querySelectorAll('button').forEach(button => button.setAttribute('aria-pressed', 'false'));
  clearReview();
  renderProof();
  feedback.textContent = 'Marks cleared. The original words are unchanged; start again whenever you like.';
});
renderProof();
