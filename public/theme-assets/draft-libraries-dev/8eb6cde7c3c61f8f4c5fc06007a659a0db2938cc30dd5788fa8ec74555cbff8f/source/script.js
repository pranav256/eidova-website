const get = id => document.getElementById(id);
const choice = document.querySelector('select');
const samples = [73,125,8];
function draw(selected) {
  const value = samples[choice.selectedIndex];
  const base = Math.floor(value/10), digit = value%10;
  get('object').textContent = choice.value;
  document.querySelectorAll('.sample').forEach((item,i) => item.toggleAttribute('hidden',i !== choice.selectedIndex));
  get('whole').textContent = 'Whole part '+base+' mm';
  const marks = [];
  for (let i=0;i<=10;i++) {
    const x = 40 + i*58, u = 40 + digit*5.8 + i*52.2;
    const colour = i === selected ? 'var(--match)' : 'var(--dark)';
    marks.push('<g fill="var(--dark)"><text x="'+x+'" y="42">'+(base+i)+'</text><path d="M'+x+' 58V112" stroke="var(--dark)" stroke-width="3"/></g>');
    if (i < 10) marks.push('<g fill="'+colour+'"><text x="'+u+'" y="201">'+i+'</text><path d="M'+u+' 112V168" stroke="'+colour+'" stroke-width="'+(selected===i?7:3)+'"/></g>');
  }
  get('marks').innerHTML = marks.join('');
  get('scale').textContent = 'The sliding zero follows '+base+' millimetres. Choose a lower mark to check its alignment.';
  Array.from(get('keys').children).forEach((button,i) => button.setAttribute('aria-pressed',selected === i));
  get('result').textContent = selected === undefined ? 'Which mark lines up?' : selected === digit ? 'Correct. The thickness is '+(value/10).toFixed(1)+' mm.' : selected < digit ? 'Try a mark farther right.' : 'Try a mark farther left.';
}
for (let i=0;i<10;i++) {
  const key = document.createElement('button');
  key.textContent = i;
  key.onclick = () => draw(i);
  get('keys').append(key);
}
choice.onchange = get('reset').onclick = () => draw();
draw();
