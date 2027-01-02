const [fold,colour] = document.querySelectorAll('select');
const height = document.querySelector('input');
const stars = document.querySelector('#stars');
stars.innerHTML = Array.from({length:164},(_,i) => '<circle cx="'+(i*977%1200)+'" cy="'+(i*i*37%325)+'" r="'+(.4+i%5*.27)+'"/>').join('');
function paint() {
  const ink = [['#a7ffff','#7cffe2'],['#8591ff','#e0a0ff'],['#fa667c','#ffcd8e']][colour.selectedIndex];
  document.querySelectorAll('#light stop').forEach((stop,i) => stop.setAttribute('stop-color',ink[i] || '#dafff9'));
  const waves = [1,2.6,.5][fold.selectedIndex];
  let lines = '';
  for(let x=0;x<1200;x+=2){
    const y = 209 + Math.sin(x/112*waves)*62 + Math.cos(x/54)*29;
    const rise = height.value * (1.7 + .41*Math.sin(x/40) + .22*Math.sin(x));
    const opacity = .45 + .36*Math.sin(x/79) + .09*Math.cos(x*2);
    lines += '<path opacity="'+opacity+'" d="M'+x+' '+y+'l'+(rise*(x-600)/1700)+' -'+rise+'"/>';
  }
  document.querySelector('#ribbon').innerHTML = lines;
  document.querySelector('figcaption').textContent = fold.value+' / '+height.value+'% / '+colour.value;
}
const form = document.querySelector('form');
form.oninput = paint;
form.onreset = () => requestAnimationFrame(paint);
form.addEventListener('submit', event => event.preventDefault());
paint();
