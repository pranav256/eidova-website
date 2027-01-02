(() => {
  const publications = [...document.querySelectorAll('[data-book]')];
  const books = new Map(publications.map(node => [node.dataset.book, {
    id: node.dataset.book,
    title: node.dataset.title,
    author: node.dataset.author,
    subject: node.dataset.subject,
    element: node,
  }]));
  const deskKey = 'common-measure-reading-desk-v1';
  const modeKey = 'common-measure-appearance-v1';
  const message = document.getElementById('desk-message');
  let saved = [];
  let storageAvailable = true;
  let incompleteDesk = false;

  try {
    const record = localStorage.getItem(deskKey);
    const value = JSON.parse(record === null ? '[]' : record);
    if (Array.isArray(value)) {
      saved = [...new Set(value.filter(id => books.has(id)))];
      incompleteDesk = value.some(id => !books.has(id));
    } else storageAvailable = false;
  } catch {
    storageAvailable = false;
  }

  function renderDesk(announcement) {
    document.getElementById('desk-count').textContent = String(saved.length);
    for (const button of document.querySelectorAll('[data-save]')) {
      const selected = saved.includes(button.dataset.save);
      button.hidden = false;
      button.setAttribute('aria-pressed', String(selected));
      button.textContent = selected ? 'Remove from reading desk' : 'Add to reading desk';
    }
    const list = document.getElementById('desk-list');
    list.replaceChildren(...saved.map(id => {
      const book = books.get(id);
      const item = document.createElement('li');
      const description = document.createElement('div');
      const link = document.createElement('a');
      link.href = '#book-' + id;
      link.textContent = book.title;
      link.addEventListener('click', () => {
        resetFilters();
        book.element.querySelector('details').open = true;
      });
      const author = document.createElement('p');
      author.textContent = book.author;
      description.append(link, author);
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.textContent = 'Remove';
      remove.setAttribute('aria-label', 'Remove ' + book.title + ' from reading desk');
      remove.addEventListener('click', () => {
        saved = saved.filter(value => value !== id);
        persist();
        renderDesk(book.title + ' removed');
        const next = document.querySelector('#desk-list button') || document.getElementById('desk-title');
        next.tabIndex = next.tagName === 'BUTTON' ? 0 : -1;
        next.focus({ preventScroll: true });
      });
      item.append(description, remove);
      return item;
    }));
    const empty = saved.length === 0;
    document.getElementById('desk-actions').hidden = false;
    document.getElementById('clear-desk').disabled = empty && storageAvailable && !incompleteDesk;
    const download = document.getElementById('export-desk');
    download.hidden = empty;
    const lines = ['Common Measure — Reading list', 'Fictional publications. Kept locally; nothing was ordered or sent.', '', ...saved.map(id => books.get(id).title + ' — ' + books.get(id).author)];
    download.href = 'data:text/plain;charset=utf-8,' + encodeURIComponent(lines.join('\n') + '\n');
    const status = empty ? 'Your reading desk is empty. Add a publication from the shelf above.' : saved.length + (saved.length === 1 ? ' publication is' : ' publications are') + ' on your reading desk.';
    message.textContent = (announcement ? announcement + (storageAvailable ? '. ' : ' for this visit only. ') : '') + status + (storageAvailable ? (incompleteDesk ? ' Some saved publications could not be restored. The original saved record is unchanged until you add, remove or clear publications.' : '') : (announcement ? ' Could not save this change in browser storage.' : ' Could not read your saved desk.') + ' Your desk still works for this visit. Previously saved publications may reappear after reload.');
  }

  function persist() {
    try {
      localStorage.setItem(deskKey, JSON.stringify(saved));
      storageAvailable = true;
    } catch {
      storageAvailable = false;
      if (saved.length === 0) {
        try {
          localStorage.removeItem(deskKey);
          storageAvailable = true;
        } catch { /* Keep the existing record and allow another clear attempt. */ }
      }
    }
    if (storageAvailable) incompleteDesk = false;
  }

  for (const button of document.querySelectorAll('[data-save]')) {
    button.addEventListener('click', () => {
      const id = button.dataset.save;
      const existed = saved.includes(id);
      saved = existed ? saved.filter(value => value !== id) : [...saved, id];
      persist();
      renderDesk(books.get(id).title + (existed ? ' removed' : ' added'));
    });
  }
  document.getElementById('clear-desk').addEventListener('click', () => {
    saved = [];
    persist();
    renderDesk('Reading desk cleared');
    document.getElementById('desk-title').tabIndex = -1;
    document.getElementById('desk-title').focus({ preventScroll: true });
  });

  const search = document.getElementById('book-search');
  const subject = document.getElementById('subject');
  const filters = document.getElementById('catalogue-filters');
  const params = new URLSearchParams(location.search);
  function readFilters() {
    const current = new URLSearchParams(location.search);
    search.value = current.get('q') || '';
    subject.value = [...subject.options].some(option => option.value === current.get('subject')) ? current.get('subject') : 'all';
  }
  readFilters();

  function filterBooks(writeHistory = true) {
    const terms = search.value.trim().toLocaleLowerCase().split(/\s+/u).filter(Boolean);
    let count = 0;
    for (const book of books.values()) {
      const text = (book.title + ' ' + book.author + ' ' + book.subject + ' ' + book.element.querySelector('.book-body > p:not(.book-meta)').textContent).toLocaleLowerCase();
      const matches = (subject.value === 'all' || subject.value === book.subject) && terms.every(term => text.includes(term));
      book.element.hidden = !matches;
      count += Number(matches);
    }
    document.getElementById('no-results').hidden = count > 0;
    document.getElementById('catalogue-status').textContent = count + (count === 1 ? ' publication matches.' : ' publications match.') + ' Your reading desk is kept separately.';
    if (!writeHistory) return;
    const url = new URL(location.href);
    search.value.trim() ? url.searchParams.set('q', search.value.trim()) : url.searchParams.delete('q');
    subject.value === 'all' ? url.searchParams.delete('subject') : url.searchParams.set('subject', subject.value);
    try { history.replaceState(null, '', url); } catch { /* Reading and filtering remain usable without history. */ }
  }

  function resetFilters() {
    search.value = '';
    subject.value = 'all';
    filterBooks();
  }

  addEventListener('popstate', () => {
    readFilters();
    filterBooks(false);
  });
  filters.addEventListener('submit', event => { event.preventDefault(); filterBooks(); });
  filters.addEventListener('reset', event => { event.preventDefault(); resetFilters(); });
  search.addEventListener('input', filterBooks);
  subject.addEventListener('change', filterBooks);
  document.getElementById('clear-search').addEventListener('click', () => { resetFilters(); search.focus(); });
  for (const link of document.querySelectorAll('a[href="#book-interval"]')) link.addEventListener('click', () => {
    resetFilters();
    document.querySelector('#book-interval details').open = true;
  });

  const appearance = document.getElementById('appearance');
  appearance.hidden = false;
  document.getElementById('appearance-fallback').hidden = true;
  try {
    const requested = params.get('mode') || localStorage.getItem(modeKey);
    if (['light', 'dark', 'system'].includes(requested)) appearance.value = requested;
  } catch { /* System appearance is the safe initial fallback. */ }
  function applyAppearance() {
    appearance.value === 'system' ? delete document.documentElement.dataset.mode : document.documentElement.dataset.mode = appearance.value;
  }
  appearance.addEventListener('change', () => {
    applyAppearance();
    try { localStorage.setItem(modeKey, appearance.value); } catch { /* The selection still applies for this visit. */ }
    const url = new URL(location.href);
    url.searchParams.set('mode', appearance.value);
    try { history.replaceState(null, '', url); } catch { /* Appearance still works without a writable history. */ }
  });
  applyAppearance();
  filterBooks();
  renderDesk();
})();
