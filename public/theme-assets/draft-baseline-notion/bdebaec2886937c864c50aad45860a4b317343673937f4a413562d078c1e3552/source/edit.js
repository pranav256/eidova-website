const notice = document.querySelector('#notice');
const phrases = [...notice.querySelectorAll('button')];
const original = notice.textContent;
const words = text => text.trim().split(/\s+/).length;
const reset = document.querySelector('#reset');
document.querySelector('#before').textContent = original;

function report() {
  const revised = notice.textContent;
  const count = phrases.filter(button => button.getAttribute('aria-pressed') === 'true').length;
  document.querySelector('#after').textContent = revised;
  document.querySelector('#result').value = `${count} of ${phrases.length} edits · ${words(revised)} words (was ${words(original)})`;
  reset.disabled = count === 0;
}

for (const phrase of phrases) {
  const initial = phrase.textContent;
  phrase.setAttribute('aria-pressed', 'false');
  phrase.addEventListener('click', () => {
    const apply = phrase.textContent === initial;
    phrase.textContent = apply ? phrase.dataset.revision : initial;
    phrase.setAttribute('aria-pressed', String(apply));
    report();
  });
}
reset.addEventListener('click', () => {
  for (const phrase of phrases) if (phrase.getAttribute('aria-pressed') === 'true') phrase.click();
  phrases[0].focus();
});
report();
