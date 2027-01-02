const root = document.documentElement;
const scheme = matchMedia('(prefers-color-scheme: dark)');
function setMode() { root.dataset.mode = scheme.matches ? 'dark' : 'light'; }
setMode();
scheme.addEventListener('change', setMode);
const cases = [
  { name: 'Tea caddy', id: 'U / 018', caption: 'Tea caddy · base, 84 × 112 mm', maker: 'harbour', clue: 'anchor', peak: 58, text: 'A square outline encloses an anchor. The initials HB sit below.', border: 'M290 190H370V270H290Z', symbol: 'M315 236V211L306 219M315 226H345M345 211V236M337 240L345 248L353 240', initials: 'HB', shape: 'M152 78Q140 50 180 50H480Q520 50 508 78L538 361Q542 395 506 395H154Q118 395 122 361Z', rim: 'M174 78H486L513 365H147Z' },
  { name: 'Bonbon box', id: 'U / 026', caption: 'Bonbon box · base, diameter 104 mm', maker: 'aster', clue: 'star', peak: 124, text: 'An oval outline encloses a six-point star. The initials AM sit below.', border: 'M265 230A65 41 0 1 0 395 230A65 41 0 1 0 265 230', symbol: 'M330 201L350 235H310ZM330 247L310 213H350Z', initials: 'AM', shape: 'M506 230A176 176 0 1 0 154 230A176 176 0 1 0 506 230', rim: 'M489 230A159 159 0 1 0 171 230A159 159 0 1 0 489 230' },
  { name: 'Letter tray', id: 'U / 031', caption: 'Letter tray · base, 208 × 142 mm', maker: 'north', clue: 'chevrons', peak: 88, text: 'A lozenge outline encloses two chevrons. The initials NL sit below.', border: 'M330 184L400 230L330 276L260 230Z', symbol: 'M303 221L330 202L357 221M303 236L330 217L357 236', initials: 'NL', shape: 'M130 73H530L570 113V347L530 387H130L90 347V113Z', rim: 'M139 92H521L548 122V338L521 368H139L112 338V122Z' },
];
const names = { harbour: 'Harbour & Bell', aster: 'Aster Metalworks', north: 'North Line Works' };
const form = document.querySelector('#attribution-form');
const angle = document.querySelector('#angle');
const observation = document.querySelector('#observation');
const transcript = document.querySelector('#transcription');
const feedback = document.querySelector('#feedback');
const saved = new Map();
let selected = 0;
let showText = false;
function renderLight() {
  const study = cases[selected];
  const strength = Math.max(.13, 1 - Math.abs(Number(angle.value) - study.peak) / 57);
  document.querySelector('#stamp').setAttribute('opacity', strength.toFixed(2));
  document.querySelector('#metal').setAttribute('gradientTransform', 'rotate(' + angle.value + ' .5 .5)');
  document.querySelector('#shine').setAttribute('opacity', (.15 + strength * .2).toFixed(2));
  document.querySelector('#angle-value').value = angle.value + '°';
  observation.textContent = showText || strength >= .74 ? study.text : 'The impression is faint. Change the light direction to read its outline.';
  transcript.textContent = showText ? 'Hide text transcription' : 'Show text transcription';
  transcript.setAttribute('aria-pressed', String(showText));
}
function storeDraft() {
  saved.set(selected, { ...saved.get(selected), maker: form.elements.maker.value, clue: form.elements.clue.value, angle: angle.value, showText, feedback: feedback.textContent });
}
function loadCase(index) {
  selected = index;
  const study = cases[index];
  const state = saved.get(index);
  form.reset();
  if (state?.maker) form.elements.maker.value = state.maker;
  form.elements.clue.value = state?.clue || '';
  angle.value = state?.angle ?? '20';
  showText = state?.showText || false;
  feedback.textContent = state?.feedback || 'Compare the mark with the reference cards, then select a workshop and a clue.';
  document.querySelectorAll('[data-case]').forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.case) === index)));
  document.querySelector('#object-title').textContent = 'Underside of a ' + study.name.toLowerCase();
  document.querySelector('#object-caption').textContent = study.caption;
  document.querySelector('#object-id').textContent = study.id;
  document.querySelector('#silhouette').setAttribute('d', study.shape);
  document.querySelector('#inner-rim').setAttribute('d', study.rim);
  document.querySelector('#stamp-border').setAttribute('d', study.border);
  document.querySelector('#stamp-symbol').setAttribute('d', study.symbol);
  document.querySelector('#stamp-letters').textContent = study.initials;
  renderLight();
}
function renderNotebook() {
  const matches = cases.filter((_, i) => saved.get(i)?.matched);
  document.querySelector('#progress').textContent = matches.length + ' of 3 attributed';
  const notebook = document.querySelector('#notebook');
  notebook.replaceChildren();
  matches.forEach(study => {
    const item = document.createElement('li');
    item.textContent = study.id + ' · ' + study.name + ' → ' + names[study.maker];
    notebook.append(item);
  });
}
document.querySelectorAll('[data-case]').forEach(button => button.addEventListener('click', () => { storeDraft(); loadCase(Number(button.dataset.case)); }));
angle.addEventListener('input', renderLight);
transcript.addEventListener('click', () => { showText = !showText; renderLight(); });
form.addEventListener('submit', event => {
  event.preventDefault();
  const study = cases[selected];
  const makerCorrect = form.elements.maker.value === study.maker;
  const clueCorrect = form.elements.clue.value === study.clue;
  if (!makerCorrect || !clueCorrect) {
    feedback.textContent = makerCorrect ? 'The workshop fits, but the chosen clue does not. Check the enclosing shape and emblem together.' : 'That workshop does not match this impression. Compare the outline and emblem in the reference drawer; you can revise your reading.';
    return;
  }
  saved.set(selected, { ...saved.get(selected), matched: true });
  feedback.textContent = 'Attribution recorded: ' + names[study.maker] + '. ' + study.text + ' Choose another object to continue the study.';
  renderNotebook();
});
document.querySelector('#restart').addEventListener('click', () => {
  saved.clear();
  loadCase(0);
  renderNotebook();
  feedback.textContent = 'Study notebook cleared. Begin again with any object.';
});
loadCase(0);
