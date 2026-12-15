const drinks = [
  ['Orange','Spiced','Copper Sun','Blood orange and toasted cinnamon. A rich, warming finish with a little bitter peel.'],
  ['Orange','Herbal','Garden Bell','Mandarin and torn basil. A round, sweet start with a fresh green scent.'],
  ['Lemon','Spiced','Pepper Twist','Lemon zest and cracked pink pepper. Bright at first, then gently prickly.'],
  ['Lemon','Herbal','Porch Light','Lemon and thyme. A dry, fragrant soda with a short, sharp finish.'],
  ['Lime','Spiced','Ginger Snap','Lime and fresh ginger. A tart first sip with heat that lingers.'],
  ['Lime','Herbal','Mint Parade','Lime, mint and cucumber. Cool and grassy, with a crisp edge.']
];
const fruit = document.querySelector('#fruit');
const finish = document.querySelector('#finish');
const menu = document.querySelector('ol');
const nameplate = document.querySelector('#name');

function update() {
  const pair = drinks.filter(item=>item[0] === fruit.value);
  const choice = pair.find(item=>item[1] === finish.value);
  const other = pair.find(item=>item !== choice);
  const index = drinks.indexOf(choice);
  document.querySelector('#number').textContent = `Fountain no. 0${index+1}`;
  nameplate.textContent = choice[2];
  document.querySelector('#note').textContent = choice[3];
  document.querySelector('#alternate').textContent = `For a ${other[1].toLowerCase()} finish, try ${other[2]}. ${other[3]}`;
  document.querySelector('#glass').dataset.fruit = fruit.value;
  document.querySelector('#herbs').toggleAttribute('hidden',finish.value !== 'Herbal');
  document.querySelector('#spice').toggleAttribute('hidden',finish.value !== 'Spiced');
  Array.from(menu.children).forEach((item,i) => item.querySelector('button').setAttribute('aria-pressed',String(i===index)));
}
for (const [base,style,name] of drinks) {
  const row = document.createElement('li');
  const button = document.createElement('button');
  const description = document.createElement('span');
  button.textContent = name;
  description.textContent = `${base} · ${style}`;
  button.addEventListener('click', () => {
    fruit.value = base;
    finish.value = style;
    update();
    document.querySelector('#swap').focus();
    document.querySelector('.counter').scrollIntoView({block:'start'});
  });
  row.append(button,description);
  menu.append(row);
}
for (const option of [fruit,finish]) option.addEventListener('change',update);
document.querySelector('#swap').addEventListener('click', () => {
  finish.value = finish.value === 'Spiced' ? 'Herbal' : 'Spiced';
  update();
});
update();
