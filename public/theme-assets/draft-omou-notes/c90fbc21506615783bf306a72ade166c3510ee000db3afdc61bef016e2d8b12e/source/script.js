const dark = matchMedia('(prefers-color-scheme: dark)');
function setPaper() {
  document.body.dataset.mode = ['light', 'dark'].includes(new URLSearchParams(location.search).get('mode')) ? new URLSearchParams(location.search).get('mode') : (dark.matches ? 'dark' : 'light');
}
setPaper();
dark.addEventListener('change', setPaper);

const address = document.querySelector('#address');
const recipient = document.querySelector('#recipient');
const addressError = document.querySelector('#address-error');
const cancel = document.querySelector('#cancel');
const notebook = document.querySelector('#notebook');
const label = document.querySelector('#label');
const draft = document.querySelector('#draft');
const draftError = document.querySelector('#draft-error');
const letters = document.querySelector('#letters');
const notice = document.querySelector('#status');
const undo = document.querySelector('#undo');
let to = '';

function showNotebook() {
  address.hidden = true;
  notebook.hidden = false;
  label.textContent = to ? `To ${to}` : 'Unaddressed';
  draft.focus();
}

function clearAddressError() {
  recipient.removeAttribute('aria-invalid');
  addressError.textContent = '';
}
recipient.addEventListener('input', clearAddressError);
address.addEventListener('submit', event => {
  event.preventDefault();
  if (!recipient.validity.valid) {
    recipient.setAttribute('aria-invalid', 'true');
    addressError.textContent = 'Enter an address like name@example.com or leave it blank.';
    recipient.focus();
    return;
  }
  to = recipient.value;
  showNotebook();
});
document.querySelector('#edit').addEventListener('click', () => {
  address.hidden = false;
  cancel.hidden = false;
  notebook.hidden = true;
  document.querySelector('#open').textContent = 'Use address';
  recipient.focus();
});
cancel.addEventListener('click', () => {
  recipient.value = to;
  clearAddressError();
  showNotebook();
});

function updateDraft() {
  draft.removeAttribute('aria-invalid');
  draftError.textContent = '';
  document.querySelector('#length').textContent = `${draft.value.length} of ${draft.maxLength} characters`;
}
draft.addEventListener('input', updateDraft);
for (const starter of document.querySelectorAll('.starters button')) {
  starter.addEventListener('click', () => {
    const next = (draft.value ? `${draft.value}\n` : '') + starter.textContent + ' ';
    if (!address.hidden) address.requestSubmit();
    if (notebook.hidden) return;
    draft.focus();
    if (next.length > draft.maxLength) {
      draftError.textContent = 'There is too little room for this line. Keep your current note first.';
      return;
    }
    draft.value = next;
    updateDraft();
  });
}

function updateCount(message) {
  document.querySelector('#count').textContent = letters.childElementCount;
  document.querySelector('#empty').hidden = letters.childElementCount > 0;
  [...letters.children].forEach((item, index) => {
    item.querySelector('button').setAttribute('aria-label', `Remove note ${index + 1}`);
  });
  notice.textContent = message;
}

document.querySelector('#letter').addEventListener('submit', event => {
  event.preventDefault();
  const content = draft.value.trim();
  if (!content) {
    draft.setAttribute('aria-invalid', 'true');
    draftError.textContent = 'Write a few words before keeping this note.';
    draft.focus();
    return;
  }
  const item = document.createElement('li');
  const heading = document.createElement('strong');
  heading.textContent = label.textContent;
  const text = document.createElement('p');
  text.textContent = content;
  const remove = document.createElement('button');
  remove.className = 'text-button';
  remove.textContent = 'Remove';
  remove.addEventListener('click', () => {
    const position = [...letters.children].indexOf(item);
    item.remove();
    updateCount('Note removed.');
    undo.hidden = false;
    undo.onclick = () => {
      letters.insertBefore(item, letters.children[position] || null);
      undo.hidden = true;
      undo.onclick = null;
      updateCount('Note restored.');
      remove.focus();
    };
    undo.focus();
  });
  item.append(heading, text, remove);
  letters.append(item);
  draft.value = '';
  updateDraft();
  updateCount(`Note ${letters.childElementCount} kept on this page.`);
  draft.focus();
});
