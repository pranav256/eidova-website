const entries = {
  fern: ['Fern', 'Six fernlike arms around a common centre', 'Look for tiny branches growing from larger ones. The same fork repeats as you move toward the tip.'],
  plate: ['Plate', 'A hexagonal plate with concentric bands', 'Follow a line along the rim. Its flat edge meets the next at a corner. Smaller hexagons repeat that outline inside the plate.'],
  star: ['Star', 'Six tapering points with bright ridges', 'Each broad arm narrows to a sharp point. Trace the ridge down the middle and compare the steep edges with the flat rim of the plate.'],
};
const crystal = document.querySelector('#crystal');
const split = document.querySelector('#split');
function display() {
  const id = document.querySelector('input:checked').value;
  const [name, description, observation] = entries[id];
  const apart = crystal.classList.contains('apart');
  split.setAttribute('aria-pressed', String(apart));
  document.querySelectorAll('.rays use').forEach(ray => ray.setAttribute('href', `#${id}`));
  document.querySelector('#description').textContent = `${description}. ${apart ? 'Separated into six pieces.' : 'Joined at the centre.'}`;
  document.querySelector('#name').textContent = name;
  document.querySelector('#observation').textContent = observation;
  split.textContent = apart ? 'Join the arms' : 'Separate the arms';
}
document.querySelector('fieldset').addEventListener('change', display);
split.addEventListener('click', () => {
  crystal.classList.toggle('apart');
  display();
});
display();
