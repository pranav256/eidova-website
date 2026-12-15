(() => {
  'use strict';
  const sessions = {
    'january-17': 'Sunday 17 January 2027, 10 am–1 pm · The old school hall',
    'january-31': 'Sunday 31 January 2027, 11 am–2 pm · The library making room',
    'february-14': 'Sunday 14 February 2027, 10 am–1 pm · The old school hall',
  };
  const storageKey = 'sunday-repair-club-card-v1';
  const form = document.getElementById('repair-card-form');
  const sessionField = document.getElementById('card-session');
  const objectField = document.getElementById('object-name');
  const storyField = document.getElementById('object-story');
  const status = document.getElementById('form-status');
  const selected = document.getElementById('selected-workshop');
  const output = document.getElementById('card-output');
  const card = document.getElementById('prepared-card');
  const copyStatus = document.getElementById('copy-status');
  const choices = [...document.querySelectorAll('[data-session-choice]')];

  function selectSession(value) {
    sessionField.value = Object.hasOwn(sessions, value) ? value : '';
    choices.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.sessionChoice === sessionField.value)));
    selected.textContent = sessionField.value ? 'Your repair card: ' + sessions[sessionField.value] : 'Choose a workshop above, or select one in the form.';
    card.hidden = true;
    copyStatus.textContent = '';
  }
  choices.forEach(button => button.addEventListener('click', () => {
    selectSession(button.dataset.sessionChoice);
    document.getElementById('repair-card').scrollIntoView({ block: 'start' });
    objectField.focus({ preventScroll: true });
    status.textContent = 'Workshop selected. Tell us about your object to make a card.';
  }));
  sessionField.addEventListener('change', () => selectSession(sessionField.value));
  document.querySelectorAll('[name="repair-kind"]').forEach(input => input.addEventListener('change', () => {
    let count = 0;
    document.querySelectorAll('[data-session]').forEach(session => {
      const visible = input.value === 'all' || session.dataset.kinds.split(' ').includes(input.value);
      session.hidden = !visible;
      if (visible) count++;
    });
    document.getElementById('workshop-count').textContent = count + (count === 1 ? ' workshop matches.' : ' workshops match.');
  }));
  for (const field of [objectField, storyField]) field.addEventListener('input', () => {
    field.setCustomValidity('');
    card.hidden = true;
    copyStatus.textContent = '';
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    objectField.setCustomValidity(objectField.value.trim() ? '' : 'Add the object you want to bring.');
    storyField.setCustomValidity(storyField.value.trim() ? '' : 'Add a short note about what happened.');
    if (!form.reportValidity()) return;
    output.value = 'SUNDAY REPAIR CLUB\n\n' + sessions[sessionField.value] + '\n\nMy object: ' + objectField.value.trim() + '\n\nIts story: ' + storyField.value.trim()
      + '\n\nBring the object, its loose parts, and any useful cables.\nPreparation card only. No place has been booked.';
    card.hidden = false;
    status.textContent = 'Your card is ready below. Nothing has been sent.';
    document.getElementById('prepared-title').focus();
  });
  document.getElementById('edit-card').addEventListener('click', () => { card.hidden = true; objectField.focus(); });
  document.getElementById('copy-card').addEventListener('click', async () => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(output.value);
      copyStatus.textContent = 'Repair card copied.';
    } catch {
      output.focus(); output.select();
      copyStatus.textContent = 'The browser could not copy automatically. The card is selected; use your usual Copy command.';
    }
  });
  document.getElementById('save-draft').addEventListener('click', () => {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ session: sessionField.value, object: objectField.value, story: storyField.value }));
      status.textContent = 'Draft kept in this browser. You can clear it at the foot of the page.';
    } catch { status.textContent = 'This browser cannot keep a draft. Your words are still here; make a card and copy it before leaving.'; }
  });
  document.getElementById('clear-draft').addEventListener('click', () => {
    const draftStatus = document.getElementById('draft-status');
    try { localStorage.removeItem(storageKey); draftStatus.textContent = 'The saved draft was removed. Your current form stays here.'; }
    catch { draftStatus.textContent = 'This browser does not allow access to saved drafts. Your current form stays here.'; }
  });
  let stored;
  try { stored = localStorage.getItem(storageKey); }
  catch {
    status.textContent = 'This browser does not allow access to saved drafts. You can still make a card and copy it before leaving.';
    return;
  }
  try {
    if (stored !== null) {
      const draft = JSON.parse(stored);
      if (!draft || typeof draft !== 'object' || Array.isArray(draft)) {
        status.textContent = 'No usable saved draft was found. The stored data was left unchanged.';
      } else {
        const validSession = Object.hasOwn(draft, 'session') && typeof draft.session === 'string' && Object.hasOwn(sessions, draft.session);
        const validObject = Object.hasOwn(draft, 'object') && typeof draft.object === 'string' && draft.object.trim().length > 0;
        const validStory = Object.hasOwn(draft, 'story') && typeof draft.story === 'string' && draft.story.trim().length > 0;
        if (validSession) selectSession(draft.session);
        if (validObject) objectField.value = draft.object.slice(0, 80);
        if (validStory) storyField.value = draft.story.slice(0, 360);
        if (validSession && validObject && validStory) status.textContent = 'Your saved draft is back. Nothing has been sent.';
        else if (validSession || validObject || validStory) status.textContent = 'Some saved details were restored. Check the workshop and card details before continuing.';
        else status.textContent = 'No usable saved draft was found. The stored data was left unchanged.';
      }
    }
  } catch { status.textContent = 'A saved draft could not be read. The stored data was left unchanged.'; }
})();
