const get = id => document.getElementById(id);
const scheme = matchMedia('(prefers-color-scheme: dark)');
function appearance() { document.documentElement.dataset.mode = ['light', 'dark'].includes(new URLSearchParams(location.search).get('mode')) ? new URLSearchParams(location.search).get('mode') : (scheme.matches ? 'dark' : 'light'); }
scheme.addEventListener('change', appearance);
appearance();

const venues = [
  ['Seafarers’ reading room', '8 Pilot Street. Quiet desks, local papers and charging sockets. Step-free entrance on the quay.', [[10,21],[10,19],[12,18]]],
  ['Market loggia', 'North end of Bell Market. Covered benches face the clock tower. Take a flask on cold evenings.', [[7,22],[7,22],[8,20]]],
  ['The glasshouse', '16 Palm Row. A warm bench by the fern collection. Leave food and drinks at the door.', [[9,18.5],[9,20],null]],
  ['Orchard chess hall', '3 Perry Lane. Borrow a chess set from the front desk. The last table is wheelchair accessible.', [[18,22.5],[14,23],[14,19]]],
  ['Ferry lookout', 'Above the old ticket office on South Pier. Bring binoculars for the roost. Access by stairs only.', [[15,20],[15,21.5],[15,21]]]
];
const time = hour => `${String(Math.floor(hour) % 24).padStart(2,'0')}:${hour % 1 ? '30' : '00'}`;
const span = pair => pair ? pair.map(time).join('–') : 'Closed';
const arrival = get('arrival');
for (let h = 17; h <= 22.5; h += .5) arrival.add(new Option(time(h),h,h===18,h===18));

function render() {
  const start = Number(arrival.value);
  const end = start + Number(get('stay').value)/60;
  const day = get('day').selectedIndex;
  let count = 0;
  get('places').replaceChildren();
  for (const [name,description,week] of venues) {
    const hours = week[day];
    if (!hours || start < hours[0] || end > hours[1]) continue;
    const row = document.createElement('details');
    const summary = document.createElement('summary');
    const note = document.createElement('p');
    for (const label of [++count, name, 'Closes at '+time(hours[1])]) {
      const part = document.createElement('span');
      part.textContent = label;
      summary.append(part);
    }
    note.textContent = description;
    row.append(summary,note);
    get('places').append(row);
  }
  get('result').textContent = `${count} ${count===1?'place':'places'} open from ${time(start)} to ${time(end)}`;
  get('empty').hidden = count > 0;
}
for (const [name,,week] of venues) {
  const row = document.createElement('section');
  const heading = document.createElement('h3');
  heading.textContent = name;
  row.append(heading);
  week.forEach((hours,index) => {
    const slot = document.createElement('span');
    slot.textContent = `${get('day').options[index].text} ${span(hours)}`;
    row.append(slot);
  });
  get('schedule').append(row);
}
const form = document.querySelector('form');
form.onchange = render;
form.onreset = () => requestAnimationFrame(render);
document.querySelector('header a').onclick = () => { get('hours').open = true; };
render();
