const stage = document.querySelector('#stage');
const actor = document.querySelector('#actor');
const sparks = document.querySelector('#sparkles');
const spark = document.querySelector('#spark');
const play = document.querySelector('#play');
const speed = document.querySelector('#speed');
const save = document.querySelector('#save');
const poses = [...document.querySelectorAll('#poses button')];
const sequence = ['Wave','Stand','Jump','Bow'];
const frames = sequence.map((pose,i) => {
  const button = document.createElement('button');
  const thumbnail = document.createElementNS(stage.namespaceURI, 'svg');
  thumbnail.setAttribute('viewBox','-32 -37 64 66');
  thumbnail.setAttribute('aria-hidden','true');
  thumbnail.setAttribute('shape-rendering','crispEdges');
  const figure = document.createElementNS(stage.namespaceURI, 'use');
  thumbnail.append(figure);
  button.append(thumbnail, document.createElement('span'));
  button.addEventListener('click', () => { pause(); show(i); });
  document.querySelector('#frames').append(button);
  return {pose, spark: i % 2 === 0, button, figure};
});
let index = 0;
let timer;
function show(i) {
  index = i;
  const frame = frames[i];
  actor.setAttribute('href', '#' + frame.pose.toLowerCase());
  sparks.setAttribute('visibility', frame.spark ? 'visible' : 'hidden');
  spark.checked = frame.spark;
  document.querySelector('#scene').textContent = `Pipkin on stage, frame ${i + 1}, ${frame.pose}`;
  document.querySelector('#editing').textContent = `Frame ${i + 1}`;
  frames.forEach(({button}, n) => button.setAttribute('aria-pressed', String(i === n)));
  poses.forEach(button => button.setAttribute('aria-pressed', String(button.textContent === frame.pose)));
}
function refresh() {
  frames.forEach(({figure,button,pose,spark}, i) => {
    figure.setAttribute('href', '#' + pose.toLowerCase());
    button.querySelector('span').textContent = `${i + 1} · ${pose}${spark ? ' ✦' : ''}`;
  });
  show(index);
  const strip = document.createElementNS(stage.namespaceURI,'svg');
  strip.setAttribute('viewBox','0 0 480 90');
  strip.setAttribute('shape-rendering','crispEdges');
  strip.append(stage.querySelector('defs').cloneNode(true));
  frames.forEach(({pose,spark}, i) => {
    const cell = document.createElementNS(stage.namespaceURI, 'g');
    cell.setAttribute('transform', `translate(${i * 120} 0)`);
    for (const child of stage.children) {
      if (child.localName === 'defs' || child.localName === 'title') continue;
      const copy = child.cloneNode(true);
      if (child === actor) copy.setAttribute('href', '#' + pose.toLowerCase());
      if (child === sparks) copy.setAttribute('visibility', spark ? 'visible' : 'hidden');
      copy.removeAttribute('id');
      cell.append(copy);
    }
    strip.append(cell);
  });
  save.href = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(strip));
}
function pause() {
  clearInterval(timer);
  timer = undefined;
  play.textContent = 'Play loop';
}
function start() {
  clearInterval(timer);
  timer = setInterval(() => show((index + 1) % frames.length), 1000 / Number(speed.value));
  play.textContent = 'Pause loop';
}
poses.forEach(button => button.addEventListener('click', () => {
  pause();
  frames[index].pose = button.textContent;
  refresh();
}));
spark.addEventListener('change', () => {
  pause();
  frames[index].spark = spark.checked;
  refresh();
});
speed.addEventListener('change', () => { if (timer) start(); });
play.addEventListener('click', () => timer ? pause() : start());
document.querySelector('#reset').addEventListener('click', () => {
  pause();
  speed.value = '2';
  index = 0;
  frames.forEach((frame, i) => {
    frame.pose = sequence[i];
    frame.spark = i % 2 === 0;
  });
  refresh();
});
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
const scheme = matchMedia('(prefers-color-scheme: dark)');
function appearance() {
  document.documentElement.dataset.mode = new URLSearchParams(location.search).get('mode') || (scheme.matches ? 'dark' : 'light');
}
scheme.addEventListener('change', appearance);
appearance();
refresh();
