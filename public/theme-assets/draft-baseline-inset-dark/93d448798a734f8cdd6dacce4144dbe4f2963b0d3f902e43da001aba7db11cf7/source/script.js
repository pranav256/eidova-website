'use strict';
const initial = ['A', 'C', 'B', 'D'];
const answer = ['B', 'D', 'A', 'C'];
const layers = { A: 3, B: 1, C: 4, D: 2 };
let order = [...initial];
let context;
let bus;
let voices = [];
let timers = [];
let generation = 0;
const list = document.querySelector('#takes');
const statusLine = document.querySelector('#status');
const stopButton = document.querySelector('#stop');
const volume = document.querySelector('#volume');
const nowPlaying = document.querySelector('#now-playing');

function render(focusId) {
  list.replaceChildren(...order.map((id, index) => {
    const item = document.createElement('li');
    item.dataset.reel = id;
    item.innerHTML = `<span class="position">0${index + 1}</span><div class="reel-label"><strong>Reel ${id}</strong><span>UNFILED TAKE / 3.6 S</span></div><button class="listen" data-play="${id}" aria-label="Play Reel ${id}">Play <span aria-hidden="true">▷</span></button><div class="move"><button data-move="-1" data-id="${id}" aria-label="Move Reel ${id} earlier" ${index === 0 ? 'disabled' : ''}>↑ <span>Earlier</span></button><button data-move="1" data-id="${id}" aria-label="Move Reel ${id} later" ${index === order.length - 1 ? 'disabled' : ''}>↓ <span>Later</span></button></div>`;
    item.addEventListener('keydown', event => {
      if (!['ArrowUp', 'ArrowDown'].includes(event.key)) return;
      const target = index + (event.key === 'ArrowUp' ? -1 : 1);
      if (target < 0 || target >= order.length) return;
      event.preventDefault();
      move(id, target);
    });
    return item;
  }));
  if (focusId) list.querySelector(`[data-id="${focusId}"]:not(:disabled)`)?.focus();
}
function stop(announce = true) {
  generation++;
  timers.forEach(clearTimeout);
  timers = [];
  voices.forEach(node => {
    try { node.stop(); }
    catch (error) {
      // A scheduled voice may already have ended when the transport stops.
      if (error.name !== 'InvalidStateError') console.error('Unable to stop a take voice.', error);
    }
  });
  voices = [];
  if (bus) { bus.disconnect(); bus = undefined; }
  list.querySelectorAll('[aria-current]').forEach(item => item.removeAttribute('aria-current'));
  document.body.classList.remove('playing');
  nowPlaying.textContent = 'Transport stopped.';
  stopButton.disabled = true;
  if (announce) statusLine.textContent = 'Audio stopped. Your running order is unchanged.';
}
function move(id, target) {
  const index = order.indexOf(id);
  if (index < 0 || target < 0 || target >= order.length) return;
  stop(false);
  [order[index], order[target]] = [order[target], order[index]];
  render(id);
  statusLine.textContent = `Reel ${id} moved to position ${target + 1} of 4. Order: ${order.join(', ')}.`;
}
function tone(frequency, time, duration, gain, type = 'sine') {
  const oscillator = context.createOscillator();
  const envelope = context.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  envelope.gain.setValueAtTime(0, time);
  envelope.gain.linearRampToValueAtTime(gain, time + .012);
  envelope.gain.exponentialRampToValueAtTime(.0001, time + duration);
  oscillator.connect(envelope).connect(bus);
  oscillator.start(time);
  oscillator.stop(time + duration + .03);
  voices.push(oscillator);
}
function take(id, time) {
  tone(110, time, 3.4, .2);
  if (layers[id] >= 2) [0.8, 1.15].forEach(offset => tone(220, time + offset, .16, .7, 'triangle'));
  if (layers[id] >= 3) { tone(880, time + 1.9, .8, .5); tone(1320, time + 1.9, .65, .15); }
  if (layers[id] >= 4) [2.65, 2.86, 3.07].forEach(offset => tone(1800, time + offset, .08, .25, 'square'));
}
async function play(ids) {
  stop(false);
  const token = generation;
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) throw new Error('unavailable');
    if (!context || context.state === 'closed') context = new Audio();
    await context.resume();
    if (token !== generation) return;
    if (context.state !== 'running') throw new Error('blocked');
    bus = context.createGain();
    bus.gain.value = Number(volume.value) / 100;
    bus.connect(context.destination);
    const start = context.currentTime + .05;
    ids.forEach((id, index) => {
      take(id, start + index * 4);
      timers.push(setTimeout(() => {
        list.querySelectorAll('[aria-current]').forEach(item => item.removeAttribute('aria-current'));
        list.querySelector(`[data-reel="${id}"]`).setAttribute('aria-current', 'true');
        nowPlaying.textContent = `Playing Reel ${id} · ${index + 1} of ${ids.length}`;
      }, 50 + index * 4000));
    });
    document.body.classList.add('playing');
    stopButton.disabled = false;
    statusLine.textContent = ids.length === 1 ? `Playing Reel ${ids[0]}. Listen for the added cues.` : 'Playing your proposed order, with a short gap between reels.';
    timers.push(setTimeout(() => { stop(false); statusLine.textContent = 'Playback finished. Compare another reel or check your order.'; }, (ids.length - 1) * 4000 + 3700));
  } catch {
    stop(false);
    statusLine.textContent = 'Audio is unavailable. Open “Use written sound cues instead” to complete the same exercise.';
  }
}
list.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.play) { void play([button.dataset.play]); return; }
  const id = button.dataset.id;
  const index = order.indexOf(id);
  move(id, index + Number(button.dataset.move));
});
document.querySelector('#audition').addEventListener('click', () => { void play([...order]); });
stopButton.addEventListener('click', () => stop());
document.querySelector('#check').addEventListener('click', () => {
  stop(false);
  const correct = order.filter((id, index) => id === answer[index]).length;
  statusLine.textContent = correct === 4 ? 'Order restored: B → D → A → C. Hum, then knocks, then bell, then clicks. You found all four positions.' : `${correct} of 4 positions match. Find the hum-only take first, then follow the sounds added in each pass. Keep listening or open the written cues.`;
});
document.querySelector('#reset').addEventListener('click', () => {
  stop(false);
  order = [...initial];
  render();
  statusLine.textContent = 'Starting order restored: A, C, B, D. The written cues remain available below.';
});
volume.addEventListener('input', () => {
  document.querySelector('#level').textContent = `${volume.value}%`;
  if (bus) bus.gain.setTargetAtTime(Number(volume.value) / 100, context.currentTime, .03);
});
document.querySelector('#mode').addEventListener('click', event => {
  const light = document.documentElement.classList.toggle('light');
  event.currentTarget.setAttribute('aria-pressed', String(light));
  event.currentTarget.textContent = light ? 'Dark surface' : 'Light surface';
});
document.addEventListener('keydown', event => { if (event.key === 'Escape') stop(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
window.addEventListener('pagehide', () => { stop(false); void context?.close(); });
render();
