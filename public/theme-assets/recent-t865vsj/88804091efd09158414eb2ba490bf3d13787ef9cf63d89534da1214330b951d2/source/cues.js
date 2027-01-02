const words = document.querySelector('#words');
const duration = document.querySelector('#duration');
const previous = document.querySelector('#previous');
const next = document.querySelector('#next');
const track = document.querySelector('#track');
const panel = document.querySelector('.export');
const statusLine = document.querySelector('#state');
const error = document.querySelector('#error');
let lines = [];
let index = 0;

function timestamp(cue) {
  const seconds = cue * Number(duration.value);
  const pad = n => String(n).padStart(2, '0');
  return `00:${pad(Math.floor(seconds / 60))}:${pad(seconds % 60)}.000`;
}

function preview() {
  document.querySelector('figcaption').textContent = lines[index] || '';
  previous.disabled = index === 0;
  next.disabled = index + 1 >= lines.length;
  document.querySelector('output').value = lines.length
    ? `${index + 1} of ${lines.length} · ${timestamp(index).slice(3, 8)}–${timestamp(index + 1).slice(3, 8)}`
    : 'No captions';
}

function revise() {
  const draft = words.value.split('\n').map(line => line.trim()).filter(Boolean);
  const long = draft.findIndex(line => [...line].length > 64);
  let issue = '';
  if (!draft.length) issue = 'Write at least one caption.';
  else if (draft.length > 12) issue = 'Use up to 12 captions.';
  else if (long >= 0) issue = `Shorten caption ${long + 1} to 64 characters or fewer.`;
  error.textContent = issue;
  words.setAttribute('aria-invalid', String(Boolean(issue)));
  lines = issue ? [] : draft;
  index = Math.max(0, Math.min(index, lines.length - 1));
  panel.hidden = true;
  track.value = '';
  statusLine.textContent = '';
  preview();
}

words.addEventListener('input', revise);
duration.addEventListener('change', revise);
previous.addEventListener('click', () => { index--; preview(); });
next.addEventListener('click', () => { index++; preview(); });
document.querySelector('form').addEventListener('submit', event => {
  event.preventDefault();
  if (!lines.length) {
    words.focus();
    return;
  }
  const cues = lines.map((line, i) => {
    const text = line.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
    return `${timestamp(i)} --> ${timestamp(i + 1)}\n${text}`;
  });
  track.value = `WEBVTT\n\n${cues.join('\n\n')}\n`;
  panel.hidden = false;
  statusLine.textContent = `Track ready. ${lines.length * Number(duration.value)} seconds in total.`;
  track.focus();
});
document.querySelector('#select').addEventListener('click', () => {
  track.focus();
  track.select();
  statusLine.textContent = 'Text selected. Copy it to a .vtt file.';
});
revise();
