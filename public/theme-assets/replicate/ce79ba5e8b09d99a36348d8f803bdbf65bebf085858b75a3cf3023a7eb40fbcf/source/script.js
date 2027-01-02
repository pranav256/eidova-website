const preference = matchMedia('(prefers-color-scheme: dark)');
function applyMode() {
  const mode = new URLSearchParams(location.search).get('mode');
  document.documentElement.dataset.mode = ['dark', 'light'].includes(mode) ? mode : preference.matches ? 'dark' : 'light';
}
preference.addEventListener('change', applyMode);
applyMode();

const examples = ['0000111111000011','0101010101010101','0000000000000000'];
const editor = document.querySelector('#bits');
const code = document.querySelector('#code');
const statusLine = document.querySelector('[role=status]');
const diagram = document.querySelector('#diagram');
let bits = [...examples[0]];
function draw(message = '') {
  const runs = bits.join('').match(/0+|1+/g);
  code.value = runs.map(run => run.length+'x'+run[0]).join(' ');
  diagram.replaceChildren();
  for (const run of runs) {
    const block = document.createElement('span');
    block.style.flex = run.length;
    block.textContent = run.length;
    diagram.append(block);
  }
  document.querySelector('#count').textContent = runs.length+(runs.length===1?' run':' runs')+' in 16 bits';
  bits.forEach((bit,i) => {
    const key = editor.children[i];
    key.textContent = bit;
    key.setAttribute('aria-pressed',String(bit==='1'));
    key.setAttribute('aria-label','Bit '+(i+1)+', value '+bit);
  });
  statusLine.textContent = message;
}
bits.forEach((_,i) => {
  const key = document.createElement('button');
  key.dataset.number = String(i+1).padStart(2,'0');
  key.onclick = () => {bits[i]=bits[i]==='1'?'0':'1'; draw();};
  editor.append(key);
});
document.querySelectorAll('.samples button').forEach((button,i) => {
  button.onclick = () => {bits=[...examples[i]]; draw();};
});
document.querySelector('form').onsubmit = event => {
  event.preventDefault();
  const pairs = code.value.trim().split(/\s+/).map(s => /^([1-9]|1[0-6])[x×]([01])$/i.exec(s));
  if (pairs.some(pair => !pair)) {
    statusLine.textContent = 'Use pairs like 4x0 or 12x1. The bits above are unchanged.';
    return;
  }
  const result = pairs.map(([,count,bit]) => bit.repeat(Number(count))).join('');
  if (result.length !== 16) {
    statusLine.textContent = 'The counts add up to '+result.length+'. They need to total 16.';
    return;
  }
  bits = [...result];
  draw('Decoded 16 bits. Neighbouring runs of the same value are combined.');
};
draw();
