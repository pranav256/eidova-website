const form = document.querySelector('#assessment');
const heading = document.querySelector('#finding-title');
const feedback = document.querySelector('#feedback');
const download = document.querySelector('#download');

function assess(leaf, action) {
  if (leaf !== 'B3') return { title: 'Follow the stub, not the number alone', note: 'B2 survives before the stub; B6 survives as its conjugate. The lost position between B2 and B4 is B3. Review the torn stub and the paper sequence, then try again.', supported: false };
  if (action !== 'record') return { title: 'The position is supported. The action is not.', note: action === 'rewrite' ? 'The catchword establishes a break, but not the missing passage. Composing replacement text would turn a documented loss into an invention. Record the gap without supplying words.' : 'B6 is surviving evidence, not an imbalance to remove. Its connection to the stub helps establish the missing leaf. Preserve it and document B3 as absent.', supported: false };
  return { title: 'A defensible record of loss', note: 'Gathering B lacks leaf B3, conjugate with surviving B6. A stub remains after B2; the broken catchword sequence supports textual loss. Confidence in position: high within this teaching case. Missing wording and any treatment remain unresolved.', supported: true };
}

form.addEventListener('submit', event => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  const data = new FormData(form);
  const result = assess(data.get('leaf'), data.get('action'));
  heading.textContent = result.title;
  feedback.textContent = result.note;
  download.hidden = !result.supported;
  if (result.supported) download.href = 'data:text/plain;charset=utf-8,' + encodeURIComponent(`Quire — fictional teaching case Q/017\n${result.title}\n${result.note}\nNo examination of a real object or conservation treatment is implied.`);
});
form.addEventListener('reset', () => {
  heading.textContent = 'An open question';
  feedback.textContent = 'Read the observations and test a reconstruction. Your choices stay in this tab; nothing is sent.';
  download.hidden = true;
  download.removeAttribute('href');
});
form.addEventListener('change', () => {
  download.hidden = true;
  heading.textContent = 'Reconstruction changed';
  feedback.textContent = 'Test these choices to update your case note.';
});
form.hidden = false;
