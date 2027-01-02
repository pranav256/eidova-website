const filters = [...document.querySelectorAll('input[name="clay"]')];
const records = [...document.querySelectorAll('section[aria-label="Vessel records"] article')];
function filterRecords() {
  const selected = filters.find(filter => filter.checked)?.id || 'all';
  records.forEach(record => {
    record.hidden = selected !== 'all' && !record.classList.contains(selected);
  });
}
filters.forEach(filter => filter.addEventListener('change', filterRecords));
filterRecords();
