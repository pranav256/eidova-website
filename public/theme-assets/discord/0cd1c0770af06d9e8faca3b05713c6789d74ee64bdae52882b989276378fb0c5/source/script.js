const byId = id => document.getElementById(id);
const choices = document.querySelector('#plan fieldset');
const clear = byId('clear');
const parts = new Map(Array.from(document.querySelectorAll('#parts div'), pair =>
  [pair.firstElementChild.textContent, pair.lastElementChild.textContent]));
const slots = Array.from(document.querySelectorAll('.poll > li'), row => {
  const check = row.querySelector('input');
  const time = row.querySelector('time');
  const players = Array.from(row.querySelectorAll('.replies li:not(.away)'), item => item.textContent);
  const playable = players.includes('Kit') && players.includes('Rae') && players.length >= 3;
  const label = document.createElement('label');
  const radio = document.createElement('input');
  radio.type = 'radio';
  radio.name = 'rehearsal';
  radio.value = check.value;
  const date = time.firstElementChild.textContent;
  const title = `${date} · ${time.lastChild.textContent}`;
  label.append(radio, `${title} · ${players.length + 1} players`);
  choices.append(label);
  return { check, time, players, playable, label, radio, date, title };
});

const clock = instant => instant.toISOString().slice(11, 16);
function showPlan(slot) {
  const link = byId('download');
  if (link.hasAttribute('href')) URL.revokeObjectURL(link.href);
  link.removeAttribute('href');
  byId('text').value = '';
  byId('lineup').textContent = '';
  byId('draft').hidden = !slot;
  if (!slot) return;

  // All December sessions are in London on GMT, including on devices abroad.
  const start = new Date(slot.time.dateTime);
  const arrival = new Date(start.getTime() - 15 * 60000);
  const lineup = [...slot.players, 'You'].map(name => `${name} (${parts.get(name)})`).join(', ');
  byId('lineup').textContent = `Arrive at ${clock(arrival)}. ${lineup}.`;
  const lines = ['Second Count Club · Rehearsal draft · 2026', `${slot.title} London time`,
    `Arrive at ${clock(arrival)} · The Loom · Room 2`, lineup, ''];
  for (const item of document.querySelectorAll('#music li')) {
    const [duration, title, note] = item.children;
    lines.push(`${clock(start)} · ${title.textContent} (${duration.textContent})`, note.textContent);
    start.setUTCMinutes(start.getUTCMinutes() + parseInt(duration.textContent, 10));
  }
  lines.push('', ...Array.from(document.querySelectorAll('#room p'), p => p.textContent), '', 'Sample only. No room reserved or invitations sent.');
  const text = lines.join('\n');
  byId('text').value = text;
  link.download = `second-count-${slot.time.dateTime.slice(0, 10)}.txt`;
  link.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
}

let undo;
function update(message) {
  const marked = slots.filter(slot => slot.check.checked);
  const eligible = marked.filter(slot => slot.playable);
  const best = eligible.toSorted((a, b) => b.players.length - a.players.length)[0];
  for (const slot of slots) {
    slot.label.hidden = !eligible.includes(slot);
    if (slot.label.hidden && slot.radio.checked) {
      slot.radio.checked = false;
      message ||= 'Your planned time is no longer ticked.';
    }
  }
  const chosen = eligible.find(slot => slot.radio.checked);
  const result = best ? `Best turnout on ${best.date}. ${best.players.length + 1} of 6 players.`
    : marked.length ? 'Thursday needs a drummer. Tick another time to make a plan.'
    : 'Tick a time to see which lineups work.';
  choices.hidden = !best;
  clear.hidden = !marked.length && !undo;
  clear.textContent = undo ? 'Undo clear' : 'Clear my choices';
  byId('feedback').textContent = [message, result, chosen && `${chosen.date} selected.`].filter(Boolean).join(' ');
  showPlan(chosen);
}

document.querySelector('.board').addEventListener('change', () => {
  undo = undefined;
  update();
});
clear.addEventListener('click', () => {
  const restoring = Boolean(undo);
  const saved = slots.map(({ check, radio }) => [check.checked, radio.checked]);
  slots.forEach(({ check, radio }, index) => {
    [check.checked, radio.checked] = undo?.[index] ?? [false, false];
  });
  undo = restoring ? undefined : saved;
  update(restoring ? 'Choices restored.' : 'Choices cleared. Undo before your next change.');
});
update();
byId('instructions').textContent = 'You’re on trombone. Tick every time you can play.';
for (const { check } of slots) check.parentElement.hidden = false;
