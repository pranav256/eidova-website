const get = id => document.getElementById(id);
const controls = ['air','humidity','glass'].map(get);
const presets = [[22,60,6],[20,25,15],[28,90,21]];
const keys = [...document.querySelectorAll('#presets button')];
const drops = get('drops');
for (let i = 0; i < 72; i++) {
  const dot = document.createElementNS('http://www.w3.org/2000/svg','circle');
  const cell = i*31%72;
  dot.setAttribute('cx',159+20*(cell%9)+(i*7%9));
  dot.setAttribute('cy',155+22*Math.floor(cell/9)+(i*13%11));
  dot.setAttribute('r',2+(i*7%11)/2);
  drops.append(dot);
}
function measure() {
  const values = controls.map(input => +input.value);
  const [air,humidity,glass] = values;
  const gamma = Math.log(humidity/100) + 17.62*air/(243.12+air);
  const dew = humidity === 100 ? air : 243.12*gamma/(17.62-gamma);
  const gap = dew-glass;
  const count = Math.min(72,Math.max(0,Math.ceil(gap*5)));
  Array.from(drops.children).forEach((dot,i) => dot.toggleAttribute('hidden',i>=count));
  controls.forEach(input => get(input.id+'Value').value = input.value+(input.id === 'humidity' ? '%' : ' °C'));
  get('point').style.left = (dew+15)*2+'%';
  get('surface').style.left = (glass+15)*2+'%';
  const state = gap > 0 ? 'Drops form' : gap === 0 ? 'At the dew point' : 'The glass stays dry';
  get('glassTitle').textContent = state+' at '+glass+' degrees Celsius';
  get('state').textContent = state;
  get('reading').textContent = 'Dew point '+dew.toFixed(1)+' °C, glass '+glass+' °C';
  keys.forEach((button,i) => button.setAttribute('aria-pressed',values.every((v,k) => presets[i][k] === v)));
}
controls.forEach(input => input.oninput = measure);
keys.forEach((button,i) => button.onclick = () => {
  controls.forEach((input,k) => input.value = presets[i][k]);
  measure();
});
measure();
