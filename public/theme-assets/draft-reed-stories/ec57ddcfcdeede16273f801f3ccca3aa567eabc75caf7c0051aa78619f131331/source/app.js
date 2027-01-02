const appearance = matchMedia('(prefers-color-scheme: dark)');
function applyMode(){ document.body.dataset.mode = appearance.matches ? 'dark' : 'light'; }
applyMode();
appearance.addEventListener('change',applyMode);

const notes = [['A4',440],['C5',523.25],['E4',329.63],['D4',293.66]];
const lengthControl = document.querySelector('input');
let note = 0;
function tune(){
  const [name,frequency] = notes[note];
  const cm = lengthControl.valueAsNumber;
  const pitch = 343/(4*cm/100);
  document.querySelector('#tube').setAttribute('height',cm*8.4);
  document.querySelector('output').value = cm.toFixed(1)+' cm';
  document.querySelector('#target').textContent = name;
  document.querySelector('#goal').textContent = Math.round(frequency)+' Hz';
  document.querySelector('#pitch').textContent = Math.round(pitch);
  document.querySelector('[role=status]').textContent = Math.abs(frequency-pitch)<=1 ? 'In tune with '+name : pitch>frequency?'Lengthen the pipe':'Shorten the pipe';
}
lengthControl.oninput = tune;
document.querySelector('button').onclick = ()=>{
  note = (note+1)%notes.length;
  tune();
  lengthControl.focus();
};
tune();
