const get = id => document.getElementById(id);
let lifted = false;
function render() {
  const angle = +get('angle').value, pitch = +get('space').value;
  get('degrees').value = angle+'°';
  get('pitch').value = pitch+' units';
  for (const id of ['lower','upper']) {
    const pattern = get(id);
    pattern.setAttribute('width',pitch);
    pattern.firstElementChild.setAttribute('width',pitch/2);
  }
  get('upper').setAttribute('patternTransform','rotate('+angle+' 360 220)');
  get('layer').toggleAttribute('hidden',lifted);
  get('angle').disabled = lifted;
  get('lift').textContent = lifted ? 'Replace screen' : 'Lift screen';
  get('label').textContent = lifted ? 'Single screen with spacing '+pitch : 'Two screens at '+angle+' degrees with spacing '+pitch;
  get('distance').textContent = lifted ? 'One screen' : angle === 0 ? 'No bands' : (pitch/(2*Math.sin(angle*Math.PI/360))).toFixed(1)+' units';
}
get('angle').oninput = get('space').oninput = render;
get('lift').onclick = () => { lifted = !lifted; render(); };
get('reset').onclick = () => { lifted = false; get('angle').value = 8; get('space').value = 12; render(); };
render();
