const get = selector => document.querySelector(selector);
const scheme = matchMedia('(prefers-color-scheme: dark)');
const mode = new URLSearchParams(location.search).get('mode');
function appearance() {
  document.documentElement.dataset.mode = ['dark', 'light'].includes(mode) ? mode : scheme.matches ? 'dark' : 'light';
}
scheme.addEventListener('change', appearance);
appearance();

const missions = [
  { start: 1, speed: 0, target: 5, turns: 6 },
  { start: 11, speed: 0, target: 2, turns: 8 },
  { start: 1, speed: 2, target: 11, turns: 6 }
];
const selector = get('#mission');
const buttons = [...document.querySelectorAll('.commands button')];
const track = [];
const x = position => 50 + position * 80;
const signed = speed => speed > 0 ? '+' + speed : String(speed);
get('#marks').innerHTML = Array.from({ length: 13 }, (_, i) =>
  '<g transform="translate(' + x(i) + ' 149)"><circle r="4"/><text y="87" text-anchor="middle">' + i + '</text></g>'
).join('');

function render() {
  const mission = missions[selector.selectedIndex];
  const { position, speed } = track.at(-1);
  const remaining = mission.turns + 1 - track.length;
  const docked = position === mission.target && speed === 0;
  const outside = position < 0 || position > 12;
  const finished = docked || outside || remaining === 0;
  get('#position').textContent = position;
  get('#target').textContent = mission.target;
  get('#speed').textContent = signed(speed);
  get('#turns').textContent = remaining;
  get('#berth').setAttribute('transform', `translate(${x(mission.target)} 149)`);
  get('#tug').setAttribute('transform', `translate(${x(position)} 149) scale(${speed < 0 ? -1 : 1} 1)`);
  get('.space').setAttribute('aria-label', `Tug at ${position}, speed ${signed(speed)}, berth ${mission.target}.`);
  buttons.forEach(button => button.disabled = finished);
  get('.history').hidden = track.length === 1;
  get('#next').hidden = !docked;
  get('#next').textContent = selector.selectedIndex === missions.length - 1 ? 'Play again' : 'Next mission';
  let message = `At ${position}, speed ${signed(speed)}. ${remaining} turns left.`;
  if (docked) message = `Docked at berth ${position} in ${track.length - 1} turns.`;
  else if (outside) message = 'Outside the flight lane. Undo the turn or restart.';
  else if (!remaining) message = 'Out of turns. Undo or restart to try again.';
  else if (position === mission.target) message += ' Stop here to dock.';
  else if (track.length === 1) message = position < mission.target ? 'Your berth is to the right.' : 'Your berth is to the left.';
  get('[role=status]').textContent = message;
}

function start() {
  const mission = missions[selector.selectedIndex];
  track.length = 0;
  track.push({ position: mission.start, speed: mission.speed });
  render();
}
buttons.forEach((button, index) => {
  button.onclick = () => {
    const current = track.at(-1);
    const speed = current.speed + index - 1;
    track.push({ position: current.position + speed, speed });
    render();
    if (button.disabled) (get('#next').hidden ? get('#undo') : get('#next')).focus({ preventScroll: true });
  };
});
get('#undo').onclick = () => {
  track.pop();
  render();
  if (track.length === 1) buttons[1].focus({ preventScroll: true });
};
get('#next').onclick = () => {
  selector.selectedIndex = (selector.selectedIndex + 1) % missions.length;
  start();
  selector.focus();
};
selector.onchange = start;
get('#restart').onclick = () => {
  start();
  buttons[1].focus({ preventScroll: true });
};
start();
