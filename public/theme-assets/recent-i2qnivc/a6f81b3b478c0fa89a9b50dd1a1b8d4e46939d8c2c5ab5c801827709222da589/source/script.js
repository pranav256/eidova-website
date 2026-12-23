const get = id => document.getElementById(id);
const distance = get('distance');
function expose() {
  const metres = distance.valueAsNumber;
  const lens = metres * 0.5;
  const ratio = (metres / (metres + 500)) / (100 / 600);
  get('peaks').setAttribute('transform', 'translate(510 287) scale(' + ratio + ') translate(-510 -287)');
  get('meters').textContent = metres + ' m';
  get('lens').value = lens + ' mm lens';
  const comparison = Math.round(100 * ratio);
  get('comparison').value = 'Ridge appears ' + comparison + '% of its height in the 100 metre view.';
  distance.setAttribute('aria-valuetext', metres + ' metres; ' + comparison + '% ridge scale');
  get('desc').textContent = 'Lighthouse at ' + metres + ' metres. The ridge appears ' + comparison + '% of its height in the 100 metre view.';
}
distance.addEventListener('input', expose);
get('reset').addEventListener('click', () => {
  distance.value = distance.min;
  expose();
});
expose();
