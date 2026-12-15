const dark = matchMedia('(prefers-color-scheme: dark)');
function setPaper() {
  document.body.dataset.mode = ['light', 'dark'].includes(new URLSearchParams(location.search).get('mode')) ? new URLSearchParams(location.search).get('mode') : (dark.matches ? 'dark' : 'light');
}
setPaper();
dark.addEventListener('change', setPaper);

const phases = [
  [0, '', 'The sunlit side faces away from us. Look for faint stars once the last glow has left the west.'],
  [17, 'M0-89a89 89 0 0 1 0 178A58 89 0 0 0 0-89Z', 'Look west after sunset. Earthlight can pick out the rest of the disc inside the bright hook.'],
  [50, 'M0-89a89 89 0 0 1 0 178Z', 'The half disc is high around sunset. Long shadows bring out the rims of craters along the line between day and night.'],
  [83, 'M0-89a89 89 0 0 1 0 178A58 89 0 0 1 0-89Z', 'Look east in the afternoon. Only a sliver of shadow remains along the left edge by late evening.'],
  [100, 'M0-89a89 89 0 1 1 0 178a89 89 0 1 1 0-178Z', 'As the sun sets, look east. Ripples break the reflection into a long path across the channel.'],
  [50, 'M0-89a89 89 0 0 0 0 178Z', 'This half disc rises near midnight. Look for it high in the sky as the first ferry leaves at dawn.']
];
const choices = document.querySelectorAll('.phases button');
choices.forEach((choice, index) => {
  choice.addEventListener('click', () => {
    const [percentage, shape, tip] = phases[index];
    for (const button of choices) button.setAttribute('aria-pressed', String(button === choice));
    document.querySelector('#light').setAttribute('d', shape);
    document.querySelector('#phase').textContent = choice.textContent;
    document.querySelector('#fraction').textContent = `${percentage}% lit`;
    document.querySelector('#tip').textContent = tip;
  });
});

const list = document.querySelector('#clippings');
for (const clip of document.querySelectorAll('.clip')) {
  const article = clip.closest('article');
  const title = article.querySelector('h2,h3').textContent;
  const row = document.createElement('li');
  const link = document.createElement('a');
  link.href = `#${article.id}`;
  link.textContent = title;
  const remove = document.createElement('button');
  remove.textContent = 'Remove';
  remove.setAttribute('aria-label', `Remove ${title}`);
  row.append(link, remove);
  clip.setAttribute('aria-label', `${clip.textContent} “${title}”`);
  function toggle() {
    const adding = !row.isConnected;
    if (adding) list.append(row);
    else row.remove();
    clip.setAttribute('aria-pressed', String(adding));
    document.querySelector('#count').textContent = list.childElementCount;
    document.querySelector('#empty').hidden = list.childElementCount > 0;
    document.querySelector('#message').textContent = `${title} ${adding ? 'added to' : 'removed from'} clippings.`;
  }
  clip.addEventListener('click', toggle);
  remove.addEventListener('click', () => {
    const next = row.nextElementSibling || row.previousElementSibling;
    toggle();
    (next?.querySelector('button') || document.querySelector('#desk-title')).focus();
  });
}
