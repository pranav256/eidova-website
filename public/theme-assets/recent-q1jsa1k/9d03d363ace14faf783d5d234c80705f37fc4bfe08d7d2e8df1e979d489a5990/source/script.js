const pages = [
  ['Five before six','The baker left a note under the flour scoop. “One spare loaf. You know who needs it.” You have two keys in your apron. One opens the station. The other opens the roof.','Walk to the station','Climb upstairs'],
  ['A blue ticket','The porter has drawn a little star on the ticket window. Behind it, a child is making a map of places the trains no longer go. The first carriage is empty.','Sit by the map','Board the train'],
  ['The glass roof','The gardener is asleep beside a pot of thyme. Three neighbours are shovelling a path between the chimney pots. The loaf is still warm.','Wake the gardener','Join the neighbours'],
  ['A new stop','You tear the crust in half. The child draws a station on the map and writes Bakery in blue pencil. Your half of the crust is the first train to pull in.'],
  ['The breakfast car','A conductor appears with two cups. She has been awake since midnight. By the second stop you have made a tablecloth from the wrapping paper.'],
  ['Thyme butter','The gardener opens one eye. “I wondered where you were.” From under the bench comes a crock of butter flecked with green. Snow slides off the roof in one soft sheet.'],
  ['Four doorsteps','You divide the loaf with cold hands. Someone passes up a jar of marmalade. By sunrise there is a clear path to four front doors and a trail of bright orange spoons.']
];
const get = id => document.getElementById(id);
const endings = new Set();
const keys = [...document.querySelectorAll('#choices button')];
let page = 0;
function show(next) {
  page = next;
  const last = page >= 3;
  if (last) endings.add(page);
  const [title,text,...options] = pages[page];
  get('heading').textContent = title;
  get('story').textContent = text;
  get('scene').textContent = title;
  const scene = last ? Math.floor((page-1)/2) : page;
  ['shop','station','garden'].forEach((id,i) => get(id).toggleAttribute('hidden',scene !== i));
  get('loaf').toggleAttribute('hidden',last);
  keys.forEach((button,i) => { button.hidden = last; button.textContent = options[i] || ''; });
  get('back').disabled = get('start').disabled = !page;
  if (last) get('back').focus();
  document.querySelector('ol').replaceChildren(...pages.slice(3).map(([name],i) => {
    const item = document.createElement('li');
    item.textContent = endings.has(i+3) ? name : 'Unread';
    return item;
  }));
}
keys.forEach((button,i) => button.onclick = () => show(page*2+1+i));
get('back').onclick = () => { show(Math.floor((page-1)/2)); keys[0].focus(); };
get('start').onclick = () => { show(0); keys[0].focus(); };
show(0);
