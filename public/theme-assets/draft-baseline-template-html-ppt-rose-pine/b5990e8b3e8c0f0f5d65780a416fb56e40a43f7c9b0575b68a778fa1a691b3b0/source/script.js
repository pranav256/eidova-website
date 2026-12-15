const get = id => document.getElementById(id);
const dates = [...document.querySelectorAll('.dates button')];
const labels = ['January. The star is left of centre.','July. The ring is right of centre.','The star marks January. The ring marks July.'];
let mode = 2;
function draw() {
  const distance = Number(get('distance').value);
  const p = 1/distance;
  const x = 168*p;
  get('value').value = distance+(distance===1 ? ' parsec' : ' parsecs');
  get('distance').setAttribute('aria-valuetext',get('value').value);
  get('january').setAttribute('transform','translate('+(315-x)+' 161)');
  get('july').setAttribute('transform','translate('+(315+x)+' 161)');
  get('span').setAttribute('d','M'+(315-x)+' 200v8H'+(315+x)+'v-8');
  get('january').toggleAttribute('hidden',mode===1);
  get('july').toggleAttribute('hidden',mode===0);
  get('both').toggleAttribute('hidden',mode!==2);
  const angle = n => Number(n.toFixed(3))+(n===1 ? ' arcsecond' : ' arcseconds');
  get('angle').textContent = angle(p);
  get('shift').textContent = angle(2*p);
  get('caption').textContent = labels[mode];
  get('reading').textContent = labels[mode]+' Full shift of '+angle(2*p)+'.';
  dates.forEach((button,i) => button.setAttribute('aria-pressed',i===mode));
}
dates.forEach((button,i) => button.onclick = () => {
  mode = i;
  draw();
});
get('distance').oninput = draw;
get('reset').onclick = () => {
  get('distance').value = 2;
  mode = 2;
  draw();
};
draw();
