const slider = document.querySelector('input');
function show() {
  const [height, color, note] = [
    [95,'#c4a2ff','Violet fringe. Excited nitrogen can add blue and violet light along the lower edge.'],
    [130,'#65ffcf','Green curtain. Atomic oxygen gives off the familiar green light often seen above the horizon.'],
    [260,'#ff7f98','Red crown. In thin air, oxygen has time to emit red light before a collision interrupts it.']
  ][slider.value];
  const sky = document.querySelector('#sky');
  document.querySelector('#veil').style.color = color;
  sky.setAttribute('transform','translate(0 '+(80-50*slider.value)+')');
  document.querySelector('output').value = height + ' km';
  slider.setAttribute('aria-valuetext',height + ' kilometres');
  document.querySelector('[role=status]').textContent = note;
}
slider.oninput = show;
show();
