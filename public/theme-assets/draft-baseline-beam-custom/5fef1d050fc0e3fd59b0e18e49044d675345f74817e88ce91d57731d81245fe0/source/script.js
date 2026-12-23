const route = document.querySelector('#route');
const entrance = document.querySelector('#entrance');
const beat = document.querySelector('#beat');
const result = document.querySelector('#result');
const paths = {
  direct: [[100, 300], [700, 100]],
  upstage: [[100, 300], [100, 65], [700, 65], [700, 100]],
  downstage: [[100, 300], [700, 340], [700, 100]],
};
const ivo = [[100, 100], [700, 300]];

function legs(points, start) {
  const lengths = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]));
  const total = lengths.reduce((a, b) => a + b, 0);
  return lengths.map((length, i) => {
    const end = start + length / total * 4;
    const leg = { from: points[i], to: points[i + 1], start, end };
    start = end;
    return leg;
  });
}

function position(segments, time) {
  const segment = segments.find(s => time <= s.end) || segments.at(-1);
  const progress = Math.max(0, Math.min(1, (time - segment.start) / (segment.end - segment.start)));
  return segment.from.map((v, i) => v + (segment.to[i] - v) * progress);
}

function crossesDesk(points) {
  return points.slice(1).some((end, i) => {
    const start = points[i];
    let enter = 0, leave = 1;
    for (const [axis, min, max] of [[0, 480, 568], [1, 140, 198]]) {
      const delta = end[axis] - start[axis];
      if (!delta) { if (start[axis] < min || start[axis] > max) return false; }
      else {
        const bounds = [(min - start[axis]) / delta, (max - start[axis]) / delta].sort((a, b) => a - b);
        enter = Math.max(enter, bounds[0]);
        leave = Math.min(leave, bounds[1]);
      }
    }
    return enter <= leave;
  });
}

function check() {
  const a = legs(paths[route.value], 0), b = legs(ivo, Number(entrance.value));
  const cuts = [...new Set([0, 10, ...a.flatMap(s => [s.start, s.end]), ...b.flatMap(s => [s.start, s.end])])].sort((x, y) => x - y);
  let nearest = { distance: Infinity, time: 0 };
  for (let i = 1; i < cuts.length; i++) {
    const start = cuts[i - 1], end = cuts[i];
    const firstA = position(a, start), firstB = position(b, start);
    const lastA = position(a, end), lastB = position(b, end);
    const relative = firstA.map((v, j) => v - firstB[j]);
    const delta = lastA.map((v, j) => v - lastB[j] - relative[j]);
    const speed = delta[0] ** 2 + delta[1] ** 2;
    const t = speed ? Math.max(0, Math.min(1, -(relative[0] * delta[0] + relative[1] * delta[1]) / speed)) : 0;
    const distance = Math.hypot(relative[0] + t * delta[0], relative[1] + t * delta[1]);
    if (distance < nearest.distance) nearest = { distance, time: start + t * (end - start) };
  }
  const furniture = crossesDesk(paths[route.value]) || crossesDesk(ivo);
  const collision = nearest.distance < 45;
  const message = [collision ? `Crossing conflict near beat ${nearest.time.toFixed(1)}: performers come within ${(nearest.distance / 100).toFixed(2)} m.` : `Performer spacing clear: minimum ${(nearest.distance / 100).toFixed(2)} m.`, furniture ? 'A route crosses the desk. Choose an outer lane for Mara.' : 'Routes clear the desk. Check the real set at rehearsal.'].join(' ');
  return { a, b, clear: !collision && !furniture, message, nearest };
}

function draw() {
  const state = check();
  document.querySelector('#route-a').setAttribute('d', paths[route.value].map((p, i) => `${i ? 'L' : 'M'}${p.join(' ')}`).join(''));
  for (const [id, segments] of [['a', state.a], ['b', state.b]]) {
    const p = position(segments, Number(beat.value));
    document.querySelector(`#actor-${id}`).setAttribute('transform', `translate(${p.join(' ')})`);
  }
  document.querySelector('#beat-label').textContent = `Beat ${Number(beat.value)}`;
  return state;
}

function showCheck() {
  const state = draw();
  result.dataset.clear = String(state.clear);
  result.textContent = `${state.clear ? '✓ Plan clear. ' : '! Revise blocking. '}${state.message}`;
}

document.querySelector('#blocking').addEventListener('submit', event => { event.preventDefault(); showCheck(); });
for (const field of [route, entrance]) field.addEventListener('change', () => {
  draw();
  result.dataset.clear = 'pending';
  result.textContent = 'Plan changed. Check blocking before writing the note.';
  document.querySelector('#note-status').textContent = 'Plan changed; write a new note to capture these choices.';
});
beat.addEventListener('input', draw);
document.querySelector('#reset').addEventListener('click', () => {
  route.value = 'direct'; entrance.value = '0'; beat.value = '0';
  document.querySelector('#note').value = '';
  document.querySelector('#note-status').textContent = 'Scene reset. No note written.';
  showCheck();
});
document.querySelector('#write-note').addEventListener('click', () => {
  showCheck();
  const state = check();
  document.querySelector('#note').value = `THE GLASS ROOM · Act I, scene 2\nMara: ${route.selectedOptions[0].textContent}; begins beat 0.\nIvo: direct diagonal; begins beat ${entrance.value}.\nEach crossing takes four beats.\n${state.clear ? 'Sketch clear' : 'REVISE BEFORE RUNNING'}: ${state.message}\nConfirm sightlines, props and access needs in the room.`;
  document.querySelector('#note-status').textContent = 'Note written below. Select the text to copy it; no file was saved.';
});
showCheck();
