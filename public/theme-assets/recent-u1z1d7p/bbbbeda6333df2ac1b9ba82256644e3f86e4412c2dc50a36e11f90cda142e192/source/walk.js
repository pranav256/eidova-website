const habitat = document.querySelector('#habitat');
const birds = [...document.querySelectorAll('article')];
const list = document.querySelector('#log ul');

function update() {
  const sightings = [];
  for (const bird of birds) {
    bird.hidden = habitat.value !== 'all' && bird.dataset.area !== habitat.value;
    const name = bird.querySelector('h3').textContent;
    const box = bird.querySelector('input');
    box.setAttribute('aria-label', `Seen on my walk, ${name}`);
    if (box.checked) {
      const item = document.createElement('li');
      item.textContent = name;
      sightings.push(item);
    }
  }
  list.replaceChildren(...sightings);
  document.querySelector('#count').textContent = sightings.length;
  document.querySelector('#summary').textContent = sightings.length
    ? `${sightings.length} of ${birds.length} species spotted across all habitats.`
    : 'Tick a bird in the guide to start your list.';
}

document.querySelector('#guide').addEventListener('change', update);
update();
