const stops = [...document.querySelectorAll('input')];
const clear = document.querySelector('button');
const markers = document.querySelectorAll('#hides circle');
const mapLink = document.querySelector('.return-map');
const legs = ['L120 300', 'L175 320L285 225', 'L406 192L460 100'];
function drawWalk() {
  const selected = stops.filter(stop => stop.checked);
  const last = selected.at(-1);
  const walking = last ? Number(last.value) * 2 : 0;
  const viewing = 10 * selected.length;
  stops.forEach((stop, index) => markers[index].classList.toggle('selected', stop.checked));
  mapLink.hidden = !last;
  document.querySelector('#route').setAttribute('d', 'M35 373' + legs.slice(0, stops.indexOf(last) + 1).join(''));
  document.querySelector('output').textContent = last
    ? `${walking + viewing} minutes total. ${walking} walking, ${viewing} watching.`
    : 'Tick a hide to trace your walk.';
  clear.disabled = !last;
}
for (const stop of stops) {
  stop.disabled = false;
  stop.addEventListener('change', drawWalk);
}
clear.addEventListener('click', () => {
  for (const stop of stops) stop.checked = false;
  stops[0].focus();
  drawWalk();
});
clear.hidden = false;
drawWalk();
