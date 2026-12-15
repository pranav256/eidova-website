const get = id => document.getElementById(id);
const drawings = [...document.querySelectorAll('figure')];
const notes = [
  'The fan opens out from a flat hinge with a small ear on each side.',
  'The hinge sits close to the narrow end of this long shell.',
  'The short spire rises from a rounded body with an oval opening.',
  'Several steps lead up to a tall tip. A channel extends below the opening.'
];
const questions = [['Hinge or spiral?', 'Hinge', 'Spiral'], ['What shape is the half shell?', 'Wide fan', 'Long oval'], ['How tall is the spire?', 'Short', 'Tall']];
function show(group, match) {
  const done = match !== undefined;
  const initial = group === undefined;
  const options = initial ? questions[0] : questions[group + 1];
  get('question').textContent = done ? drawings[match].querySelector('figcaption').textContent : options[0];
  get('detail').textContent = done ? notes[match] : '';
  drawings.forEach((figure, index) => {
    const inGroup = initial || Math.floor(index / 2) === group;
    figure.classList.toggle('faded', done ? index !== match : !inGroup);
    figure.classList.toggle('chosen', index === match);
  });
  ['one', 'two'].forEach((id, choice) => {
    const button = get(id);
    button.hidden = done;
    if (done) return;
    button.textContent = options[choice + 1];
    button.onclick = () => {
      if (initial) show(choice);
      else show(group, group * 2 + choice);
      get(initial ? 'one' : 'reset').focus();
    };
  });
  get('reset').hidden = initial;
}
get('reset').onclick = () => { show(); get('one').focus(); };
show();
