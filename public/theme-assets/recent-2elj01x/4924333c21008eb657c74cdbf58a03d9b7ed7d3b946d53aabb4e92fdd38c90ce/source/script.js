const get = id => document.getElementById(id);
const stops = ['Mill', 'Park', 'Oak', 'Bank', 'Gate', 'Quay'];
const buttons = [...get('punches').children];
for (const id of ['from', 'to']) {
  stops.forEach((stop, i) => get(id).add(new Option(stop, i)));
  get(id).onchange = redraw;
}
get('to').value = 3;
function redraw() {
  const start = Number(get('from').value);
  const end = Number(get('to').value);
  const zones = 1 + Math.abs(Math.floor(start / 2) - Math.floor(end / 2));
  get('stops').replaceChildren();
  stops.forEach((name, i) => {
    if (i % 2 === 0) {
      const pair = document.createElement('div');
      const heading = document.createElement('b');
      heading.textContent = 'Zone ' + (i / 2 + 1);
      pair.append(heading);
      get('stops').append(pair);
    }
    const stop = document.createElement('span');
    stop.textContent = name;
    if (i === start || i === end) stop.className = 'chosen';
    get('stops').lastChild.append(stop);
  });
  get('status').value = start === end ? 'Choose a different stop.' : 'Punch the zone count.';
  buttons.forEach((button, i) => {
    button.disabled = start === end;
    button.classList.remove('punched');
    button.onclick = () => {
      if (i + 1 !== zones) {
        get('status').value = i + 1 < zones ? 'Count more zones.' : 'Count fewer zones.';
        return;
      }
      button.classList.add('punched');
      get('status').value = 'Ticket punched. Fare: ' + zones + (zones === 1 ? ' coin.' : ' coins.');
      if (document.activeElement === button) get('from').focus();
      buttons.forEach(b => b.disabled = true);
    };
  });
}
redraw();
