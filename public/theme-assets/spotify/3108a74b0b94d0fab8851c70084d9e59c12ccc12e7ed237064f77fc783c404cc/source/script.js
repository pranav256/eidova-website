const presets = [
  { name: 'Sidewalk', bpm: 96, rows: ['10001010', '00100010', '11011001'] },
  { name: 'Low tide', bpm: 72, rows: ['10000100', '00010001', '01001010'] },
  { name: 'Rush hour', bpm: 132, rows: ['10101010', '00100101', '11101110'] },
];
const tracks = ['Kick', 'Rim', 'Tick'];
function newPattern(preset) {
  return { bpm: preset.bpm, hits: [...preset.rows.join('')].map(value => value === '1') };
}
const patterns = presets.map(newPattern);
const pads = document.querySelector('#pads');
const play = document.querySelector('#play');
const tempo = document.querySelector('#tempo');
const statusLine = document.querySelector('#status');
const library = [...document.querySelectorAll('.crate button')];
const cells = [];
let selected = 0;
let audio;
let timer;
let step = 0;

function paint() {
  const pattern = patterns[selected];
  document.querySelector('h1').textContent = presets[selected].name;
  document.querySelector('#speed').textContent = `${pattern.bpm} bpm`;
  tempo.value = pattern.bpm;
  library.forEach((button, i) => {
    button.setAttribute('aria-pressed', String(i === selected));
    button.querySelector('span').textContent = `${patterns[i].bpm} bpm`;
  });
  cells.forEach(({button, mark}, i) => {
    button.setAttribute('aria-pressed', String(pattern.hits[i]));
    mark.style.display = pattern.hits[i] ? '' : 'none';
  });
}

tracks.forEach((name, row) => {
  const label = document.createElement('strong');
  label.textContent = name;
  pads.append(label);
  for (let column = 0; column < 8; column++) {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', `${name} step ${column + 1}`);
    const mark = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    mark.setAttribute('cx', '200');
    mark.setAttribute('cy', String(64 + row * 34));
    mark.setAttribute('r', String(15 - row * 2));
    mark.setAttribute('transform', `rotate(${column * 45} 200 200)`);
    document.querySelector('#hits').append(mark);
    const index = cells.length;
    button.addEventListener('click', () => {
      const hits = patterns[selected].hits;
      hits[index] = !hits[index];
      paint();
      statusLine.textContent = `${name} step ${column + 1} ${hits[index] ? 'on' : 'off'}.`;
    });
    cells.push({button, mark});
    pads.append(button);
  }
});

function strike(row) {
  const now = audio.currentTime;
  const tone = audio.createOscillator();
  const volume = audio.createGain();
  const length = [.18, .075, .035][row];
  tone.type = row === 1 ? 'triangle' : 'sine';
  tone.frequency.setValueAtTime([145, 430, 2380][row], now);
  tone.frequency.exponentialRampToValueAtTime([48, 310, 1750][row], now + length);
  volume.gain.setValueAtTime(0, now);
  volume.gain.linearRampToValueAtTime([.32, .16, .045][row], now + .003);
  volume.gain.exponentialRampToValueAtTime(.0001, now + length);
  tone.connect(volume).connect(audio.destination);
  tone.start(now);
  tone.stop(now + length);
}

function beat() {
  const pattern = patterns[selected];
  cells.forEach(({button}, i) => button.classList.toggle('now', i % 8 === step));
  tracks.forEach((_, row) => {
    if (pattern.hits[row * 8 + step]) strike(row);
  });
  step = (step + 1) % 8;
  timer = setTimeout(beat, 30000 / pattern.bpm);
}

function stop() {
  clearTimeout(timer);
  timer = undefined;
  step = 0;
  cells.forEach(({button}) => button.classList.remove('now'));
  play.textContent = 'Play loop';
  statusLine.textContent = 'Stopped.';
}

play.addEventListener('click', async () => {
  if (timer !== undefined) return stop();
  play.disabled = true;
  try {
    audio ??= new AudioContext();
    await audio.resume();
    if (document.hidden) return;
    beat();
    play.textContent = 'Stop loop';
    statusLine.textContent = 'Playing. Edit any step as you listen.';
  } catch {
    stop();
    statusLine.textContent = 'Sound could not start. Check browser audio permissions and try again.';
  } finally {
    play.disabled = false;
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && timer !== undefined) stop();
});
library.forEach((button, i) => button.addEventListener('click', () => {
  selected = i;
  step = 0;
  paint();
  statusLine.textContent = `${presets[i].name} selected.`;
}));
tempo.addEventListener('input', () => {
  patterns[selected].bpm = Number(tempo.value);
  paint();
});
document.querySelector('#reset').addEventListener('click', () => {
  const preset = presets[selected];
  patterns[selected] = newPattern(preset);
  paint();
  statusLine.textContent = `${preset.name} restored.`;
});
paint();
play.disabled = false;
