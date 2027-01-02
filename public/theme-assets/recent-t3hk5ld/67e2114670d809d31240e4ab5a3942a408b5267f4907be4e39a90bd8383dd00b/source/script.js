const height = document.querySelector('#height');
const turn = document.querySelector('#turn');
const poems = [...document.querySelectorAll('article')];
const choices = [...document.querySelectorAll('nav button')];
const stages = ['Full text', 'First ebb', 'Half tide', 'Last ebb', 'Low water'];
for (const line of document.querySelectorAll('article p')) {
  let word = 0;
  for (const node of [...line.childNodes]) {
    if (node.nodeType !== Node.TEXT_NODE) continue;
    node.replaceWith(...node.textContent.split(/(\s+)/).map(part => {
      if (!part.trim()) return part;
      const span = document.createElement('span');
      span.dataset.ebb = (word++ * 3 + 2) % 4 + 1;
      span.textContent = part;
      return span;
    }));
  }
}

function retreat() {
  const step = Number(height.value);
  for (const word of document.querySelectorAll('[data-ebb]')) {
    const gone = Number(word.dataset.ebb) <= step;
    word.classList.toggle('gone', gone);
    word.setAttribute('aria-hidden', String(gone));
  }
  document.querySelector('#sea').setAttribute('transform', `translate(0 ${step * 9})`);
  const poem = poems.find(item => !item.hidden);
  const short = [...poem.querySelectorAll('i')].map(word => word.textContent).join(' ');
  document.querySelector('#state').value = step === 4 ? short : stages[step];
  height.setAttribute('aria-valuetext', stages[step]);
  turn.textContent = step === 4 ? 'Restore full text' : 'Reveal shorter poem';
}

choices.forEach((button, index) => button.addEventListener('click', () => {
  choices.forEach((choice, i) => {
    choice.setAttribute('aria-pressed', String(i === index));
    poems[i].hidden = i !== index;
  });
  retreat();
}));
height.addEventListener('input', retreat);
turn.addEventListener('click', () => {
  height.value = height.value === '4' ? 0 : 4;
  retreat();
});
retreat();
