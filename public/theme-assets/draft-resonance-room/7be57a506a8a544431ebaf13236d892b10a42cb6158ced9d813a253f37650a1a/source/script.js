const appearance = matchMedia('(prefers-color-scheme: dark)');
function applyAppearance() { document.body.dataset.mode = appearance.matches ? 'dark' : 'light'; }
applyAppearance();
appearance.addEventListener('change',applyAppearance);

const harvest = [
  ['January','Swede and leeks','Mash roasted swede with softened leeks and a knob of butter.'],
  ['February','Celeriac and cabbage','Slice both into ribbons for a winter slaw with sharp mustard.'],
  ['March','Purple broccoli and kale','Toss the greens with lemon and toasted breadcrumbs.'],
  ['April','Radishes and spring onions','Layer thin rounds on a thick slice of buttered bread.'],
  ['May','Asparagus and spinach','Fold the tender tips and wilted leaves into a pan of soft eggs.'],
  ['June','Peas and broad beans','Crush the cooked beans with young peas and a handful of mint.'],
  ['July','Courgettes and fennel','Grill lengthwise slices and finish with chopped fennel fronds.'],
  ['August','Tomatoes and sweetcorn','Cut warm kernels over chopped tomatoes and spoon the juices onto toast.'],
  ['September','Peppers and aubergines','Roast until soft and dress with a splash of red wine vinegar.'],
  ['October','Squash and carrots','Blend roasted roots and squash with hot stock and grated ginger.'],
  ['November','Beetroot and red cabbage','Braise the sliced vegetables with a tart apple.'],
  ['December','Parsnips and sprouts','Roast parsnip batons with halved sprouts and scatter with thyme.']
];
const slider = document.querySelector('input');
function turn(index){
  const month = (index+12)%12;
  slider.value = month;
  const [name,produce,note] = harvest[month];
  slider.setAttribute('aria-valuetext',name);
  document.querySelector('#needle').setAttribute('transform','rotate('+month*30+')');
  document.querySelector('h2').textContent = name;
  document.querySelector('#crop').textContent = produce;
  document.querySelector('#note').textContent = note;
}
slider.oninput = () => turn(slider.valueAsNumber);
document.querySelectorAll('button').forEach((button,i)=>button.onclick=()=>turn(slider.valueAsNumber+(i?1:-1)));
turn(slider.valueAsNumber);
