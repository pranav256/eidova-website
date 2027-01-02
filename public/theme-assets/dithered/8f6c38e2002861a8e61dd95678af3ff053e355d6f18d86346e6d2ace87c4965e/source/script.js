(() => {
  'use strict';
  const root = document.documentElement;
  const appearance = document.querySelector('#appearance-toggle');
  let storageAvailable = (() => {
    const key = `artulo-storage-probe-${Date.now()}-${Math.random()}`;
    try { localStorage.setItem(key, '1'); localStorage.removeItem(key); return true; }
    catch { try { localStorage.removeItem(key); } catch { /* Opaque previews cannot access local storage. */ } return false; }
  })();
  const readStored = key => { try { return localStorage.getItem(key); } catch { storageAvailable = false; return null; } };
  const store = (key, value) => { try { localStorage.setItem(key, value); storageAvailable = true; return true; } catch { storageAvailable = false; return false; } };
  const appearanceKey = 'artulo-dithered-appearance-v1';
  const savedAppearance = readStored(appearanceKey);
  if (savedAppearance === 'light' || savedAppearance === 'dark') root.dataset.appearance = savedAppearance;
  const darkPaper = () => root.dataset.appearance === 'dark' || (root.dataset.appearance !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
  const labelAppearance = () => { appearance.textContent = darkPaper() ? 'Use light paper' : 'Use dark paper'; };
  labelAppearance();
  appearance.hidden = false;
  appearance.addEventListener('click', () => {
    root.dataset.appearance = darkPaper() ? 'light' : 'dark';
    store(appearanceKey, root.dataset.appearance);
    labelAppearance();
  });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', labelAppearance);

  const search = document.querySelector('#query');
  const habitat = document.querySelector('#habitat');
  const month = document.querySelector('#month');
  const records = [...document.querySelectorAll('.record')];
  const count = document.querySelector('#result-count');
  const empty = document.querySelector('#empty-results');
  const params = new URLSearchParams(location.search);
  search.value = (params.get('q') || '').slice(0, 160);
  for (const [control, name] of [[habitat, 'habitat'], [month, 'month']]) {
    const value = params.get(name);
    if ([...control.options].some(option => option.value === value)) control.value = value;
  }
  function updateUrl() {
    const url = new URL(location.href);
    for (const [name, value] of [['q', search.value.trim()], ['habitat', habitat.value], ['month', month.value]]) {
      if (value && value !== 'all') url.searchParams.set(name, value);
      else url.searchParams.delete(name);
    }
    try { history.replaceState(null, '', url); } catch { /* Filtering still works in opaque previews. */ }
  }
  function filter(sync = true) {
    const query = search.value.trim().toLocaleLowerCase();
    let visible = 0;
    for (const record of records) {
      const matches = (!query || record.textContent.toLocaleLowerCase().includes(query))
        && (habitat.value === 'all' || habitat.value === record.dataset.habitat)
        && (month.value === 'all' || record.dataset.date.startsWith(month.value));
      record.hidden = !matches;
      if (matches) visible++;
    }
    count.textContent = `${visible} of ${records.length} sample observations`;
    empty.hidden = visible !== 0;
    if (sync) updateUrl();
  }
  function clearFilters() { search.value = ''; habitat.value = 'all'; month.value = 'all'; filter(); }
  search.addEventListener('input', () => filter());
  habitat.addEventListener('change', () => filter());
  month.addEventListener('change', () => filter());
  document.querySelector('#archive-search').addEventListener('submit', event => { event.preventDefault(); filter(); });
  document.querySelectorAll('#clear-filters,[data-clear-filters]').forEach(button => button.addEventListener('click', () => { clearFilters(); search.focus(); }));
  document.querySelector('#archive-controls').disabled = false;
  filter(false);
  function openLinkedRecord() {
    const id = location.hash.slice(1);
    const record = records.find(item => item.id === id);
    if (!record) return;
    if (record.hidden) clearFilters();
    record.open = true;
    requestAnimationFrame(() => record.scrollIntoView({ block: 'start', behavior: 'auto' }));
  }
  addEventListener('hashchange', openLinkedRecord);
  openLinkedRecord();

  const form = document.querySelector('#note-form');
  const fields = document.querySelector('#note-fields');
  const status = document.querySelector('#draft-status');
  const draftKey = 'artulo-dithered-field-note-v1';
  const controls = { date: form.elements.date, habitat: form.elements.habitat, place: form.elements.place, observation: form.elements.observation };
  const values = () => Object.fromEntries(Object.entries(controls).map(([name, input]) => [name, input.value]));
  const confirmation = document.createElement('div');
  confirmation.className = 'draft-confirm';
  confirmation.hidden = true;
  confirmation.setAttribute('role', 'group');
  confirmation.setAttribute('aria-labelledby', 'draft-confirm-label');
  const confirmationLabel = document.createElement('p');
  confirmationLabel.id = 'draft-confirm-label';
  const confirmButton = document.createElement('button');
  confirmButton.type = 'button';
  confirmButton.className = 'quiet-button';
  const cancelButton = document.createElement('button');
  cancelButton.type = 'button';
  cancelButton.className = 'quiet-button';
  cancelButton.textContent = 'Keep my draft';
  confirmation.append(confirmationLabel, confirmButton, cancelButton);
  form.insertBefore(confirmation, status);
  let pendingChange = null;
  let previousFocus = null;
  function confirmDraftChange(message, label, trigger, action) {
    if (!Object.values(values()).some(value => value.trim())) { action(); return; }
    pendingChange = action;
    previousFocus = trigger;
    confirmationLabel.textContent = message;
    confirmButton.textContent = label;
    confirmation.hidden = false;
    confirmButton.focus();
  }
  function cancelDraftChange() {
    confirmation.hidden = true;
    pendingChange = null;
    previousFocus?.focus();
  }
  cancelButton.addEventListener('click', cancelDraftChange);
  confirmation.addEventListener('keydown', event => { if (event.key === 'Escape') { event.preventDefault(); cancelDraftChange(); } });
  confirmButton.addEventListener('click', () => {
    const action = pendingChange;
    pendingChange = null;
    confirmation.hidden = true;
    action?.();
  });
  let localDraft = false;
  let draftRestoreMessage = '';
  const storedDraft = readStored(draftKey);
  if (storedDraft !== null) {
    try {
      const draft = JSON.parse(storedDraft);
      const names = Object.keys(controls);
      if (!draft || typeof draft !== 'object' || Array.isArray(draft) || !names.every(name => Object.hasOwn(draft, name) && typeof draft[name] === 'string')) {
        draftRestoreMessage = 'Saved draft has an unsupported format. The stored data was left unchanged; you can still write and download a new note.';
      } else {
        for (const [name, input] of Object.entries(controls)) {
          input.value = draft[name].slice(0, name === 'observation' ? 1600 : name === 'place' ? 100 : 20);
        }
        if (names.some(name => draft[name].trim().length > 0)) localDraft = true;
        else draftRestoreMessage = 'No usable saved field values were found. The stored data was left unchanged; you can still write and download a new note.';
      }
    } catch { draftRestoreMessage = 'Previous draft could not be read. The stored data was left unchanged; you can still download a new note.'; }
  }
  function saveDraft() {
    const saved = store(draftKey, JSON.stringify(values()));
    localDraft = saved;
    status.textContent = saved ? 'Draft kept in this browser. Nothing has been sent.' : 'Storage unavailable. Download your note before leaving or reloading.';
  }
  function handleEdit(event) {
    if (event.target === controls.place || event.target === controls.observation) event.target.setCustomValidity('');
    saveDraft();
  }
  function clearNoteValidation() {
    controls.place.setCustomValidity('');
    controls.observation.setCustomValidity('');
  }
  form.addEventListener('input', handleEdit);
  form.addEventListener('change', handleEdit);
  form.addEventListener('reset', clearNoteValidation);
  form.addEventListener('submit', event => {
    event.preventDefault();
    controls.place.setCustomValidity(controls.place.value.trim() ? '' : 'Enter a vantage point with at least one non-space character.');
    controls.observation.setCustomValidity(controls.observation.value.trim().length >= 12 ? '' : 'Enter at least 12 observation characters after trimming leading and trailing spaces.');
    if (!form.reportValidity()) return;
    const note = values();
    const text = ['Low Tide | Private field note', '', `Date: ${note.date}`, `Habitat: ${note.habitat}`, `Vantage point: ${note.place.trim()}`, '', 'Observation', note.observation.trim(), '', 'Prepared locally in the Low Tide demonstration. Nothing was submitted to an archive.', 'Any copied showcase observation is fictional sample material.', ''].join('\n');
    let url;
    try {
      url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `low-tide-field-note-${note.date}.txt`;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      status.textContent = localDraft
        ? 'Download prepared. Nothing was sent; your draft is saved in this browser.'
        : storageAvailable
          ? 'Note prepared for download. Nothing was sent; this draft is not saved.'
          : 'Download prepared. Nothing was sent; the unsaved note stays here until reload.';
    } catch {
      if (url) URL.revokeObjectURL(url);
      status.textContent = 'Download failed. Your text is still here. Copy it or use the blank sheet.';
    }
  });
  document.querySelector('#clear-draft').addEventListener('click', event => {
    confirmDraftChange('Clear the current field note? Download it first to keep a copy.', 'Clear draft', event.currentTarget, () => {
      let removed = false;
      try { localStorage.removeItem(draftKey); removed = true; } catch { /* Keep clearing available when browser storage refuses deletion. */ }
      form.reset();
      localDraft = false;
      status.textContent = removed
        ? 'The visible draft is clear. Previously downloaded files are kept.'
        : 'The editor is clear. If a saved note remains in this browser, it may return on reload. Try clearing it again when storage is available.';
      controls.date.focus();
    });
  });
  for (const button of document.querySelectorAll('[data-use-record]')) {
    button.hidden = false;
    button.addEventListener('click', event => {
      confirmDraftChange('Replace this draft with a sample habitat? Download it first to keep a copy.', 'Replace the current draft', event.currentTarget, () => {
        const record = button.closest('.record');
        controls.date.value = record.dataset.date;
        controls.habitat.value = record.querySelector('.record-meta').textContent;
        controls.place.value = record.querySelector('summary strong').textContent;
        controls.observation.value = 'Follow-up to a fictional sample observation.\n\nMy observation: ';
        clearNoteValidation();
        saveDraft();
        location.hash = 'field-note';
        controls.observation.focus({ preventScroll: true });
      });
    });
  }
  fields.disabled = false;
  document.querySelector('#note-intro').textContent = 'Download a text copy. Nothing is submitted.';
  form.hidden = false;
  status.textContent = draftRestoreMessage || (localDraft
    ? 'Previous draft restored from this browser. Nothing has been sent.'
    : storageAvailable
      ? 'Drafts stay in this browser.'
      : 'Storage unavailable. Download your note before leaving or reloading.');
})();
