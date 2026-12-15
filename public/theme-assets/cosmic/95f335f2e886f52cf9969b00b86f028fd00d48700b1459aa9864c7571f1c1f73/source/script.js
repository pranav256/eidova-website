const targets = {
  moon: { x: 427, y: 177, text: 'Start with the Moon. Look along the boundary between light and dark to find the most visible crater shadows.' },
  jupiter: { x: 179, y: 269, text: 'Look for Jupiter’s small companions through a telescope. Draw their positions, then compare another night. The diagram here is illustrative.' },
  pleiades: { x: 353, y: 100, text: 'Try the Pleiades with binoculars or your eyes. Take your time finding the smaller points of light. The diagram here is illustrative.' },
};

for (const button of document.querySelectorAll('[data-object]')) {
  button.addEventListener('click', () => {
    const target = targets[button.dataset.object];
    if (!target) return;
    for (const peer of document.querySelectorAll('[data-object]')) peer.setAttribute('aria-pressed', String(peer === button));
    document.getElementById('sky-highlight').setAttribute('transform', `translate(${target.x} ${target.y})`);
    document.getElementById('sky-description').textContent = target.text;
  });
}

document.getElementById('reading-mode').addEventListener('click', event => {
  const light = document.documentElement.dataset.appearance !== 'light';
  document.documentElement.dataset.appearance = light ? 'light' : 'dark';
  event.currentTarget.setAttribute('aria-pressed', String(light));
});

const sessions = {
  moon: { name: 'The Moon, up close', start: '20261219T180000Z', end: '20261219T193000Z', place: 'Upper terrace (fictional venue)' },
  jupiter: { name: 'Four small worlds', start: '20261219T190000Z', end: '20261219T203000Z', place: 'Upper terrace (fictional venue)' },
  quiet: { name: 'A quiet sky walk', start: '20261227T183000Z', end: '20261227T200000Z', place: 'Garden path (fictional venue)' },
};
let calendarUrl;
const calendarLink = document.getElementById('calendar-download');
const calendarFeedback = document.getElementById('calendar-feedback');
const fallbackHref = calendarLink.getAttribute('href') || 'night-assembly.ics';
const fallbackDownload = calendarLink.getAttribute('download');
const fallbackFeedback = calendarFeedback.textContent;
const markCalendarStale = () => {
  calendarLink.setAttribute('data-calendar-state', 'stale');
  calendarLink.removeAttribute('download');
  calendarFeedback.textContent = 'Your selection changed. The previous calendar is out of date. Prepare the file again before downloading. No booking has been made.';
};
for (const input of document.querySelectorAll('input[name="session"], #reminder')) input.addEventListener('change', markCalendarStale);
for (const type of ['contextmenu', 'auxclick', 'dragstart']) {
  calendarLink.addEventListener(type, event => {
    if (calendarLink.getAttribute('data-calendar-state') === 'stale') event.preventDefault();
  });
}
calendarLink.addEventListener('click', event => {
  const selected = document.querySelector('input[name="session"]:checked')?.value || 'moon';
  const session = sessions[selected] || sessions.moon;
  const reminder = document.getElementById('reminder').value;
  const minutes = ['15', '30', '60'].includes(reminder) ? reminder : '30';
  const escape = value => value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,');
  const calendar = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Eidova//Night Assembly Demo//EN', 'BEGIN:VEVENT', `UID:night-assembly-${selected}-2026@demo.invalid`, 'DTSTAMP:20261211T000000Z', `DTSTART:${session.start}`, `DTEND:${session.end}`, `SUMMARY:${escape(session.name + ' — demonstration')}`, `LOCATION:${escape(session.place)}`, 'DESCRIPTION:Fictional demo. No booking made. Bring warm layers.', 'BEGIN:VALARM', `TRIGGER:-PT${minutes}M`, 'ACTION:DISPLAY', 'DESCRIPTION:Night Assembly demonstration reminder', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
  try {
    const nextCalendarUrl = URL.createObjectURL(new Blob([calendar], { type: 'text/calendar;charset=utf-8' }));
    const previousCalendarUrl = calendarUrl;
    calendarUrl = nextCalendarUrl;
    calendarLink.href = nextCalendarUrl;
    calendarLink.setAttribute('download', fallbackDownload || 'night-assembly.ics');
    calendarLink.removeAttribute('data-calendar-state');
    calendarLink.removeAttribute('aria-disabled');
    calendarFeedback.textContent = `Calendar file prepared for “${session.name}”. No booking has been made.`;
    if (previousCalendarUrl) URL.revokeObjectURL(previousCalendarUrl);
  } catch {
    event.preventDefault();
    const stale = calendarLink.getAttribute('data-calendar-state') === 'stale';
    calendarFeedback.textContent = stale
      ? 'The selected calendar could not be prepared. The previous file is out of date and is not available as a download. Try again. No download was started and no booking has been made.'
      : calendarUrl
        ? 'The calendar could not be prepared. The previous file remains available. Try again. No download was started and no booking has been made.'
      : 'The calendar could not be prepared. The sample file remains available. Try again. No download or booking occurred.';
  }
});
window.addEventListener('pagehide', () => {
  if (calendarUrl) URL.revokeObjectURL(calendarUrl);
  calendarUrl = undefined;
  calendarLink.setAttribute('href', fallbackHref);
  if (fallbackDownload === null) calendarLink.removeAttribute('download');
  else calendarLink.setAttribute('download', fallbackDownload);
  calendarLink.removeAttribute('data-calendar-state');
  calendarLink.removeAttribute('aria-disabled');
  calendarFeedback.textContent = fallbackFeedback;
});
window.addEventListener('pageshow', () => {
  const selected = document.querySelector('input[name="session"]:checked')?.value || 'moon';
  const reminder = document.getElementById('reminder').value;
  if (selected !== 'moon' || reminder !== '30') markCalendarStale();
});
