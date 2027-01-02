const get = id => document.getElementById(id);
const gap = get('gap');
const gas = get('gas');
const notes = [
  'Carbon dioxide moves into the leaf. The plant uses it to make sugars.',
  'Oxygen moves out into the air as the leaf makes sugars in sunlight.',
  'Water vapour moves out into drier air. The leaf loses water through the open pore.'
];
function draw() {
  const width = gap.valueAsNumber*.58;
  const edge = 250-width;
  get('guard').firstElementChild.setAttribute('d',`M250 62C51 40 51 460 250 438Q${edge} 362 ${edge} 250T250 62Z`);
  get('opening').setAttribute('rx',width);
  get('direction').setAttribute('visibility',width?'visible':'hidden');
  get('direction').setAttribute('transform',gas.selectedIndex===0?'':'rotate(180 250 250)');
  get('value').value = gap.value+'%';
  get('note').textContent = width ? notes[gas.selectedIndex] : 'The pore is closed. Gas exchange through this opening is greatly reduced.';
}
gap.oninput=gas.onchange=draw;
get('close').onclick=()=>{gap.value=0;draw();};
get('open').onclick=()=>{gap.value=100;draw();};
draw();
