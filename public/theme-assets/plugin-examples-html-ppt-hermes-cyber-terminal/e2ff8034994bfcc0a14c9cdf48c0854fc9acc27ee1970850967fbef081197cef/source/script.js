const tracks = {
  dock: { bpm: 120, hits: 'K.h.S.h.K.K.S.hh' },
  glass: { bpm: 96, hits: 'K.b.S.bh.Kb.S.b.' },
  tilt: { bpm: 144, hits: 'K.hhS..K.hK.Sbhh' }
};
const rate = 24000;
const track = document.querySelector('#track');
const start = document.querySelector('#start');
const end = document.querySelector('#end');
const audio = document.querySelector('audio');
const play = document.querySelector('#play');
const save = document.querySelector('#save');
const statusLine = document.querySelector('#status');
let samples;
let step;

function synthesize() {
  const { bpm, hits } = tracks[track.value];
  step = rate * 15 / bpm;
  samples = new Int16Array(step * hits.length);
  let seed = 37;
  for (let i = 0; i < samples.length; i++) {
    const hit = hits[Math.floor(i / step)];
    const t = (i % step) / rate;
    seed = (seed * 16807) % 2147483647;
    const noise = seed / 1073741824 - 1;
    const tone = hz => Math.sin(2 * Math.PI * hz * t);
    let signal = 0;
    if (hit === 'K') signal = tone(54 + 120 * Math.exp(-62 * t)) * Math.exp(-24 * t);
    if (hit === 'S') signal = (.66 * noise + .34 * tone(175)) * Math.exp(-32 * t);
    if (hit === 'h') signal = .46 * noise * Math.exp(-87 * t);
    if (hit === 'b') signal = (.5 * tone(740) + .3 * tone(1109)) * Math.exp(-22 * t);
    const fade = Math.min(1, (step - i % step - 1) / 80, (i % step) / 8);
    samples[i] = Math.round(26000 * signal * fade);
  }
  const bars = [];
  for (let x = 0; x < 1024; x += 4) {
    let peak = 0;
    for (let i = Math.floor(x * samples.length / 1024); i < (x + 4) * samples.length / 1024; i++) {
      peak = Math.max(peak, Math.abs(samples[i]));
    }
    const h = Math.max(1, Math.round(110 * Math.sqrt(peak / 26000)));
    bars.push(`M${x + 2} ${120 - h}v${2 * h}`);
  }
  document.querySelector('#wave').setAttribute('d', bars.join(''));
  document.querySelector('#bpm').textContent = `${bpm} BPM`;
  trim();
}

function wav(data) {
  const bytes = new ArrayBuffer(44 + data.byteLength);
  const view = new DataView(bytes);
  const four = (offset, text) => [...text].forEach((char, i) => view.setUint8(offset + i, char.charCodeAt(0)));
  four(0, 'RIFF');
  view.setUint32(4, bytes.byteLength - 8, true);
  four(8, 'WAVE');
  four(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  four(36, 'data');
  view.setUint32(40, data.byteLength, true);
  data.forEach((value, i) => view.setInt16(44 + i * 2, value, true));
  return new Blob([bytes], { type: 'audio/wav' });
}

function trim(event) {
  if (+start.value > +end.value) {
    if (event.target === start) end.value = start.value;
    else start.value = end.value;
  }
  const left = +start.value - 1;
  const right = +end.value;
  const cut = samples.subarray(left * step, right * step);
  document.querySelector('#first').textContent = start.value;
  document.querySelector('#last').textContent = end.value;
  document.querySelector('#duration').textContent = `${(cut.length / rate).toFixed(3)} s`;
  document.querySelector('#range').textContent = right - left === 1 ? '1 step' : `${right - left} steps`;
  const crop = document.querySelector('#crop');
  crop.setAttribute('x', left * 64);
  crop.setAttribute('width', (right - left) * 64);
  document.querySelector('#pins').setAttribute('d', `M${left * 64 + 1} 0v240M${right * 64 - 1} 0v240`);
  audio.pause();
  play.textContent = 'Play loop';
  statusLine.textContent = '';
  if (audio.src) URL.revokeObjectURL(audio.src);
  audio.src = URL.createObjectURL(wav(cut));
  save.href = audio.src;
  save.download = `${track.value}-${start.value}-${end.value}.wav`;
}

play.addEventListener('click', async () => {
  if (!audio.paused) {
    audio.pause();
    audio.currentTime = 0;
    play.textContent = 'Play loop';
    return;
  }
  try {
    await audio.play();
    statusLine.textContent = '';
    play.textContent = 'Stop loop';
  } catch (error) {
    if (error.name !== 'AbortError') statusLine.textContent = 'Playback unavailable. Save the WAV to hear the cut in your audio player.';
  }
});
track.addEventListener('change', synthesize);
start.addEventListener('input', trim);
end.addEventListener('input', trim);
document.querySelector('#whole').addEventListener('click', () => {
  start.value = 1;
  end.value = 16;
  trim();
});
synthesize();
