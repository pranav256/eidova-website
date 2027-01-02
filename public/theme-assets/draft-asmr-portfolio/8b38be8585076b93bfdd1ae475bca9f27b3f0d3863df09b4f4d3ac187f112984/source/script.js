const keys = document.querySelector('.keys');
const play = document.querySelector('#play');
const tempo = document.querySelector('#tempo');
const reset = document.querySelector('#reset');
const save = document.querySelector('#save');
const statusLine = document.querySelector('#status');
const scores = document.querySelectorAll('#scores li');
const notes = ['C', 'D', 'E', 'G', 'A', '–'];
const pitches = [261.63, 293.66, 329.63, 392, 440];
let sequence;
let audio;
let timer;
let step = 0;

function refresh() {
  const speed = `${tempo.value} bpm`;
  document.querySelector('output').value = speed;
  const score = sequence.map(index => notes[index]).join(' ');
  save.href = 'data:text/plain;charset=utf-8,' + encodeURIComponent(`Thumb Piano\n${speed}\n${score}\nC4 D4 E4 G4 A4, dash = rest\n`);
  sequence.forEach((index, i) => {
    const key = keys.children[i];
    key.textContent = notes[index];
    key.setAttribute('aria-label', `Step ${i + 1}, ${index === 5 ? 'rest' : notes[index]}. Advance note`);
    key.style.setProperty('--length', `${[98, 86, 74, 62, 50, 25][index]}%`);
  });
}

function stop() {
  clearTimeout(timer);
  timer = undefined;
  step = 0;
  keys.querySelector('.playing')?.classList.remove('playing');
  play.textContent = 'Play loop';
  statusLine.textContent = 'Stopped. Change a key or play again.';
}

function tick() {
  keys.querySelector('.playing')?.classList.remove('playing');
  keys.children[step].classList.add('playing');
  const pitch = pitches[sequence[step]];
  if (pitch) {
    const tone = audio.createOscillator();
    const gain = audio.createGain();
    const now = audio.currentTime;
    tone.frequency.value = pitch;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(.11, now + .008);
    gain.gain.exponentialRampToValueAtTime(.0001, now + .46);
    tone.connect(gain).connect(audio.destination);
    tone.start(now);
    tone.stop(now + .47);
  }
  step = (step + 1) % sequence.length;
  timer = setTimeout(tick, 60000 / Number(tempo.value));
}

play.addEventListener('click', async () => {
  if (timer !== undefined) return stop();
  play.disabled = true;
  try {
    audio ??= new AudioContext();
    await audio.resume();
    if (document.hidden) return;
    play.textContent = 'Stop';
    statusLine.textContent = 'Playing. Edit any beat as it loops.';
    tick();
  } catch {
    stop();
    statusLine.textContent = 'Audio unavailable. Check browser sound settings or save your score.';
  } finally {
    play.disabled = false;
  }
});

function load(row) {
  stop();
  sequence = row.querySelector('span').textContent.split(' ').map(note => notes.indexOf(note));
  tempo.value = tempo.defaultValue;
  refresh();
  statusLine.textContent = `${row.querySelector('h3').textContent} loaded. Press a key to change it.`;
}

for (let i = 0; i < 8; i++) {
  const key = document.createElement('button');
  key.addEventListener('click', () => {
    sequence[i] = (sequence[i] + 1) % notes.length;
    refresh();
    if (timer === undefined) statusLine.textContent = `Beat ${i + 1} changed. Play to listen.`;
  });
  keys.append(key);
}
for (const row of scores) {
  const button = row.querySelector('button');
  button.disabled = false;
  button.addEventListener('click', () => { load(row); play.focus(); });
}
reset.addEventListener('click', () => load(scores[0]));
tempo.addEventListener('input', refresh);
document.addEventListener('visibilitychange', () => { if (document.hidden && timer !== undefined) stop(); });
document.addEventListener('keydown', event => { if (event.key === 'Escape' && timer !== undefined) stop(); });
load(scores[0]);
play.disabled = tempo.disabled = reset.disabled = save.hidden = false;
