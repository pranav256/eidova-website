import assert from 'node:assert/strict';
import test from 'node:test';
import { engineGeometry, enginePose, rodLength, enginePartCount, engineVertexStride } from './engine-geometry.js';

test('detailed engine mesh has finite positions, unit normals and independent mechanical parts', () => {
  const mesh = engineGeometry();
  assert.equal(mesh.length % (engineVertexStride * 3), 0);
  assert.ok(mesh.length / engineVertexStride > 50000);
  assert.ok(mesh.length / engineVertexStride < 300000, 'Keep the procedural mesh within its triangle budget');
  const parts = new Set();
  for (let i = 0; i < mesh.length; i += engineVertexStride) {
    for (let j = 0; j < engineVertexStride; j++) assert.ok(Number.isFinite(mesh[i + j]));
    assert.ok(Math.abs(Math.hypot(...mesh.subarray(i + 3, i + 6)) - 1) < .00001);
    for (let j = 6; j < 12; j++) assert.ok(mesh[i + j] >= 0 && mesh[i + j] <= 1);
    const part = mesh[i + 12];
    assert.equal(part, Math.floor(part));
    assert.ok(part >= 0 && part < enginePartCount);
    parts.add(part);
  }
  assert.equal(parts.size, enginePartCount);
  assert.equal([...parts].filter(part => part >= 2 && part < 26 && part % 2 === 0).length, 12);
  assert.deepEqual(engineGeometry(), mesh);
});

test('each rod stays attached to its piston throughout the four-stroke cycle', () => {
  for (let step = 0; step <= 144; step++) {
    const pose = enginePose(step * Math.PI / 36);
    assert.ok([...pose].every(Number.isFinite));
    for (let piston = 2; piston < 26; piston += 2) {
      const rod = (piston + 1) * 16;
      for (let axis = 0; axis < 3; axis++) {
        const endpoint = pose[rod + 12 + axis] + pose[rod + 4 + axis] * rodLength;
        assert.ok(Math.abs(endpoint - pose[piston * 16 + 12 + axis]) < .000001);
      }
    }
  }
  const start = enginePose(0), end = enginePose(Math.PI * 4);
  for (let i = 0; i < start.length; i++) assert.ok(Math.abs(start[i] - end[i]) < .000001);
});

test('camshaft gears turn at half crankshaft speed while both banks reciprocate', () => {
  const start = enginePose(0), quarter = enginePose(Math.PI / 2), revolution = enginePose(Math.PI * 2);
  for (const part of [1, 26, 27]) assert.notDeepEqual(start.subarray(part * 16, part * 16 + 12), quarter.subarray(part * 16, part * 16 + 12));
  for (const part of [26, 27]) assert.notDeepEqual(start.subarray(part * 16, part * 16 + 12), revolution.subarray(part * 16, part * 16 + 12));
  for (let part = 2; part < 26; part += 2) assert.notEqual(start[part * 16 + 13], quarter[part * 16 + 13]);
});
