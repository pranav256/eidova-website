const controls = document.querySelector('.rehearsal');
const tempo = document.querySelector('#tempo');
const together = document.querySelector('#together');
const play = document.querySelector('#play');
const statusLine = document.querySelector('#status');
const beats = [...document.querySelectorAll('.beats li')];
const lines = [...document.querySelectorAll('.lines article')];
const notes = line => line.querySelector('[id]').textContent.split(' ');
let selected;
let audio;
let group;
let frame;

function stop() {
  cancelAnimationFrame(frame);
  group?.disconnect();
  group = null;
  play.textContent = 'Play phrase';
  for (const beat of beats) beat.removeAttribute('aria-current');
}

function chooseLine() {
  stop();
  const voice = controls.querySelector(':checked[type=radio]').value;
  selected = document.getElementById(voice).closest('article');
  const pitches = notes(selected);
  for (const line of lines) line.classList.toggle('selected', line === selected);
  beats.forEach((beat, i) => {
    const pitch = document.createElement('strong');
    pitch.textContent = pitches[i];
    beat.replaceChildren(pitch, beat.lastChild);
  });
  statusLine.textContent = `${together.checked ? 'All voices' : 'Solo'} at ${tempo.value} beats per minute. Follow the ${voice} line.`;
}

function playNote(pitch, start, duration) {
  const offsets = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 };
  const tone = audio.createOscillator();
  tone.frequency.value = 440 * 2 ** (Number(pitch[1]) - 4 + offsets[pitch[0]] / 12);
  const envelope = audio.createGain();
  envelope.gain.setValueAtTime(0, start);
  envelope.gain.linearRampToValueAtTime(.12, start + .035);
  envelope.gain.linearRampToValueAtTime(0, start + duration * .94);
  tone.connect(envelope).connect(group);
  tone.start(start);
  tone.stop(start + duration);
}

async function toggleSong() {
  if (group) {
    stop();
    statusLine.textContent = 'Stopped. Play again to start from the first word.';
    return;
  }
  try {
    audio ??= new AudioContext();
    group = audio.createGain();
    const playback = group;
    play.textContent = 'Stop';
    await audio.resume();
    if (group !== playback) return;
    group.connect(audio.destination);
    const duration = 60 / Number(tempo.value);
    const start = audio.currentTime + .06;
    for (const line of together.checked ? lines : [selected]) {
      notes(line).forEach((pitch, i) => playNote(pitch, start + i * duration, duration));
    }
    statusLine.textContent = together.checked ? 'Playing all three voices.' : `Playing the ${selected.querySelector('h3').textContent.toLowerCase()} line.`;
    let previous = -1;
    function followBeat() {
      const index = Math.floor((audio.currentTime - start) / duration);
      if (index >= beats.length) {
        stop();
        statusLine.textContent = 'Phrase complete. Play it again or choose another part.';
        return;
      }
      if (previous !== index) {
        beats[previous]?.removeAttribute('aria-current');
        beats[index].setAttribute('aria-current', 'step');
        previous = index;
      }
      frame = requestAnimationFrame(followBeat);
    }
    followBeat();
  } catch {
    stop();
    statusLine.textContent = 'Sound is unavailable. Follow the written notes below or try playing again.';
  }
}

controls.addEventListener('change', chooseLine);
play.addEventListener('click', toggleSong);
controls.hidden = false;
chooseLine();
