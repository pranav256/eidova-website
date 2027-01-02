const entries = [...document.querySelectorAll('.poster-item')];
const search = document.querySelector('#search');
const category = document.querySelector('#category');
const shortlistFilter = document.querySelector('#shortlist-filter');
const storageStatus = document.querySelector('#storage-status');
const storageKey = 'public-matter-shortlist-v1';
const validIds = new Set(entries.map(entry => entry.dataset.id));
let saved = new Set();
let onlySaved = false;

try {
  const stored = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
  if (Array.isArray(stored)) saved = new Set(stored.filter(id => typeof id === 'string' && validIds.has(id)));
} catch {
  storageStatus.textContent = 'Browser storage is unavailable. Your shortlist still works for this visit.';
}

function readLocation() {
  const params = new URL(location.href).searchParams;
  search.value = (params.get('q') ?? '').slice(0, 100);
  category.value = [...category.options].some(option => option.value === params.get('category')) ? params.get('category') : 'all';
  onlySaved = params.get('shortlist') === '1';
}

function filterEntries(updateLocation = false) {
  const words = search.value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  let count = 0;
  for (const entry of entries) {
    const match = words.every(word => entry.dataset.search.includes(word))
      && (category.value === 'all' || entry.dataset.category === category.value)
      && (!onlySaved || saved.has(entry.dataset.id));
    entry.hidden = !match;
    if (match) count++;
  }
  document.querySelector('#result-count').textContent = `${count} of ${entries.length} posters${onlySaved ? ' in your shortlist' : ''}`;
  document.querySelector('#empty-state').hidden = count !== 0;
  shortlistFilter.setAttribute('aria-pressed', String(onlySaved));
  document.querySelector('#saved-count').textContent = String(saved.size);
  if (updateLocation) {
    const url = new URL(location.href);
    const values = { q: search.value.trim(), category: category.value === 'all' ? '' : category.value, shortlist: onlySaved ? '1' : '' };
    for (const [key, value] of Object.entries(values)) value ? url.searchParams.set(key, value) : url.searchParams.delete(key);
    try { history.replaceState(history.state, '', url); } catch { /* Filtering also works in sandboxed previews. */ }
  }
}

function updateSavedButtons() {
  for (const button of document.querySelectorAll('[data-save]')) {
    const selected = saved.has(button.dataset.save);
    button.setAttribute('aria-pressed', String(selected));
    button.textContent = selected ? 'Remove from shortlist' : 'Save to shortlist';
  }
}

function resetFilters() {
  search.value = '';
  category.value = 'all';
  onlySaved = false;
  filterEntries(true);
}

document.querySelector('#archive-search').addEventListener('submit', event => { event.preventDefault(); filterEntries(true); });
search.addEventListener('input', () => filterEntries(true));
category.addEventListener('change', () => filterEntries(true));
shortlistFilter.addEventListener('click', () => { onlySaved = !onlySaved; filterEntries(true); });
document.querySelector('#reset-filters').addEventListener('click', resetFilters);
document.querySelector('#empty-reset').addEventListener('click', () => { resetFilters(); search.focus(); });

for (const button of document.querySelectorAll('[data-save]')) button.addEventListener('click', () => {
  const id = button.dataset.save;
  saved.has(id) ? saved.delete(id) : saved.add(id);
  try { localStorage.setItem(storageKey, JSON.stringify([...saved])); }
  catch { storageStatus.textContent = 'Your shortlist is available for this visit. Browser storage could not save it for later.'; }
  updateSavedButtons();
  filterEntries();
  if (button.closest('.poster-item').hidden) shortlistFilter.focus();
});

for (const button of document.querySelectorAll('[data-print]')) button.addEventListener('click', () => {
  document.querySelector('.print-status')?.remove();
  function showFallback() {
    const notice = document.createElement('p');
    notice.className = 'print-status storage-status';
    notice.setAttribute('role', 'status');
    button.parentElement.after(notice);
    notice.textContent = 'Printing is unavailable here. Download the editable poster, open it in your browser and print it there.';
    notice.scrollIntoView({ block: 'nearest' });
  }

  // The opaque web preview silently ignores print(). Local files can also have a null origin.
  if (window.origin === 'null' && location.protocol !== 'file:') return showFallback();
  const target = document.querySelector(`#poster-${button.dataset.print}`);
  target.classList.add('print-target');
  try { window.print(); }
  catch { showFallback(); }
  finally { target.classList.remove('print-target'); }
});
window.addEventListener('popstate', () => { readLocation(); filterEntries(); });
readLocation();
updateSavedButtons();
filterEntries();

