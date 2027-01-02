const get = id => document.getElementById(id);
const buttons = document.querySelectorAll('.controls button');
const records = [
  [41,get('note').textContent],
  [64,'The floor here is smooth. A few pale roots hang from the ceiling where the passage turns away from the main run.'],
  [130,'Dry grass lines a wide, rounded hollow. The raised edge keeps the bedding out of the narrow tunnel.']
];
const routes = document.querySelectorAll('.routes path');
const points = document.querySelectorAll('.points > *');
buttons.forEach((button,index) => {
  const [cm,note] = records[index];
  const label = button.textContent.slice(3);
  const row = document.createElement('li');
  row.textContent = `${label} · ${cm} cm`;
  const bar = document.createElement('span');
  bar.style.width = `${cm/1.3}%`;
  row.append(bar);
  document.querySelector('ol').append(row);
  button.onclick = () => {
    buttons.forEach((el,i) => {
      el.setAttribute('aria-pressed',String(index===i));
      routes[i].classList.toggle('selected',i===index);
      points[i].classList.toggle('selected',i===index);
    });
    get('depth').textContent = `${(cm/100).toFixed(2)} m`;
    get('label').textContent = label;
    get('note').textContent = note;
  };
});
buttons[0].click();
const table = get('comparison');
get('compare').setAttribute('aria-controls','comparison');
get('compare').setAttribute('aria-expanded','false');
get('compare').onclick = () => {
  table.hidden = !table.hidden;
  get('compare').setAttribute('aria-expanded',String(!table.hidden));
  get('compare').textContent = table.hidden ? 'Compare depths' : 'Close comparison';
};
