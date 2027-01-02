const arrival = document.querySelector('#arrival');
const marker = document.querySelector('#marker');
const schedules = ['Uneven', 'Even'].map((label, index) => ({
  label,
  buses: Array.from(document.querySelectorAll('#times tbody tr'), row => {
    const cell = row.cells[index + 1];
    const [hour, minute] = cell.textContent.split(':').map(Number);
    return { cell, departure: (hour - 8) * 60 + minute };
  }),
}));

function compare() {
  const minute = arrival.valueAsNumber;
  const time = minute === 60 ? '09:00' : `08:${String(minute).padStart(2, '0')}`;
  document.querySelector('#clock').textContent = time;
  arrival.setAttribute('aria-valuetext', time);
  // The SVG has ten units of padding at each end of its 600-unit time axis.
  marker.style.left = `${(10 + minute * 10) / 620 * 100}%`;
  const waits = schedules.map(({ label, buses }) => {
    const next = buses.find(bus => bus.departure >= minute);
    for (const bus of buses) bus.cell.classList.toggle('next', bus === next);
    const delay = next.departure - minute;
    return `${label} — ${delay ? `${delay} min wait` : 'board now'} (${next.cell.textContent})`;
  });
  document.querySelector('#wait').textContent = waits.join('\n');
}

arrival.addEventListener('input', compare);
compare();
document.querySelector('#instruction').hidden = document.querySelector('#controls').hidden = marker.hidden = false;
