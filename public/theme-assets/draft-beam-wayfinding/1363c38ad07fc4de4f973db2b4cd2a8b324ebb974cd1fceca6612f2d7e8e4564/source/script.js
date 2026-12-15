const preference = matchMedia('(prefers-color-scheme: dark)');
function applyMode() {
  const mode = new URLSearchParams(location.search).get('mode');
  document.documentElement.dataset.mode = ['dark', 'light'].includes(mode) ? mode : preference.matches ? 'dark' : 'light';
}
preference.addEventListener('change', applyMode);
applyMode();

const shape = document.querySelector('#shape');
const across = document.querySelector('#across');
const down = document.querySelector('#down');
const frame = document.querySelector('#frame');
function compose() {
  const [width,height] = shape.value.split(' ').map(Number);
  const x = Math.round((960-width)*across.value/100);
  const y = Math.round((600-height)*down.value/100);
  for (const [key,value] of Object.entries({x,y,width,height})) frame.setAttribute(key,value);
  document.querySelector('#shade').setAttribute('d','M0 0H960V600H0ZM'+x+' '+y+'h'+width+'v'+height+'h-'+width+'Z');
  document.querySelector('output').textContent = width+' × '+height+' · Origin '+x+', '+y;
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'" viewBox="'+[x,y,width,height].join(' ')+'">'+document.querySelector('#scene').outerHTML+'</svg>';
  document.querySelector('#save').href = 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
}
document.querySelector('aside').oninput = compose;
document.querySelector('button').onclick = () => {
  shape.selectedIndex = 0;
  across.value = down.value = 50;
  compose();
};
compose();
