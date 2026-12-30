const aluminium = [.44, .47, .5, .36, .85, .88];
const steel = [.61, .65, .7, .22, 1, 1];
const iron = [.055, .065, .078, .48, .8, .8];
const rubber = [.012, .015, .02, .8, 0, .85];
const red = [.49, .012, .008, .42, .08, 1];
const titanium = [.36, .24, .15, .31, 1, .95];
const bankAngle = 32.5 * Math.PI / 180;
const crankRadius = .22;
export const rodLength = .78;
export const enginePartCount = 28;
export const engineVertexStride = 13;

function transform(angle = 0, x = 0, y = 0, z = 0) {
  const c = Math.cos(angle), s = Math.sin(angle);
  return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, x, y, z, 1];
}

function multiply(a, b) {
  return Array.from({ length: 16 }, (_, i) => {
    const row = i % 4, column = Math.floor(i / 4) * 4;
    return a[row] * b[column] + a[row + 4] * b[column + 1] + a[row + 8] * b[column + 2] + a[row + 12] * b[column + 3];
  });
}

function bankTransform(tilt, x, y, z) {
  return transform(tilt, Math.cos(tilt) * x - Math.sin(tilt) * y, Math.sin(tilt) * x + Math.cos(tilt) * y - .5, z);
}

export function enginePose(angle) {
  const matrices = new Float32Array(enginePartCount * 16);
  matrices.set(transform());
  matrices.set(transform(-angle, 0, -.5), 16);
  for (let cylinder = 0; cylinder < 6; cylinder++) {
    const phase = angle + cylinder * Math.PI * 2 / 3;
    const pinX = crankRadius * Math.sin(phase), pinY = crankRadius * Math.cos(phase);
    for (let bank = 0; bank < 2; bank++) {
      const tilt = (bank ? -1 : 1) * bankAngle;
      const localX = Math.cos(tilt) * pinX + Math.sin(tilt) * pinY;
      const localY = -Math.sin(tilt) * pinX + Math.cos(tilt) * pinY;
      const height = localY + Math.sqrt(rodLength ** 2 - localX ** 2);
      const x = -Math.sin(tilt) * height, y = Math.cos(tilt) * height;
      const z = (cylinder - 2.5) * .59 + (bank ? .045 : -.045);
      const index = 2 + cylinder * 4 + bank * 2;
      matrices.set(transform(tilt, x, y - .5, z), index * 16);
      matrices.set(transform(Math.atan2(pinX - x, y - pinY), pinX, pinY - .5, z), (index + 1) * 16);
    }
  }
  for (let bank = 0; bank < 2; bank++) {
    const tilt = (bank ? -1 : 1) * bankAngle;
    matrices.set(multiply(bankTransform(tilt, 0, 1.16, 0), transform(-angle / 2)), (26 + bank) * 16);
  }
  return matrices;
}



