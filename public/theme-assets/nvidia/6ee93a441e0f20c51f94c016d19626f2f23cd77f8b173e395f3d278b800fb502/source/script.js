const get = id => document.getElementById(id);
function reading() {
  const mass = get('mass').valueAsNumber;
  const area = get('area').valueAsNumber;
  const speed = Math.sqrt(2*mass/1000*9.81/(1.225*1.5*area/10000));
  return {mass,area,speed};
}
let saved = reading();
function describe({area,mass,speed}) { return `${area} cm², ${mass} g, ${speed.toFixed(2)} m/s`; }
function draw() {
  const current = reading();
  const {area,mass,speed} = current;
  const scale = Math.sqrt(area/900);
  get('canopy').setAttribute('transform',`translate(270 185) scale(${scale})`);
  get('lines').setAttribute('d',[-180,-90,0,90,180].map(x=>`M${270+x*scale} 185L270 312`).join(''));
  get('cube').setAttribute('transform',`translate(270 312) scale(${Math.cbrt(mass/80)})`);
  get('size').value = area+' cm²';
  get('load').value = mass+' g';
  get('speed').textContent = speed.toFixed(2)+' m/s';
  get('now').textContent = 'Current / '+describe(current);
  get('old').textContent = 'Kept / '+describe(saved);
  get('current').value = speed;
  get('saved').value = saved.speed;
  const percent = Math.round((speed/saved.speed-1)*100);
  get('difference').textContent = percent ? `${Math.abs(percent)}% ${percent>0?'faster':'slower'} than the kept speed.` : 'Same speed to the nearest percent. Change one slider to compare.';
}
get('area').oninput = get('mass').oninput = draw;
get('pin').onclick = () => { saved=reading(); draw(); };
get('reset').onclick = () => {
  for (const input of document.querySelectorAll('input')) input.value = input.defaultValue;
  saved = reading();
  draw();
};
draw();
