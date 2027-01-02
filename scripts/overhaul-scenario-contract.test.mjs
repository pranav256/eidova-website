import assert from 'node:assert/strict';
import test from 'node:test';
import { assertDownload, assertObservation, candidateScenarios, nativeLinkSelector, serviceWorkerPolicy, validateScenarios } from './overhaul-scenario-contract.mjs';

const entries = ['artistic', 'doodle', 'dithered'].map((id, i) => {
  const revision = String(i + 1).repeat(64);
  return { id, revision, siteTheme: { id, revision }, previewUrl: `/theme-assets/${id}/${revision}/source/index.html` };
});
const ids = entries.map(entry => entry.id);
const index = { revision: 'a'.repeat(64), entries: [...entries, ...Array.from({ length: 449 }, (_, i) => ({ id: 'retained-' + i }))] };
const pin = { buildId: 'explicit-test-build', indexRevision: index.revision, selectedSourceRevisions: entries.map(({ id, revision, previewUrl }) => ({ id, revision, previewUrl })) };
const candidate = (nextIndex = index, nextPin = pin) => candidateScenarios(nextIndex, ids, nextPin);
test('a theme URL change cannot conceal an unchanged rendered theme or lost user field', () => {
  assert.doesNotThrow(() => assertObservation({ attributes: { 'data-site-theme': 'dithered' } }, { attribute: 'data-site-theme', value: 'dithered' }));
  assert.throws(() => assertObservation({ attributes: { 'data-site-theme': 'artulo-default' } }, { attribute: 'data-site-theme', value: 'dithered' }));
  const captures = new Map([['draft', 'An actual field note']]);
  assert.throws(() => assertObservation({ value: '' }, { kind: 'value', sameAs: 'draft' }, captures));
});
test('captured form state uses the control value instead of textarea text content', () => {
  const captures = new Map();
  assert.doesNotThrow(() => assertObservation({ value: 'typed note', text: '' }, { value: 'typed note', capture: 'draft' }, captures));
  assert.equal(captures.get('draft'), 'typed note');
  assert.doesNotThrow(() => assertObservation({ value: '' }, { value: '', differentFrom: 'draft' }, captures));
});
test('different colors or IDs cannot pass the structural geometry assertion', () => {
  const captures = new Map([['layout', { columns: '800px', childRects: [0, 800] }]]);
  assert.throws(() => assertObservation({ layout: { columns: '800px', childRects: [0, 800] } }, { kind: 'layout', differentFrom: 'layout' }, captures));
});
test('a download event cannot pass when the note contents or source digest are wrong', () => {
  assert.throws(() => assertDownload({ bytes: 30, text: 'Wrong field note', filename: 'note.txt' }, { contains: ['My retained observation'] }));
  assert.throws(() => assertDownload({ bytes: 30, text: 'Example', sha256: 'wrong' }, { sha256: 'expected' }));
});
test('service-worker blocking is not injected into opaque standalone source documents', () => {
  const source = '/theme-assets/dithered/' + 'a'.repeat(64) + '/source/index.html?theme=dithered';
  assert.equal(serviceWorkerPolicy(source), 'allow');
  assert.equal(serviceWorkerPolicy('/docs?theme=dithered'), 'block');
  assert.equal(serviceWorkerPolicy('/theme-assets/dithered/' + 'a'.repeat(64) + '/source/script.js'), 'block');
});
test('candidate contract keeps unfinished sources and action-only timings from passing', () => {
  assert.throws(() => candidate({ ...index, entries: index.entries.map(entry => entry.id === 'dithered' ? { ...entry, siteTheme: null } : entry) }));
  const config = candidate();
  validateScenarios(config);
  assert.equal(config.baselineInteractions, false);
  assert.equal(config.expectedCandidateIdentity.buildId, pin.buildId);
  assert.equal(config.expectedCandidateIdentity.indexRevision, pin.indexRevision);
  const expectedRoutes = [
    '/themes?q=dithered&theme=artulo-default&mode=light',
    '/themes?q=dithered&theme=dithered&mode=light',
    entries.find(entry => entry.id === 'dithered').previewUrl + '?theme=dithered',
  ];
  for (const theme of ['artulo-default', 'artistic', 'doodle', 'dithered']) {
    for (const path of ['/', '/themes', '/themes/dithered', '/docs']) {
      expectedRoutes.push(`${path}?theme=${theme}&mode=light`);
    }
  }
  assert.deepEqual([...config.routes].sort(), expectedRoutes.sort());
  assert.throws(() => candidate({ ...index, entries: [...index.entries.slice(0, -1), entries[0]] }), /unique IDs/);
  assert.throws(() => candidate({ ...index, entries: index.entries.map(entry => entry.id === 'dithered' ? { ...entry, revision: 'f'.repeat(64) } : entry) }), /matching immutable source/);
});

