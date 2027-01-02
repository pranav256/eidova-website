const get = id => document.getElementById(id);
const menu = [...document.querySelectorAll('#menu button')];
const started = new Set();
const ticket = document.querySelector('ol');
function draw() {
  const dishes = menu.filter(key => key.getAttribute('aria-pressed') === 'true');
  const time = get('time').value;
  ticket.replaceChildren();
  get('status').textContent = !time ? 'Enter a serving time.' : !dishes.length ? 'Choose at least one dish.' : started.size+' of '+dishes.length+' started';
  if (!time) return;
  const [hours,minutes] = time.split(':').map(Number);
  for (const dish of dishes.sort((a,b) => b.dataset.min-a.dataset.min)) {
    const start = hours*60+minutes-Number(dish.dataset.min);
    const clock = (start+1440)%1440;
    const stamp = [Math.floor(clock/60),clock%60].map(v => String(v).padStart(2,'0')).join(':');
    const item = document.createElement('li');
    const key = document.createElement('button');
    const name = document.createElement('span');
    const when = document.createElement('b');
    name.textContent = dish.querySelector('b').textContent;
    when.textContent = (start<0 ? 'Previous day ' : '')+stamp;
    key.setAttribute('aria-pressed',started.has(dish));
    key.onclick = () => {
      if (started.has(dish)) started.delete(dish);
      else started.add(dish);
      key.setAttribute('aria-pressed',started.has(dish));
      get('status').textContent = started.size+' of '+dishes.length+' started';
    };
    key.append(name,when);
    item.append(key);
    ticket.append(item);
  }
}
menu.forEach(key => key.onclick = () => {
  key.setAttribute('aria-pressed',key.getAttribute('aria-pressed') !== 'true');
  started.delete(key);
  draw();
});
function reset() {
  started.clear();
  menu.forEach((key,i) => key.setAttribute('aria-pressed',i<3));
  get('time').value = '19:00';
  draw();
}
get('time').oninput = () => { started.clear(); draw(); };
get('reset').onclick = reset;
reset();
