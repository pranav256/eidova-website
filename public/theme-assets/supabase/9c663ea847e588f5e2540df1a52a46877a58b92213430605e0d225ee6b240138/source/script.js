const source = document.getElementById('source');
const result = document.getElementById('clean');
const sensitive = document.getElementById('sensitive');
const select = document.getElementById('select');
function clean() {
  const seen = new Set();
  const output = [];
  let blank = 0;
  let repeated = 0;
  for (const line of source.value ? source.value.split('\n') : []) {
    const entry = line.trim();
    if (!entry) {
      blank++;
      continue;
    }
    const key = sensitive.checked ? entry : entry.toLowerCase();
    if (seen.has(key)) {
      repeated++;
      continue;
    }
    seen.add(key);
    output.push(entry);
  }
  result.value = output.join('\n');
  select.disabled = !output.length;
  document.getElementById('count').value = output.length + ' kept · ' + repeated + ' repeated · ' + blank + ' blank';
}
source.addEventListener('input', clean);
sensitive.addEventListener('change', clean);
select.addEventListener('click', () => {
  result.focus();
  result.select();
});
clean();
