const packets = [...document.querySelectorAll('.lot input')];
const clear = document.getElementById('clear');

function updateList() {
  const chosen = packets.filter(packet => packet.checked);
  const full = chosen.length === 2;
  packets.forEach((packet, index) => {
    packet.disabled = full && !packet.checked;
    document.querySelectorAll('.plate img')[index].classList.toggle('marked', packet.checked);
  });
  document.getElementById('paper').hidden = !chosen.length;
  document.getElementById('tally').textContent = `(${chosen.length})`;
  document.getElementById('count').textContent = full ? '2 of 2 chosen. Uncheck one to change your list.'
    : chosen.length ? '1 of 2 chosen. You can pick one more.' : 'Choose a packet above to start your list.';
  const lines = chosen.map(packet => `${packet.value} · ${packet.labels[0].querySelector('span').textContent}`);
  document.getElementById('summary').value = ['Mill Lane · Table F', '20 March 2027 · 10 am to noon', ...lines].join('\n');
}

packets.forEach(packet => packet.addEventListener('change', updateList));
clear.addEventListener('click', () => {
  packets.forEach(packet => { packet.checked = false; });
  updateList();
  packets[0].focus();
});
window.addEventListener('pageshow', updateList);
updateList();
