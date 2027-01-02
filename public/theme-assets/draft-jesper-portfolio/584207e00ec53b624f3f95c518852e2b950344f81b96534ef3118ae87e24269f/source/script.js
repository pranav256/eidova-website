const form = document.querySelector('form');
const get = id => document.getElementById(id);
function measure() {
  const height = form.elements.height.valueAsNumber;
  const angle = form.elements.sun.valueAsNumber;
  const reach = height / Math.tan(angle * Math.PI / 180);
  const top = 310 - height * 50;
  get('metres').textContent = `${height} m`;
  get('angle').textContent = `${angle}°`;
  get('wall').setAttribute('y', top);
  get('wall').setAttribute('height', height * 50);
  get('ray').setAttribute('d', `M64 ${top} L${64 + reach * 50} 310`);
  get('shade').setAttribute('width', Math.min(reach, 10) * 50);
  get('sun').setAttribute('cx', 64 - 80 * Math.cos(angle * Math.PI / 180));
  get('sun').setAttribute('cy', top - 80 * Math.sin(angle * Math.PI / 180));
  document.querySelector('output').textContent = `${reach.toFixed(1)} m shadow · ${Math.min(100, Math.round(reach * 10))}% of yard shaded`;
}
form.addEventListener('input', measure);
form.addEventListener('reset', () => requestAnimationFrame(measure));
measure();