export function engineGeometry(detail = 1) {
  const vertices = [], identity = transform();
  function vertex(p, n, material, matrix, part) {
    const point = [0, 1, 2].map(i => matrix[i] * p[0] + matrix[i + 4] * p[1] + matrix[i + 8] * p[2] + matrix[i + 12]);
    const normal = [0, 1, 2].map(i => matrix[i] * n[0] + matrix[i + 4] * n[1] + matrix[i + 8] * n[2]);
    vertices.push(...point, ...normal, ...material, part);
  }
  function box(size, material, matrix = identity, part = 0) {
    for (let axis = 0; axis < 3; axis++) for (const side of [-1, 1]) {
      const n = [0, 0, 0]; n[axis] = side;
      const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => { const p = [...n]; p[(axis + 1) % 3] = u; p[(axis + 2) % 3] = v; return p.map((value, i) => value * size[i] / 2); });
      for (const i of side > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) vertex(corners[i], n, material, matrix, part);
    }
  }
  function roundedBox(size, radius, material, matrix = identity, part = 0) {
    const r = Math.min(radius, ...size.map(value => value / 2));
    const grid = size.map(value => { const h = value / 2; return detail < 1 || r < .02 ? [-h, -h + r, h - r, h] : [-h, -h + r * .293, -h + r, h - r, h - r * .293, h]; });
    for (let axis = 0; axis < 3; axis++) for (const side of [-1, 1]) {
      const u = (axis + 1) % 3, v = (axis + 2) % 3;
      for (let a = 0; a < grid[u].length - 1; a++) for (let b = 0; b < grid[v].length - 1; b++) {
        const corners = [[a, b], [a + 1, b], [a + 1, b + 1], [a, b + 1]].map(([i, j]) => {
          const p = [0, 0, 0]; p[axis] = side * size[axis] / 2; p[u] = grid[u][i]; p[v] = grid[v][j];
          const q = p.map((value, k) => Math.max(-size[k] / 2 + r, Math.min(size[k] / 2 - r, value)));
          const n = p.map((value, k) => value - q[k]), length = Math.hypot(...n);
          return { p: q.map((value, k) => value + n[k] / length * r), n: n.map(value => value / length) };
        });
        for (const i of side > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) vertex(corners[i].p, corners[i].n, material, matrix, part);
      }
    }
  }
  function lathe(profile, material, matrix = identity, part = 0, sides = 40, start = 0, span = Math.PI * 2) {
    sides = Math.max(sides === 6 ? 6 : 12, Math.round(sides * detail));
    for (let row = 1; row < profile.length; row++) {
      const [r0, y0] = profile[row - 1], [r1, y1] = profile[row], length = Math.hypot(y1 - y0, r1 - r0);
      if (!length) continue;
      for (let i = 0; i < sides; i++) {
        const a = start + i / sides * span, b = start + (i + 1) / sides * span;
        for (const [radius, y, theta] of [[r0, y0, a], [r1, y1, a], [r1, y1, b], [r0, y0, a], [r1, y1, b], [r0, y0, b]]) {
          vertex([radius * Math.cos(theta), y, radius * Math.sin(theta)], [(y1 - y0) / length * Math.cos(theta), (r0 - r1) / length, (y1 - y0) / length * Math.sin(theta)], material, matrix, part);
        }
      }
    }
  }
  function cylinder(radius, height, material, matrix = identity, part = 0, sides = 32) {
    lathe([[0, 0], [radius, 0], [radius, height], [0, height]], material, matrix, part, sides);
  }
  function between(a, b) {
    const y = b.map((value, i) => value - a[i]), length = Math.hypot(...y);
    for (let i = 0; i < 3; i++) y[i] /= length;
    const reference = Math.abs(y[1]) > .9 ? [1, 0, 0] : [0, 1, 0];
    const x = [reference[1] * y[2] - reference[2] * y[1], reference[2] * y[0] - reference[0] * y[2], reference[0] * y[1] - reference[1] * y[0]];
    const norm = Math.hypot(...x); for (let i = 0; i < 3; i++) x[i] /= norm;
    const z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
    return { matrix: [...x, 0, ...y, 0, ...z, 0, ...a, 1], length };
  }
  function pipe(points, radius, material, part = 0, samples = 32, sides = 16) {
    samples = Math.max(8, Math.round(samples * detail));
    sides = Math.max(8, Math.round(sides * detail));
    const rings = [];
    for (let i = 0; i <= samples; i++) {
      const t = i / samples * (points.length - 1), index = Math.min(points.length - 2, Math.floor(t)), f = t - index;
      const [a, b, c, d] = [-1, 0, 1, 2].map(offset => points[Math.max(0, Math.min(points.length - 1, index + offset))]);
      rings.push([0, 1, 2].map(k => .5 * (2 * b[k] + (-a[k] + c[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (-a[k] + 3 * b[k] - 3 * c[k] + d[k]) * f * f * f)));
    }
    const frames = rings.map((p, i) => between(rings[Math.max(0, i - 1)], rings[Math.min(samples, i + 1)]).matrix);
    function ring(i, theta) {
      const m = frames[i], normal = [0, 1, 2].map(k => m[k] * Math.cos(theta) + m[k + 8] * Math.sin(theta));
      return { p: rings[i].map((value, k) => value + normal[k] * radius), n: normal };
    }
    for (let i = 0; i < samples; i++) for (let side = 0; side < sides; side++) {
      const a = side / sides * Math.PI * 2, b = (side + 1) / sides * Math.PI * 2;
      for (const [row, angle] of [[i, a], [i + 1, a], [i + 1, b], [i, a], [i + 1, b], [i, b]]) { const p = ring(row, angle); vertex(p.p, p.n, material, identity, part); }
    }
  }
  function bolt(matrix, part = 0) {
    cylinder(.046, .009, iron, matrix, part, 12);
    cylinder(.031, .038, steel, matrix, part, 6);
  }
  function wheel(center, radius, part, teeth = 0) {
    const shaft = between(center, [center[0], center[1], center[2] + .075]);
    lathe([[.07, 0], [radius * .88, 0], [radius, .014], [radius, .06], [radius * .88, .075], [.07, .075], [.07, 0]], iron, shaft.matrix, part, 64);
    for (let spoke = 0; spoke < 6; spoke++) roundedBox([radius * 1.55, .035, .034], .01, aluminium, transform(spoke * Math.PI / 3, ...center), part);
    cylinder(.065, .11, steel, shaft.matrix, part, 12);
    for (let i = 0; i < teeth; i++) { const a = i / teeth * Math.PI * 2; box([.03, .04, .07], steel, transform(a, center[0] + Math.sin(a) * radius, center[1] + Math.cos(a) * radius, center[2] + .037), part); }
  }

  roundedBox([.82, .24, 3.95], .095, aluminium, transform(0, 0, -.98));
  roundedBox([.91, .055, 4.04], .018, iron, transform(0, 0, -.84));
  for (let i = 0; i < 12; i++) roundedBox([.71, .032, .027], .008, aluminium, transform(0, 0, -1.105, (i - 5.5) * .29));
  for (const x of [-.38, .38]) roundedBox([.09, .16, 3.85], .025, aluminium, transform(0, x, -.73));
  for (let i = 0; i < 7; i++) {
    roundedBox([.67, .19, .15], .045, aluminium, transform(0, 0, -.68, (i - 3) * .59));
    for (const x of [-.25, .25]) bolt(transform(0, x, -.585, (i - 3) * .59));
  }
  cylinder(.112, 4.3, steel, between([0, 0, -2.15], [0, 0, 2.15]).matrix, 1, 48);
  for (let i = 0; i < 6; i++) {
    const z = (i - 2.5) * .59, phase = i * Math.PI * 2 / 3;
    const px = crankRadius * Math.sin(phase), py = crankRadius * Math.cos(phase);
    cylinder(.103, .3, steel, between([px, py, z - .15], [px, py, z + .15]).matrix, 1);
    for (const offset of [-.19, .19]) {
      roundedBox([.15, .35, .09], .042, steel, transform(-phase, px / 2, py / 2, z + offset), 1);
      lathe([[.09, 0], [.28, 0], [.3, .02], [.3, .065], [.28, .085], [.09, .085]], iron, between([0, 0, z + offset - .04], [0, 0, z + offset + .04]).matrix, 1, 32, phase + .2, Math.PI * .92);
    }
    for (let bank = 0; bank < 2; bank++) {
      const sign = bank ? 1 : -1, tilt = -sign * bankAngle, part = 2 + i * 4 + bank * 2;
      lathe([[0, -.14], [.145, -.14], [.18, -.115], [.18, .035], [.175, .065], [0, .065]], aluminium, identity, part);
      for (const y of [.007, .027, .047]) lathe([[.1805, y], [.1815, y + .009]], iron, identity, part);
      roundedBox([.09, rodLength - .11, .065], .018, steel, transform(0, 0, rodLength / 2), part + 1);
      roundedBox([.027, rodLength - .24, .009], .004, iron, transform(0, 0, rodLength / 2, -.034), part + 1);
      for (const y of [0, rodLength]) { const eye = between([0, y, -.055], [0, y, .055]); lathe([[.045, 0], [.099, 0], [.108, .015], [.108, .095], [.099, .11], [.045, .11]], steel, eye.matrix, part + 1, 32); }
      const start = bank === 0 ? Math.PI + 1.1 : 0, span = bank === 0 ? Math.PI * 2 - 2.2 : Math.PI * 2;
      lathe([[.193, .4], [.238, .4], [.248, .43], [.248, 1.055], [.193, 1.055], [.193, .4]], aluminium, bankTransform(tilt, 0, 0, z), 0, 48, start, span);
      for (let fin = 0; fin < 5; fin++) lathe([[.248, .44 + fin * .11], [.264, .44 + fin * .11], [.264, .463 + fin * .11], [.248, .463 + fin * .11]], iron, bankTransform(tilt, 0, 0, z), 0, 16, start, span);
      const intake = bankTransform(tilt, -sign * .3, 0, z);
      lathe([[.07, 1.17], [.095, 1.2], [.095, 1.38], [.111, 1.48], [.149, 1.57], [.181, 1.62], [.187, 1.635], [.181, 1.65], [.169, 1.65], [.154, 1.62], [.126, 1.56], [.091, 1.46], [.073, 1.38], [.066, 1.2]], steel, intake, 0, 36);
      cylinder(.069, .012, rubber, bankTransform(tilt, -sign * .3, 1.2, z));
      bolt(bankTransform(tilt, -sign * .37, 1.31, z + .16));
      pipe([[sign * .72, .34, z], [sign * .97, .25, z], [sign * 1.16, -.02, z + .05], [sign * 1.18, -.38, z + .16], [sign * 1.08, -.58, z + .24]], .066, titanium, 0, 28, 16);
      roundedBox([.07, .21, .22], .02, iron, transform(0, sign * .75, .3, z));
      pipe([[sign * .86, .64, z], [sign * 1.01, .71, z + .04], [sign * 1.05, .44, z + .11]], .015, rubber, 0, 16, 8);
    }
  }
  for (let bank = 0; bank < 2; bank++) {
    const sign = bank ? 1 : -1, tilt = -sign * bankAngle;
    roundedBox([.65, .18, 3.92], .045, aluminium, bankTransform(tilt, 0, 1.08, 0));
    roundedBox([.64, .027, 3.9], .012, iron, bankTransform(tilt, sign * .12, 1.185, 0));
    roundedBox([.62, .235, 3.84], .095, red, bankTransform(tilt, sign * .16, 1.31, 0));
    for (let rib = -2; rib <= 2; rib++) roundedBox([.013, .011, 3.28], .005, aluminium, bankTransform(tilt, sign * .16 + rib * .065, 1.429, 0));
    for (let i = 0; i < 6; i++) for (const x of [-.25, .25]) bolt(bankTransform(tilt, sign * .16 + x, 1.405, (i - 2.5) * .59));
    const cap = bankTransform(tilt, sign * .16, 1.43, -1.35);
    cylinder(.1, .05, rubber, cap);
    roundedBox([.13, .04, .035], .012, iron, multiply(cap, transform(0, 0, .06)));
    pipe([[sign * 1.09, -.58, -1.5], [sign * 1.15, -.66, 0], [sign * 1.18, -.61, 1.8], [sign * .97, -.53, 2.1]], .105, titanium, 0, 40, 24);
    cylinder(.055, 3.8, steel, between([0, 0, -1.9], [0, 0, 1.9]).matrix, 26 + bank);
    wheel([0, 0, 2.07], .23, 26 + bank, 28);
    for (let i = 0; i < 6; i++) cylinder(.1, .05, iron, between([.035, 0, (i - 2.5) * .59], [.035, 0, (i - 2.5) * .59 + .05]).matrix, 26 + bank);
  }
  roundedBox([.73, .58, .15], .09, aluminium, transform(0, 0, -.38, 1.94));
  wheel([0, 0, 2.18], .37, 1, 36);
  wheel([0, 0, -2.2], .49, 1, 48);
  for (const sign of [-1, 1]) {
    const headX = sign * Math.sin(bankAngle) * 1.16, headY = Math.cos(bankAngle) * 1.16 - .5;
    pipe([[sign * .3, -.5, 2.12], [headX + sign * .21, headY, 2.12], [headX, headY + .22, 2.12], [headX - sign * .21, headY, 2.12], [sign * .15, -.7, 2.12]], .019, rubber, 0, 48, 8);
    for (const y of [-.62, -.28]) bolt(between([sign * .25, y, 2.02], [sign * .25, y, 2.1]).matrix);
  }
  cylinder(.16, .39, iron, between([.57, -.55, 1.48], [.65, -.15, 1.48]).matrix);
  pipe([[.67, -.2, 1.5], [.89, -.12, 1.5], [.93, .14, 1.1]], .032, rubber, 0, 24, 12);
  roundedBox([6.8, .025, 6.3], .01, [.012, .014, .018, .8, .1, 1], transform(0, 0, -1.125));
  return new Float32Array(vertices);
}
