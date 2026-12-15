const get = id => document.getElementById(id);
const notes = [
  'The shutter rolls up over the first frame. Keep the low rumble under the driver’s entrance.',
  'Two hard clicks, then a pause. The second click lands just as the ticket changes hands.',
  'Close rain fills the window shot. Removing this cue moves straight from the aisle to the bridge.',
  'Wheel noise opens into a soft metallic whistle. Let it run until the river drops out of sight.',
  'A coat brushes the microphone on the left. The carriage falls quiet once the doors shut.',
  'The motor winds down in three steps. Hold the last empty frame until the hum disappears.'
];
const timecode = seconds => [Math.floor(seconds / 60),seconds % 60].map(n => String(n).padStart(2,'0')).join(':');
let selected = 0;
let total = 0;
const cues = [...document.querySelectorAll('#cues li')].map((row,i) => {
  const title = row.querySelector('button');
  const length = Number(row.querySelector('time').textContent.split(':')[1]);
  const start = total;
  total += length;
  const clip = document.createElement('button');
  clip.textContent = i + 1;
  clip.style.flexGrow = length;
  clip.setAttribute('aria-label',`${i+1} ${title.textContent}`);
  const wave = document.createElementNS('http://www.w3.org/2000/svg','svg');
  wave.setAttribute('viewBox',`0 0 ${length * 6} 100`);
  wave.setAttribute('preserveAspectRatio','none');
  wave.setAttribute('aria-hidden','true');
  const bars = document.createElementNS(wave.namespaceURI,'path');
  let shape = '';
  for (let j = 0; j < length * 2; j++) {
    const amplitude = 3 + 42 * Math.abs(Math.sin((j+i*4) * .17) * Math.cos(j * (i+1) * 1.3));
    shape += `M${3*j+1} ${50-amplitude}v${2*amplitude}`;
  }
  bars.setAttribute('d',shape);
  wave.append(bars);
  clip.append(wave);
  get('timeline').append(clip);
  const state = document.createElement('span');
  row.append(state);
  title.onclick = clip.onclick = () => { selected = i; update(); };
  return {title,clip,state,start,length,cut:false};
});

function update() {
  get('list').replaceChildren();
  let elapsed = 0;
  for (const [i,cue] of cues.entries()) {
    for (const button of [cue.clip,cue.title]) {
      button.setAttribute('aria-pressed',String(i === selected));
      button.dataset.cut = cue.cut;
    }
    cue.state.textContent = cue.cut ? 'Cut' : 'Kept';
    if (!cue.cut) {
      const entry = document.createElement('li');
      entry.textContent = `${timecode(elapsed)}  ${cue.title.textContent}`;
      get('list').append(entry);
      elapsed += cue.length;
    }
  }
  const current = cues[selected];
  get('cue').textContent = current.title.textContent;
  get('note').textContent = notes[selected];
  get('source').textContent = `Cue ${selected+1} / ${timecode(current.start)} to ${timecode(current.start+current.length)}`;
  get('cut').textContent = current.cut ? 'Restore this cue' : 'Cut this cue';
  get('duration').textContent = timecode(elapsed);
  get('removed').textContent = timecode(total-elapsed);
  get('restore').disabled = elapsed === total;
  get('summary').textContent = elapsed ? `Keeping ${get('list').childElementCount} of ${cues.length} cues in source order.` : 'Every cue has been cut. Restore a cue to begin a new sequence.';
  document.querySelector('details').hidden = elapsed === 0;
}
get('cut').onclick = () => { cues[selected].cut = !cues[selected].cut; update(); };
get('restore').onclick = () => {
  cues.forEach(cue => cue.cut = false);
  update();
  cues[selected].title.focus();
};
update();
