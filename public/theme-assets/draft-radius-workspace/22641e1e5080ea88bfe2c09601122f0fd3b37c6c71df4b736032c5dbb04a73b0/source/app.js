const duration = document.querySelector('#duration');
const interval = document.querySelector('#interval');
const rate = document.querySelector('#rate');
const captions = document.querySelectorAll('figcaption');
function clock(seconds) {
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}
function plan() {
  const minutes = Number(duration.value);
  const step = Number(interval.value);
  const frames = Math.ceil(minutes * 60 / step);
  const length = frames / Number(rate.value);
  const label = minutes + (minutes === 1 ? ' minute' : ' minutes');
  duration.setAttribute('aria-valuetext', label);
  document.querySelector('#minutes').textContent = label;
  document.querySelector('#seconds').textContent = Number(length.toFixed(2)) + ' s';
  document.querySelector('#count').textContent = frames + (frames === 1 ? ' photo' : ' photos');
  document.querySelector('#last').textContent = 'Last photo at ' + clock((frames - 1) * step) + '.';
  captions.forEach((caption, i) => {
    const frame = frames <= captions.length ? i : Math.round((frames - 1) * i / (captions.length - 1));
    caption.textContent = clock(frame * step);
    caption.parentElement.hidden = i >= frames;
  });
}
[duration, interval, rate].forEach(control => control.addEventListener('input', plan));
document.querySelector('button').addEventListener('click', () => {
  duration.value = duration.defaultValue;
  interval.value = 5;
  rate.value = 24;
  plan();
});
plan();
