const groups = [
  ['Shade', [['Chalk enamel', 0, 'chalk'], ['Oxide', 24, 'oxide'], ['Brushed alloy', 38, 'alloy']]],
  ['Stem', [['Compact 32 cm', 0, 'compact'], ['Extended 44 cm', 32, 'extended']]],
  ['Base', [['Desk 1.2 kg', 0, 'desk'], ['Counterweight 2.0 kg', 28, 'heavy']]],
  ['Light module', [['Warm 2700 K', 0, 'warm'], ['Focus 3500 K', 16, 'focus'], ['Tunable 2200–4000 K', 54, 'tunable']]]
];
const get = id => document.getElementById(id);
const art = get('lamp-art');
const options = get('options');
const bag = [];
const dialog = document.querySelector('dialog');
const views = document.querySelector('.views');

for (const [name, choices] of groups) {
  const field = document.createElement('fieldset');
  const legend = document.createElement('legend');
  legend.textContent = name;
  field.append(legend);
  choices.forEach(([title, cost, key], index) => {
    const label = document.createElement('label');
    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = name;
    radio.value = key;
    radio.checked = index === 0;
    const text = document.createElement('span');
    text.textContent = title;
    const price = document.createElement('small');
    price.textContent = cost ? `+$${cost}` : 'Included';
    label.append(radio);
    if (name === 'Shade') {
      const finish = document.createElement('i');
      finish.className = key;
      label.append(finish);
    }
    label.append(text, price);
    field.append(label);
  });
  options.append(field);
}

function build() {
  const selected = [...options.querySelectorAll('input:checked')].map((radio, i) =>
    groups[i][1].find(choice => choice[2] === radio.value));
  return {
    description: selected.map(choice => choice[0]).join(', '),
    classes: selected.map(choice => choice[2]).join(' '),
    finish: selected[0][0],
    price: selected.reduce((sum, choice) => sum + choice[1], 180)
  };
}

function render() {
  const lamp = build();
  art.setAttribute('class', lamp.classes);
  get('drawing').textContent = `${art.dataset.view === 'exploded' ? 'Separated shade, stem and base' : 'Assembled lamp'}. ${lamp.description}`;
  get('caption').textContent = lamp.finish;
  get('selection').textContent = lamp.description;
  get('price').textContent = `$${lamp.price}`;
  get('feedback').textContent = '';
}
options.addEventListener('change', render);
for (const button of views.children) {
  button.addEventListener('click', () => {
    art.dataset.view = button.dataset.view;
    for (const item of views.children) {
      item.setAttribute('aria-pressed', String(item === button));
      item.disabled = item === button;
    }
    views.querySelector('button:enabled').focus();
    render();
  });
}

function updateBag() {
  get('count').textContent = bag.length;
  get('items').replaceChildren();
  bag.forEach((lamp, index) => {
    const row = document.createElement('li');
    row.textContent = `${lamp.description} — $${lamp.price}`;
    const remove = document.createElement('button');
    remove.textContent = 'Remove';
    remove.setAttribute('aria-label', `Remove lamp ${index + 1}`);
    remove.addEventListener('click', () => {
      bag.splice(index, 1);
      updateBag();
      get('feedback').textContent = '';
      (get('items').children[index]?.querySelector('button') || dialog.querySelector('form button')).focus();
    });
    row.append(remove);
    get('items').append(row);
  });
  get('total').textContent = bag.length ? `Demo total $${bag.reduce((sum, lamp) => sum + lamp.price, 0)} USD` : 'Your bag is empty.';
}
get('add').addEventListener('click', () => {
  bag.push(build());
  updateBag();
  get('feedback').textContent = `Added to your demo bag. ${bag.length} ${bag.length === 1 ? 'lamp' : 'lamps'} in bag.`;
});
get('bag').addEventListener('click', () => dialog.showModal());
dialog.addEventListener('close', () => get('bag').focus());
views.firstElementChild.disabled = true;
render();
updateBag();
views.hidden = get('bag').hidden = get('config').hidden = false;
