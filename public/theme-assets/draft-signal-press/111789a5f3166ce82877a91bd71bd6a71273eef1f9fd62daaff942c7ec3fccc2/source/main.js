const reports = document.querySelectorAll('article');
function reveal(report, open) {
  report.querySelector('button').setAttribute('aria-expanded', String(open));
  report.querySelector('ins').hidden = report.querySelector('blockquote').hidden = !open;
  document.querySelector('output').value = `${document.querySelectorAll('ins:not([hidden])').length} of ${reports.length} checked`;
}
for (const report of reports) report.querySelector('button').onclick = () => reveal(report, report.querySelector('ins').hidden);
document.querySelector('#reset').onclick = () => reports.forEach(report => reveal(report, false));
