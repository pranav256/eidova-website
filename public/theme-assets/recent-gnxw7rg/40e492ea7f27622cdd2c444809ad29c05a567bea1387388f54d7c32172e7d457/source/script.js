const jobs = [
  {
    title: '#218 / 80 playbills',
    note: 'The file opened and all fonts are present. The image queue still says “0 of 12 pages”. The press has no pages to print.',
    station: 1,
    evidence: 'Imaging has the file but has produced no pages. Check the first page in the image queue.'
  },
  {
    title: '#224 / 240 postcards',
    note: 'The colour proof was approved. All 240 cards are counted and boxed. The courier label has no postcode.',
    station: 3,
    evidence: 'Dispatch needs the postcode before the box can leave. Confirm the address and print a new label.'
  },
  {
    title: '#237 / 36 menus',
    note: 'Both pages are ready. The order specifies cream stock. The loaded tray contains only white sheets and the copy count is zero.',
    station: 2,
    evidence: 'The press is waiting for the correct paper. Match the tray to the ticket before printing.'
  }
];
const tabs = [...document.querySelectorAll('.jobs button')];
const stations = [...document.querySelectorAll('.line button')];
const feedback = document.querySelector('#feedback');
const next = document.querySelector('#next');
const promptText = feedback.textContent;
let current = 0;

function selectJob(index) {
  current = index;
  tabs.forEach((tab, i) => tab.setAttribute('aria-pressed', index === i));
  stations.forEach(button => button.setAttribute('aria-pressed', 'false'));
  document.querySelector('#job').textContent = jobs[index].title;
  document.querySelector('#note').textContent = jobs[index].note;
  feedback.textContent = promptText;
  next.hidden = true;
}

tabs.forEach((tab, index) => tab.addEventListener('click', () => selectJob(index)));
stations.forEach((station, index) => station.addEventListener('click', () => {
  const job = jobs[current];
  stations.forEach(button => button.setAttribute('aria-pressed', button === station));
  next.hidden = index !== job.station;
  next.textContent = current === jobs.length - 1 ? 'Try the first job again' : 'Next job';
  if (index === job.station) feedback.textContent = `Correct. ${job.evidence}`;
  else feedback.textContent = index < job.station ? 'This station finished its part. Check the next handoff.' : 'This station is waiting for earlier work. Look one step back.';
  feedback.parentElement.scrollIntoView({ block: 'nearest' });
}));
next.addEventListener('click', () => {
  selectJob((current + 1) % jobs.length);
  tabs[current].focus();
});
