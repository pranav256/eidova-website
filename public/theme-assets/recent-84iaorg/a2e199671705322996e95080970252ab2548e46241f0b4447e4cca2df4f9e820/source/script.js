const get = id => document.getElementById(id);
const names = ['I', 'II', 'III', 'IV'];
let beat = 0;
let timer;
let running = false;
let complete = false;
const gap = () => Number(get('gap').value);
const entry = index => index * gap() + 1;

function updateScore() {
  get('tempoValue').value = `${get('tempo').value} beats/min`;
  get('voices').replaceChildren(...names.map((name, index) => {
    const row = document.createElement('div');
    row.className = 'voice';
    row.innerHTML = `<span class="voice-name">Voice ${name}<small>Beat ${entry(index)}</small></span><div class="track" aria-hidden="true"><div class="phrase" style="--entry:${(entry(index) - 1) / 16 * 100}%"></div><div class="cursor" hidden></div></div>`;
    return row;
  }));
  const bars = names.map((name, index) => `<text x="42" y="${155 + index * 66}" fill="#f4f3f0" font-size="17">Voice ${name}</text><text x="42" y="${174 + index * 66}" fill="#a6a9b1" font-size="12">Beat ${entry(index)}</text><line x1="${170 + (entry(index) - 1) * 35}" y1="${153 + index * 66}" x2="730" y2="${153 + index * 66}" stroke="#cbb56b" stroke-width="8"/>`).join('');
  const ticks = Array.from({length:16}, (_, i) => `<text x="${170 + i * 35}" y="113" fill="#a6a9b1" font-size="10">${i + 1}</text>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="540" viewBox="0 0 800 540"><rect width="800" height="540" fill="#090b10"/><g font-family="Arial,sans-serif"><text x="42" y="51" fill="#cbb56b" font-size="25">Line Choir / Entrance score</text><text x="42" y="78" fill="#f4f3f0" font-size="13">${get('tempo').value} beats/min · ${gap()} beats between voices · 16 beats total</text>${ticks}${bars}<text x="42" y="450" fill="#f4f3f0" font-size="14">Each voice joins on its marked beat and holds through beat 16.</text><text x="42" y="479" fill="#a6a9b1" font-size="13">Choose a comfortable pitch. Leave room for each new voice. Finish together.</text><text x="42" y="509" fill="#a6a9b1" font-size="11">An original silent ensemble exercise · Line Choir · MIT</text></g></svg>`;
  get('save').href = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  render();
}

function render() {
  get('position').textContent = beat ? `Beat ${beat} / 16` : 'Ready / 16';
  get('pulse').textContent = beat ? String((beat - 1) % 4 + 1) : '+';
  document.querySelectorAll('.voice').forEach((row, index) => {
    row.classList.toggle('active', beat >= entry(index));
    const cursor = row.querySelector('.cursor');
    cursor.hidden = !beat;
    cursor.style.setProperty('--beat', `${(beat - 1) / 16 * 100}%`);
  });
  const joining = names.findIndex((_, index) => entry(index) === beat);
  get('cue').textContent = !beat ? 'Take a breath. Voice I begins on beat 1.' : complete ? 'Rehearsal complete. Release together. Ready to try again?' : joining >= 0 ? `Voice ${names[joining]}, enter. Others keep listening.` : `Beat ${beat}. Hold the sound and listen for the next voice.`;
  get('start').innerHTML = running ? 'Pause rehearsal <span aria-hidden="true">Ⅱ</span>' : complete ? 'Rehearse again <span aria-hidden="true">↗</span>' : beat ? 'Continue rehearsal <span aria-hidden="true">↗</span>' : 'Start rehearsal <span aria-hidden="true">↗</span>';
}

function schedule() {
  clearTimeout(timer);
  if (!running) return;
  timer = setTimeout(() => {
    if (beat === 16) {
      running = false;
      complete = true;
      render();
      return;
    }
    beat += 1;
    render();
    schedule();
  }, 60000 / Number(get('tempo').value));
}

get('start').addEventListener('click', () => {
  running = !running;
  if (running && (!beat || complete)) { beat = 1; complete = false; }
  render();
  schedule();
});
get('reset').addEventListener('click', () => {
  running = false;
  complete = false;
  beat = 0;
  clearTimeout(timer);
  render();
});
get('gap').addEventListener('change', () => {
  running = false;
  complete = false;
  beat = 0;
  clearTimeout(timer);
  updateScore();
});
get('tempo').addEventListener('input', () => {
  updateScore();
  schedule();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && running) {
    running = false;
    clearTimeout(timer);
    render();
  }
});
updateScore();
