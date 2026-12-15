const parts = [
  ['bell', 'The dome at the top', 'The jelly contracts this flexible dome to push water out from underneath. Each pulse moves the animal through the water.'],
  ['arms', 'Four folds in the centre', 'These long folds move food towards the mouth. Follow them up to the centre of the bell.'],
  ['fringe', 'The short fringe around the rim', 'Many fine tentacles line the edge of the bell. Their stinging cells help the jelly catch tiny drifting prey.']
];
const keys = document.querySelectorAll('button');
function show(index) {
  const [, location, note] = parts[index];
  keys.forEach((key, i) => {
    key.setAttribute('aria-pressed', i === index);
    document.getElementById(parts[i][0]).classList.toggle('selected', i === index);
  });
  document.querySelector('#part').textContent = keys[index].textContent;
  document.querySelector('#note').textContent = note;
  document.querySelector('#caption').textContent = location;
  document.querySelector('#description').textContent = 'Moon jelly, side view. ' + location + ' is highlighted.';
}
keys.forEach((key, i) => key.addEventListener('click', () => show(i)));
show(0);
