const holds = [...document.querySelectorAll('.holds button')];
const route = [0];
const undo = document.querySelector('#undo');
const restart = document.querySelector('#restart');
const message = document.querySelector('output');
const x = i => 80 + i % 3 * 120;
const y = i => 335 - Math.floor(i / 3) * 90;

function draw() {
  let cord = `M${x(0)} ${y(0)}`;
  for (let j = 1; j < route.length; j++) {
    const a = route[j - 1];
    const b = route[j];
    cord += ` Q${(x(a) + x(b)) / 2 + 10} ${(y(a) + y(b)) / 2 + 32} ${x(b)} ${y(b)}`;
  }
  document.querySelector('.cord').setAttribute('d', cord);
  document.querySelector('#route').textContent = route.map(i => holds[i].textContent).join(' → ');
  holds.forEach((hold, i) => {
    hold.setAttribute('aria-pressed', String(route.includes(i)));
    hold.setAttribute('aria-current', String(i === route.at(-1)));
  });
  undo.disabled = restart.disabled = route.length === 1;
  const missing = [3, 8].filter(i => !route.includes(i));
  const behind = missing.filter(i => y(i) > y(route.at(-1)));
  if (route.at(-1) === 11) message.value = `Complete in ${route.length - 1} moves.`;
  else if (behind.length) message.value = `${holds[behind[0]].textContent} is below your current hold. Undo until you can reach it before continuing.`;
  else message.value = missing.length ? `Visit ${missing.map(i => holds[i].textContent).join(' and ')}.` : 'Now reach L.';
}

holds.forEach((hold, i) => {
  hold.addEventListener('click', () => {
    const last = route.at(-1);
    if (last === 11) message.value = 'Route complete. Restart to try a new line.';
    else if (route.includes(i)) message.value = 'Already used. Choose a new hold.';
    else if (Math.abs(x(last) - x(i)) > 120 || y(i) > y(last) || y(last) - y(i) > 90) message.value = 'Out of reach. Move one place sideways or up.';
    else if (i === 11 && !(route.includes(3) && route.includes(8))) draw();
    else {
      route.push(i);
      draw();
    }
  });
});
undo.addEventListener('click', () => { route.pop(); draw(); holds[route.at(-1)].focus(); });
restart.addEventListener('click', () => { route.length = 1; draw(); holds[0].focus(); });
draw();
