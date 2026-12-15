const get = id => document.getElementById(id);
const keys = [...document.querySelectorAll('.keys button')];
const finishes = [['rug',24,.04,.45],['curtain',12,.05,.55],['panels',15,.05,.75]];
const bare = 48*.04 + 48*.06 + 84*.05;
const decay = area => .161 * 144 / area;
function show() {
  let absorption = bare;
  const labels = [];
  finishes.forEach(([id,area,base,treated],i) => {
    const active = keys[i].getAttribute('aria-pressed') === 'true';
    keys[i].setAttribute('aria-pressed',String(active));
    get(id).toggleAttribute('hidden',!active);
    if (active) {
      absorption += area*(treated-base);
      labels.push(keys[i].textContent);
    }
  });
  get('drawing').textContent = labels.length ? 'Room with '+labels.join(', ') : 'Bare room';
  get('time').textContent = decay(absorption).toFixed(2)+' s';
  get('difference').textContent = labels.length ? (decay(bare)-decay(absorption)).toFixed(2)+' seconds shorter than the bare room.' : 'Bare walls and a timber floor.';
}
keys.forEach(button => button.onclick = () => {
  button.setAttribute('aria-pressed',String(button.getAttribute('aria-pressed') !== 'true'));
  show();
});
function clearRoom() { keys.forEach(button => button.setAttribute('aria-pressed',false)); show(); }
get('clear').onclick = clearRoom;
clearRoom();
