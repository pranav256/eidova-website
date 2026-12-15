const depth = document.querySelector('#depth');
const windowPanel = document.querySelector('#window');
const preset = document.querySelector('#preset');
const observations = [
  ['Sunlight zone', 'Flying fish', 'The long fins fold back against the body underwater. At the surface they spread out like wings for a glide.'],
  ['Twilight zone', 'Comb jelly', 'Moving hairs on its ribs split light into colours.'],
  ['Midnight zone', 'Dumbo octopus', 'Those two flaps above the eyes are fins. Their slow strokes carry the octopus above the dark seafloor.']
];
function dive() {
  const value = depth.valueAsNumber;
  const band = value < 200 ? 0 : value < 1000 ? 1 : 2;
  const [zone, animal, note] = observations[band];
  document.querySelector('#metres').textContent = value.toLocaleString('en');
  depth.setAttribute('aria-valuetext', `${value} metres, ${zone}`);
  windowPanel.style.setProperty('--light', 1 - Math.sqrt(value / 3000));
  if (windowPanel.dataset.zone !== String(band)) {
    windowPanel.dataset.zone = band;
    document.querySelector('#zone').textContent = zone;
    document.querySelector('#animal').textContent = animal;
    document.querySelector('#note').textContent = note;
  }
  preset.selectedIndex = band;
}
preset.addEventListener('change', () => {
  depth.value = preset.value;
  dive();
});
depth.addEventListener('input', dive);
dive();
const preference = matchMedia('(prefers-color-scheme: dark)');
function appearance() {
  document.documentElement.dataset.mode = new URLSearchParams(location.search).get('mode') || (preference.matches ? 'dark' : 'light');
}
preference.addEventListener('change', appearance);
appearance();
