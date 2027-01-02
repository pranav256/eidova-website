const get = id => document.getElementById(id);
const edge = get('edge').getAttribute('d');
// Mirror the other half using a second filled path so the contours stay identical.
const centre = get('centre');
centre.setAttribute('d',edge+'H382V12Z');
const right = centre.cloneNode(false);
right.removeAttribute('id');
right.setAttribute('transform','translate(760 0) scale(-1 1)');
centre.after(right);
let subject = '', inverse = false, tracing = false;
function update() {
  for (const id of ['faces','vase']) get(id).setAttribute('aria-pressed',String(id===subject));
  get('eyes').setAttribute('visibility',subject==='faces'?'visible':'hidden');
  get('rim').setAttribute('visibility',subject==='vase'?'visible':'hidden');
  get('flip').setAttribute('aria-pressed',String(inverse));
  get('trace').setAttribute('aria-pressed',String(tracing));
  get('outline').setAttribute('visibility',tracing?'visible':'hidden');
  document.querySelector('svg').classList.toggle('inverse',inverse);
  get('hint').textContent = subject==='faces' ? 'Follow the eyes towards two noses. The space between them is the neck of the vase.' : subject==='vase' ? 'Look for the rim and the foot. Both sides of the vase are also faces.' : 'Choose what you noticed. Then look for the other shape.';
}
for (const id of ['faces','vase']) get(id).onclick = () => { subject=subject===id?'':id; update(); };
get('trace').onclick = () => { tracing=!tracing; update(); };
get('flip').onclick = () => { inverse=!inverse; update(); };
get('reset').onclick = () => { inverse=tracing=false; subject=''; update(); };
