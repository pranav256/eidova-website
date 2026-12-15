const get = id => document.getElementById(id);
const letters = [...document.querySelectorAll('#letters button')];
const cuts = [get('upper'),get('lower')];
let settings;
let letter;
function draw() {
  const links = settings[letter];
  const attached = links.filter(Boolean).length;
  get('prompt').textContent = !get('reset').hidden ? 'Compare the cut sheet with the blue print.' : letter==='B' ? 'Try the lower bridge on B.' : 'Try the centre bridge on '+letter+'.';
  letters.forEach(button => button.setAttribute('aria-pressed',button.textContent===letter));
  get('upper').textContent = letter==='B' ? 'Upper bridge' : 'Centre bridge';
  cuts.forEach((button,i) => {
    button.hidden = i>=links.length;
    button.setAttribute('aria-pressed',Boolean(links[i]));
  });
  document.querySelectorAll('[data-letter]').forEach(form => {
    const active = form.dataset.letter===letter;
    form.toggleAttribute('hidden',!active);
    if (!active) return;
    form.querySelectorAll('[data-part]').forEach((part,i) => {
      part.dataset.attached = links[i];
      part.querySelector('.link').toggleAttribute('hidden',!links[i]);
      part.querySelector('.inside').toggleAttribute('hidden',!links[i] && !!part.closest('.proof'));
    });
  });
  get('count').textContent = attached+' of '+links.length+' attached';
  get('result').textContent = attached===links.length ? 'The stencil holds together.' : letter!=='B' ? 'The centre falls out.' : !attached ? 'Both centres fall out.' : links[0] ? 'The lower centre falls out.' : 'The upper centre falls out.';
}
letters.forEach(button => button.onclick = () => {
  letter = button.textContent;
  draw();
});
cuts.forEach((button,i) => button.onclick = () => {
  settings[letter][i] = !settings[letter][i];
  get('reset').hidden = false;
  draw();
});
function reset() {
  settings = {O:[false],A:[false],B:[true,false]};
  letter = 'B';
  get('reset').hidden = true;
  draw();
}
get('reset').onclick = () => {
  reset();
  get('lower').focus();
};
reset();
