const get = id => document.getElementById(id);
const scheme = matchMedia('(prefers-color-scheme: dark)');
function appearance() { document.documentElement.dataset.mode = ['light', 'dark'].includes(new URLSearchParams(location.search).get('mode')) ? new URLSearchParams(location.search).get('mode') : (scheme.matches ? 'dark' : 'light'); }
scheme.addEventListener('change',appearance);
appearance();

const buttons = [...get('tones').children];
const notes = [
  'The bright upper tones fade quickly. The deeper hum stays a little longer.',
  'The lowest tone rings an octave below the prime. It has the longest decay in this model.',
  'Use the prime as a reference. Its wave repeats 220 times a second.',
  'A minor third above the prime gives this bell its slightly mournful colour.',
  'This tone lies a perfect fifth above the prime. Listen for a bright edge just after the strike.',
  'At twice the prime frequency, the nominal adds a brief high ring.'
];
const partials = buttons.slice(1).map((button,i)=>({
  hz: parseInt(button.querySelector('span').textContent,10),
  seconds: [3,2.5,2,1.6,1.3][i],
  level: [.075,.085,.05,.035,.06][i]
}));
let selected;
let audio;
let voices = [];
let starting = false;

function stop() {
  for (const voice of voices) {
    voice.onended = null;
    voice.stop();
  }
  voices = [];
  get('stop').disabled = true;
  get('status').textContent = 'Stopped. Strike again to listen.';
}
function choose(index) {
  if (voices.length) stop();
  buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)));
  selected = index ? [partials[index-1]] : partials;
  get('name').textContent = index ? `${buttons[index].firstChild.data} · ${selected[0].hz} Hz` : 'The full ring';
  get('explain').textContent = notes[index];
  get('strike').textContent = index ? 'Play '+buttons[index].firstChild.data.toLowerCase() : 'Strike bell';
  const points = [];
  for (let x=0; x<=600; x++) {
    const time = x*.03/600;
    let sample = 0;
    for (const {hz,level,seconds} of selected) {
      const envelope = time < .004 ? level*time/.004 : level*(.0001/level)**((time-.004)/(seconds-.004));
      sample += envelope*Math.sin(2*Math.PI*hz*time);
    }
    points.push(`${x} ${(70-sample*(index?705:200)).toFixed(2)}`);
  }
  get('trace').setAttribute('d','M'+points.join('L'));
  get('sound').replaceChildren();
  for (const {hz} of selected) {
    for (const side of [-1,1]) {
      const wave = document.createElementNS(get('sound').namespaceURI,'path');
      wave.setAttribute('d',`M${310+side*(157+hz/4)} 160q${side*54} 70 0 150`);
      get('sound').append(wave);
    }
  }
}
buttons.forEach((button,i)=>{ button.onclick = ()=>choose(i); });
get('stop').onclick = () => { stop(); get('strike').focus(); };
get('strike').onclick = async () => {
  if (starting) return;
  starting = true;
  try {
    if (voices.length) stop();
    audio ??= new AudioContext();
    await audio.resume();
    const now = audio.currentTime;
    for (const {hz,seconds,level} of selected) {
      const tone = audio.createOscillator();
      const gain = audio.createGain();
      tone.frequency.value = hz;
      gain.gain.setValueAtTime(0,now);
      gain.gain.linearRampToValueAtTime(level,now+.004);
      gain.gain.exponentialRampToValueAtTime(.0001,now+seconds);
      tone.connect(gain).connect(audio.destination);
      tone.onended = () => {
        voices = voices.filter(v=>v!==tone);
        if (!voices.length) {
          if (document.activeElement === get('stop')) get('strike').focus();
          get('stop').disabled = true;
          get('status').textContent = 'Ring complete. Pick a tone to compare.';
        }
      };
      tone.start(now);
      tone.stop(now+seconds);
      voices.push(tone);
    }
    get('status').textContent = 'Playing '+get('name').textContent.toLowerCase()+'.';
    get('stop').disabled = false;
  } catch {
    stop();
    get('status').textContent = 'Sound is unavailable. You can still compare the waves below.';
  } finally {
    starting = false;
  }
};
choose(0);