// Keep these payloads byte-identical to assets/*.svg; opaque previews cannot fetch them.
const posterSources = {
  'assets/meet-your-street.svg': '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="840" viewBox="0 0 600 840" role="img" aria-labelledby="title desc"><title id="title">Meet your street</title><desc id="desc">Original demonstration neighbourhood meeting poster. Saturday, 2 May, 3pm at the sample courtyard. No real event is advertised.</desc><rect width="600" height="840" fill="#ffef5a"/><g fill="#000" font-family="Arial Black,Arial,sans-serif" font-weight="900"><text x="30" y="130" font-size="108">MEET</text><text x="30" y="235" font-size="108">YOUR</text><text x="30" y="333" font-size="94">STREET.</text><path d="M38 420h302v-65l215 140-215 140v-65H38z"/><text x="30" y="709" font-size="36">SATURDAY / 3PM</text></g><g fill="#000" font-family="Arial,sans-serif" font-size="20"><text x="30" y="748">A first hello at the courtyard.</text><text x="30" y="778">Bring a chair. Bring a neighbour.</text><text x="30" y="814" font-size="12">PUBLIC MATTER — FICTIONAL SAMPLE / EDIT BEFORE USE</text></g></svg>\n',
  'assets/mend-it-here.svg': '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="840" viewBox="0 0 600 840" role="img" aria-labelledby="title desc"><title id="title">Mend it here</title><desc id="desc">Original typographic repair-gathering poster. Fictional sample copy, not a real event.</desc><rect width="600" height="840" fill="#000"/><g fill="#fff" font-family="Arial Black,Arial,sans-serif" font-weight="900"><text x="24" y="185" font-size="154" textLength="550" lengthAdjust="spacingAndGlyphs">MEND</text><text x="24" y="364" font-size="216">IT.</text><text x="24" y="568" font-size="172" textLength="550" lengthAdjust="spacingAndGlyphs">HERE.</text></g><rect x="0" y="385" width="600" height="28" fill="#ffef5a"/><path d="M100 385v28m100-28v28m100-28v28m100-28v28m100-28v28" stroke="#000" stroke-width="7"/><g fill="#fff" font-family="Arial,sans-serif"><text x="30" y="660" font-size="30" font-weight="700">A SECOND LIFE FOR YOUR THINGS.</text><text x="30" y="708" font-size="22">The sample repair room / Sunday / 11–3</text><text x="30" y="744" font-size="20">Bring the loose seam. Bring the question.</text><text x="30" y="816" font-size="12" fill="#ffef5a">PUBLIC MATTER — FICTIONAL SAMPLE / EDIT BEFORE USE</text></g></svg>\n',
  'assets/a-table-for-all.svg': '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="840" viewBox="0 0 600 840" role="img" aria-labelledby="title desc"><title id="title">A table for all</title><desc id="desc">Original shared-meal poster with typographic place settings. Fictional sample only.</desc><rect width="600" height="840" fill="#f5f1e8"/><g font-family="Arial Black,Arial,sans-serif" font-weight="900" fill="#000"><text x="30" y="114" font-size="94">A TABLE</text><text x="30" y="210" font-size="94">FOR ALL.</text></g><rect x="60" y="286" width="480" height="240" fill="#000"/><g fill="#ffef5a"><circle cx="140" cy="406" r="55"/><circle cx="300" cy="406" r="55"/><circle cx="460" cy="406" r="55"/></g><g stroke="#000" stroke-width="15"><path d="M80 254v-30m140 30v-30m160 30v-30m140 30v-30M80 558v30m140-30v30m160-30v30m140-30v30"/></g><g fill="#000" font-family="Arial,sans-serif"><text x="30" y="670" font-size="31" font-weight="700">ONE DISH. A SHARED EVENING.</text><text x="30" y="716" font-size="22">Friday / 6pm / the sample hall</text><text x="30" y="753" font-size="20">Add dietary and step-free access details here.</text><text x="30" y="816" font-size="12">PUBLIC MATTER — FICTIONAL SAMPLE / EDIT BEFORE USE</text></g></svg>\n',
  'assets/seeds-to-share.svg': '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="840" viewBox="0 0 600 840" role="img" aria-labelledby="title desc"><title id="title">Seeds to share</title><desc id="desc">Original seed-swap poster with seed rows built from the letter S. Fictional sample only.</desc><rect width="600" height="840" fill="#ffef5a"/><g font-family="Arial Black,Arial,sans-serif" fill="#000" font-weight="900"><text x="30" y="126" font-size="103">SEEDS</text><text x="30" y="224" font-size="103" textLength="540" lengthAdjust="spacingAndGlyphs">TO SHARE.</text><text x="30" y="357" font-size="44" letter-spacing="32">S S S S S</text><text x="30" y="442" font-size="58" letter-spacing="23">S S S S S</text><text x="30" y="543" font-size="76" letter-spacing="8">S S S S S</text></g><path d="M30 584h540" stroke="#000" stroke-width="12"/><g fill="#000" font-family="Arial,sans-serif"><text x="30" y="665" font-size="31" font-weight="700">SOMETHING SMALL CAN GROW.</text><text x="30" y="710" font-size="22">Sample seed swap / Saturday / 10am</text><text x="30" y="752" font-size="20">Bring labelled seeds and a little growing advice.</text><text x="30" y="816" font-size="12">PUBLIC MATTER — FICTIONAL SAMPLE / EDIT BEFORE USE</text></g></svg>\n',
  'assets/leave-the-car.svg': '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="840" viewBox="0 0 600 840" role="img" aria-labelledby="title desc"><title id="title">Leave the car</title><desc id="desc">Original walking invitation with a right-angled route diagram. Fictional sample route only.</desc><rect width="600" height="840" fill="#fff"/><g font-family="Arial Black,Arial,sans-serif" fill="#000" font-weight="900"><text x="30" y="125" font-size="101">LEAVE</text><text x="30" y="225" font-size="101">THE CAR.</text></g><path d="M62 543V333h235v210h240" fill="none" stroke="#000" stroke-width="35"/><rect x="20" y="496" width="86" height="86" fill="#ffef5a" stroke="#000" stroke-width="8"/><circle cx="537" cy="543" r="33" fill="#000"/><g fill="#000" font-family="Arial,sans-serif"><text x="30" y="664" font-size="32" font-weight="700">TAKE THE LONG WAY TOGETHER.</text><text x="30" y="710" font-size="22">Sample walk / Sunday / meet at 9am</text><text x="30" y="752" font-size="20">Add distance, rest stops and access notes.</text><text x="30" y="816" font-size="12">PUBLIC MATTER — FICTIONAL SAMPLE / EDIT BEFORE USE</text></g></svg>\n',
  'assets/our-next-chapter.svg': '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="840" viewBox="0 0 600 840" role="img" aria-labelledby="title desc"><title id="title">Our next chapter</title><desc id="desc">Original reading-group poster with split, page-like typography. Fictional sample only.</desc><rect width="600" height="840" fill="#f5f1e8"/><path d="M300 32v552" stroke="#000" stroke-width="4"/><g font-family="Arial Black,Arial,sans-serif" fill="#000" font-weight="900"><text x="24" y="150" font-size="126">OUR</text><text x="24" y="278" font-size="126">NE</text><text x="320" y="278" font-size="126">XT</text><text x="24" y="409" font-size="126">CHA</text><text x="320" y="409" font-size="126">PT</text><text x="320" y="537" font-size="126">ER.</text></g><rect x="24" y="463" width="245" height="74" fill="#ffef5a"/><g fill="#000" font-family="Arial,sans-serif"><text x="30" y="667" font-size="32" font-weight="700" textLength="540" lengthAdjust="spacingAndGlyphs">A BOOK. A ROOM. A CONVERSATION.</text><text x="30" y="710" font-size="22">Sample reading group / Tuesday / 7pm</text><text x="30" y="752" font-size="20">Come to talk. Come to listen.</text><text x="30" y="816" font-size="12">PUBLIC MATTER — FICTIONAL SAMPLE / EDIT BEFORE USE</text></g></svg>\n',
};
const posterDownloadUrls = new Map();
for (const link of document.querySelectorAll('.poster-actions a[download]')) {
  const source = posterSources[link.getAttribute('href')];
  link.addEventListener('click', () => {
    let url = posterDownloadUrls.get(link);
    if (!url) {
      url = URL.createObjectURL(new Blob([source], { type: 'image/svg+xml;charset=utf-8' }));
      posterDownloadUrls.set(link, url);
    }
    link.href = url;
  });
}
window.addEventListener('pagehide', () => { for (const url of posterDownloadUrls.values()) URL.revokeObjectURL(url); posterDownloadUrls.clear(); });
