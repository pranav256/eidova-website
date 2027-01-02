const get = id => document.getElementById(id);
const fields = [get('ink'),get('paper')];
const examples = [fields.map(field => field.value),['#8d95a0','#f1f2f5'],['#fdf9ec','#312b45']];
function luminance(hex) {
  const channels = hex.match(/../g).map(pair => {
    const v = parseInt(pair,16)/255;
    return v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4;
  });
  return channels[0]*.2126 + channels[1]*.7152 + channels[2]*.0722;
}
function read() {
  const colours = fields.map(field => {
    const code = field.value.replace(/^#/,'');
    const ok = /^[a-f0-9]{6}$/i.test(code);
    field.setAttribute('aria-invalid',!ok);
    return ok ? code : null;
  });
  const invalid = colours.includes(null);
  get('answer').classList.toggle('invalid',invalid);
  get('verdicts').hidden = get('sample').hidden = invalid;
  if (invalid) {
    get('ratio').textContent = 'Enter six digits for '+(!colours[0] ? 'ink' : 'paper')+'.';
    return;
  }
  get('sample').style.color = '#'+colours[0];
  get('sample').style.background = '#'+colours[1];
  const levels = colours.map(luminance);
  const ratio = (Math.max(...levels)+.05)/(Math.min(...levels)+.05);
  get('ratio').textContent = ratio.toFixed(2)+' to 1';
  get('small').textContent = ratio >= 4.5 ? 'Pass' : 'Fail';
  get('large').textContent = ratio >= 3 ? 'Pass' : 'Fail';
}
function setPair(pair) {
  fields.forEach((field,i) => field.value = pair[i]);
  read();
}
fields.forEach(field => field.oninput = read);
get('swap').onclick = () => setPair(fields.map(field => field.value).reverse());
document.querySelectorAll('#examples button').forEach((button,i) => button.onclick = () => setPair(examples[i]));
read();