test('candidate coverage uses native catalog search, real authored preview, and native apply/navigation controls', () => {
  const config = candidate();
  assert.equal(config.interception, false);
  assert.equal(JSON.stringify({ routes: config.routes, scenarios: config.scenarios }).includes('page-theme='), false);

  const search = config.scenarios.find(scenario => scenario.name === 'native-catalog-get-search-to-detail');
  assert.ok(search.steps.some(step => step.expect?.selector === 'form[role="search"]' && step.expect.attribute === 'method' && step.expect.value === 'get'));
  assert.ok(search.steps.some(step => step.action === 'press' && step.selector === '#theme-query' && step.value === 'Enter'));
  assert.ok(search.steps.some(step => step.action === 'click' && step.selector === 'section[aria-label="Theme catalog"] ul li h2 ' + nativeLinkSelector('/themes/dithered')));

  const preview = config.scenarios.find(scenario => scenario.name === 'real-authored-dithered-preview');
  assert.equal(preview.startPath, entries[2].previewUrl + '?theme=dithered');
  assert.ok(preview.steps.some(step => step.selector === '#query' && step.value === 'wrack'));
  assert.ok(preview.steps.some(step => step.action === 'download' && step.download?.contains?.includes('Nothing was submitted to an archive.')));

  const nativeTheme = config.scenarios.find(scenario => scenario.name === 'native-theme-apply-controls-docs-state');
  assert.ok(nativeTheme.steps.some(step => step.action === 'click' && step.selector === '.site-theme-secondary button.site-theme-button[aria-pressed]'));
  assert.ok(nativeTheme.steps.some(step => step.checks?.some(check => check.attribute === 'data-theme-revision' && check.value === entries[2].revision)));
   assert.ok(nativeTheme.steps.some(step => step.action === 'select' && step.selector === '.site-theme-appearance select'));
    assert.ok(nativeTheme.steps.some(step => step.action === 'click' && step.selector === '.site-theme-footer nav[aria-label="Explore"] ' + nativeLinkSelector('/docs')));
   assert.ok(nativeTheme.steps.some(step => step.checks?.some(check => check.selector === 'h1' && check.text === 'The manual.')));
  const history = nativeTheme.steps.filter(step => ['reload', 'back', 'forward'].includes(step.action));
  assert.deepEqual(history.map(step => step.action), ['reload', 'back', 'forward', 'reload']);
  for (const step of history) {
    assert.ok(step.checks.some(check => check.attribute === 'data-theme-readiness' && check.value === 'ready'), step.name);
  }
});

test('explicit frozen pins reject missing, changed and stale identities without dropping catalog entries', () => {
  assert.throws(() => candidateScenarios(index, ids), /Explicit frozen/);
  assert.throws(() => candidate(index, { ...pin, buildId: '' }), /build ID/);
  assert.throws(() => candidate(index, { ...pin, indexRevision: 'b'.repeat(64) }), /index revision/);
  assert.throws(() => candidate(index, { ...pin, selectedSourceRevisions: [] }), /selected source pins/);
  const stale = structuredClone(pin); stale.selectedSourceRevisions[2].revision = 'f'.repeat(64);
  assert.throws(() => candidate(index, stale), /source pin changed or is stale/);
  const changed = structuredClone(index); const source = changed.entries.find(entry => entry.id === 'dithered');
  source.revision = 'f'.repeat(64); source.siteTheme.revision = source.revision;
  source.previewUrl = `/theme-assets/dithered/${source.revision}/source/index.html`;
  assert.throws(() => candidate(changed), /source pin changed or is stale/);
  const wrongPath = structuredClone(pin); wrongPath.selectedSourceRevisions[0].previewUrl += '?stale=1';
  assert.throws(() => candidate(index, wrongPath), /source pin changed or is stale/);
  assert.throws(() => candidate({ ...index, entries: index.entries.slice(1) }), /452/);
});

test('opaque public notes clear/cancel before reload and never expect storage persistence', () => {
  const steps = candidate().scenarios.find(row => row.name === 'real-authored-dithered-preview').steps;
  assert.ok(steps[0].checks.some(check => check.text?.startsWith('Storage unavailable.')));
  const names = ['clear-requires-confirmation', 'cancel-keeps-visible-note', 'storage-blocked-refresh'];
  const sequence = steps.filter(step => names.includes(step.name));
  assert.deepEqual(sequence.map(step => step.name), names);
  const [clear, cancel, reload] = sequence;
  assert.ok(clear.checks.some(check => check.selector === '.draft-confirm' && check.visible));
  assert.equal(cancel.value, 'Escape');
  const draft = steps.find(step => step.selector === '#note-text' && step.action === 'fill');
  assert.ok(draft.value.length > 0);
  for (const step of [clear, cancel]) {
    assert.ok(step.checks.some(check => check.selector === '#note-text' && check.value === draft.value), step.name);
  }
  assert.ok(steps.some(step => step.action === 'download' && step.checks?.some(check => check.selector === '#draft-status' && check.text.includes('the unsaved note stays here until reload'))));
  assert.equal(reload, steps.find(step => step.action === 'reload'));
  assert.ok(reload.checks.some(check => check.selector === '#note-text' && check.value === '' && check.differentFrom === 'draft'));
  assert.ok(!reload.checks.some(check => check.sameAs === 'draft'));
});

test('scenario contracts reject missing observations, dangling captures, and response interception', () => {
  const scenario = steps => ({ routes: ['/'], interception: false, scenarios: [{ name: 'contract', startPath: '/', steps }] });
  assert.throws(() => validateScenarios({ routes: [], interception: false, scenarios: [{ name: 'empty-routes', startPath: '/', steps: [{ name: 'inspect', action: 'inspect', checks: [{ selector: 'main', text: 'Ready' }] }] }] }), /At least one route/);
  assert.throws(() => validateScenarios(scenario([{ name: 'unobserved', action: 'click', selector: 'button', checks: [{}] }])), /observe/);
  assert.throws(() => validateScenarios(scenario([{ name: 'click', action: 'click', selector: 'button' }])));
  assert.throws(() => validateScenarios(scenario([{ name: 'lost-state', action: 'click', selector: 'button', checks: [{ selector: 'main', sameAs: 'missing-capture' }] }])), /capture from an earlier step/);
  assert.throws(() => validateScenarios(scenario([{ name: 'locatorless', action: 'inspect', checks: [{ text: 'Ready' }] }])), /locator/);
  assert.throws(() => validateScenarios({ ...scenario([{ name: 'valid', action: 'inspect', checks: [{ selector: 'main', text: 'Ready' }] }]), interception: true }), /interception/);
});
