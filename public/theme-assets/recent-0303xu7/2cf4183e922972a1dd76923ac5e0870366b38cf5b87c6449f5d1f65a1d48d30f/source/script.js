const studies = [
  ['Two crossed loops', 'M90 272C78 49 387 78 562 203S528 560 322 415S95 446 90 272Z'],
  ['A suspended sheet', 'M72 214Q217 430 338 162T622 362Q498 180 360 420T72 214Z'],
  ['A pleated fan', 'M131 305Q468 -57 570 213Q755 341 343 422Q127 510 131 305Z']
];
const fabrics = document.querySelectorAll('.swatches button');
const twist = document.querySelector('#twist');
const power = document.querySelector('#power');
const threads = document.querySelector('#threads');
for (let i = 0; i < 54; i++) {
  const thread = document.createElementNS('http://www.w3.org/2000/svg','use');
  thread.setAttribute('href','#warp');
  threads.append(thread);
}

function mix() {
  twist.previousElementSibling.value = `${twist.value}°`;
  power.previousElementSibling.value = `${power.value}%`;
  document.querySelector('#light').style.opacity = power.valueAsNumber / 100;
  [...threads.children].forEach((thread,i) => {
    const fraction = i / (threads.childElementCount - 1);
    thread.setAttribute('transform',`translate(360 285) rotate(${twist.valueAsNumber * (fraction - .5)}) scale(${1 - .39 * fraction} ${1 - .56 * fraction}) translate(-360 -285)`);
  });
}

function select(index) {
  const [description,shape] = studies[index];
  fabrics.forEach((button,i) => button.setAttribute('aria-pressed',String(index === i)));
  document.querySelector('#warp').setAttribute('d',shape);
  document.querySelector('#number').textContent = `0${index + 1} / 03`;
  document.querySelector('#scene').textContent = `${fabrics[index].textContent} · ${description}`;
  document.querySelector('#projection').textContent = `${description} in blue light`;
}

fabrics.forEach((button,i) => button.addEventListener('click',() => select(i)));
twist.addEventListener('input',mix);
power.addEventListener('input',mix);
document.querySelector('#reset').addEventListener('click',() => {
  twist.value = twist.defaultValue;
  power.value = power.defaultValue;
  select(0);
  mix();
});
mix();
