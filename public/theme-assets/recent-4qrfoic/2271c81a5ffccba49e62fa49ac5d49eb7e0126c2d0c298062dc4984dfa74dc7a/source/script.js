const flight = document.querySelector('#flight');
const time = document.querySelector('#time');
const picture = document.querySelector('svg');
const download = document.querySelector('#download');
const light = [
  ['Noon','#598bc5','#ecdeca','#f7b790',119,1],
  ['Sunset','#675999','#ff9c78','#f5cb85',197,.78],
  ['Night','#14172e','#424275','#ad7da6',91,.43]
];
function compose() {
  const index = flight.selectedIndex;
  const [name,high,mid,low,level,opacity] = light[time.value];
  document.querySelectorAll('#land > g').forEach((group,i)=>group.setAttribute('display',index===i?'inline':'none'));
  document.querySelectorAll('#sky stop').forEach((stop,i)=>stop.setAttribute('stop-color',[high,mid,low][i]));
  document.querySelector('#sun').setAttribute('cy',level);
  document.querySelector('#sun').setAttribute('r',level===91?25:43);
  document.querySelector('#stars').setAttribute('opacity',level===91?1:0);
  document.querySelector('#land').setAttribute('opacity',opacity);
  document.querySelector('#mist').setAttribute('opacity',opacity*.76);
  document.querySelector('output').value = name;
  time.setAttribute('aria-valuetext',name);
  const caption = `0${index+1} / ${flight.value} · ${name}`;
  document.querySelector('figcaption').textContent = caption;
  document.querySelector('#scene-name').textContent = caption;
  download.download = `flight-${index+1}-${name.toLowerCase()}.svg`;
  download.href = 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(picture));
}
flight.addEventListener('change',compose);
time.addEventListener('input',compose);
compose();
document.querySelector('.panel').hidden = false;
