import assert from 'node:assert/strict';

const actions = new Set(['click', 'fill', 'press', 'select', 'reload', 'back', 'forward', 'goto', 'inspect', 'download']);
const observations = new Set(['text', 'value', 'attribute', 'count', 'open', 'enabled', 'visible', 'capture', 'sameAs', 'differentFrom', 'share', 'path']);
export function nativeLinkSelector(path) {
  assert.ok(/^\/(?:[a-z0-9-]+\/)*[a-z0-9-]*$/.test(path), 'Native link requires an exact pathname.');
  return `a:is([href="${path}"],[href^="${path}?"])`;
}

export function assertCandidatePins(index, ids, pin) {
  assert.ok(pin && typeof pin === 'object', 'Explicit frozen candidate pins are required.');
  assert.match(pin.buildId ?? '', /^[a-zA-Z0-9_-]{8,64}$/, 'A frozen build ID is required.');
  assert.match(pin.indexRevision ?? '', /^[a-f\d]{64}$/, 'A frozen index revision is required.');
  assert.equal(index.revision, pin.indexRevision, 'Frozen index revision changed or is stale.');
  assert.equal(index.entries?.length, 452, 'Keep all 452 catalog identities.');
  const byId = new Map(index.entries.map(entry => [entry.id, entry]));
  assert.equal(byId.size, index.entries.length, 'Source entries must have unique IDs.');
  assert.ok(ids.length && new Set(ids).size === ids.length, 'Selected source IDs must be nonempty and unique.');
  assert.deepEqual(pin.selectedSourceRevisions?.map(entry => entry.id), ids, 'Explicit selected source pins must match the selected IDs and order.');
  for (const id of ids) {
    const entry = byId.get(id);
    assert.ok(entry?.siteTheme && /^[a-f\d]{64}$/.test(entry.revision)
      && entry.siteTheme.id === id && entry.siteTheme.revision === entry.revision
      && entry.previewUrl === `/theme-assets/${id}/${entry.revision}/source/index.html`, id + ': require a matching immutable source and adapter.');
    assert.deepEqual(pin.selectedSourceRevisions.find(entry => entry.id === id), { id, revision: entry.revision, previewUrl: entry.previewUrl }, id + ': frozen source pin changed or is stale.');
  }
}

export function serviceWorkerPolicy(route) {
  const path = new URL(route, 'https://eidova.invalid').pathname;
  return /^\/theme-assets\/[a-z0-9-]+\/[a-f\d]{64}\/source\/index\.html$/.test(path) ? 'allow' : 'block';
}

export function validateScenarios(config) {
  assert.ok(Array.isArray(config.routes) && config.routes.length && Array.isArray(config.scenarios) && config.scenarios.length, 'At least one route and scenario are required.');
  assert.equal(config.interception, false, 'Performance scenarios must use real responses; response interception is not allowed.');
  for (const route of config.routes) assert.ok(typeof route === 'string' && route.startsWith('/') && !route.startsWith('//'), 'Routes must be same-origin paths.');
  for (const scenario of config.scenarios) {
    assert.ok(scenario.name && scenario.startPath?.startsWith('/') && !scenario.startPath.startsWith('//') && Array.isArray(scenario.steps) && scenario.steps.length);
    const startUrl = new URL(scenario.startPath, 'https://eidova.invalid');
    assert.equal(startUrl.origin, 'https://eidova.invalid', scenario.name + ': start path must stay same-origin.');
    const captures = new Set();
    for (const step of scenario.steps) {
      assert.ok(step.name && actions.has(step.action), 'Every phase needs a name and supported action.');
      const checks = step.checks ?? (step.expect ? [step.expect] : []);
      assert.ok(checks.length, step.name + ': missing completion postcondition.');
      for (const check of checks) {
        assert.ok(check && typeof check === 'object' && Object.keys(check).some(key => observations.has(key)), step.name + ': postcondition must observe rendered state, URL or downloaded output.');
        if (check.selector !== undefined) assert.ok(typeof check.selector === 'string' && check.selector.length, step.name + ': observation locator must be nonempty.');
        if (['text', 'value', 'attribute', 'count', 'open', 'enabled', 'visible', 'capture', 'sameAs', 'differentFrom'].some(key => check[key] !== undefined)) assert.ok(check.selector, step.name + ': rendered-state postconditions require an observation locator.');
        if (check.path !== undefined) assert.ok(typeof check.path === 'string' && check.path.startsWith('/') && !check.path.startsWith('//'), step.name + ': expected route must be a same-origin path.');
        if (check.share) {
          assert.ok(check.share.theme && check.share.path?.startsWith('/') && !check.share.path.startsWith('//'), step.name + ': share requires theme and exact path.');
          if (check.share.mode !== undefined) assert.ok(['system', 'light', 'dark'].includes(check.share.mode), step.name + ': invalid share mode.');
        }
        if (check.sameAs || check.differentFrom) assert.ok(captures.has(check.sameAs ?? check.differentFrom), step.name + ': comparison requires a capture from an earlier step.');
        if (check.capture) captures.add(check.capture);
      }
      if (['click', 'fill', 'press', 'select', 'download'].includes(step.action)) assert.ok(step.selector, step.name + ': missing control locator.');
      if (step.action === 'goto') assert.ok(typeof step.path === 'string' && step.path.startsWith('/') && !step.path.startsWith('//'), step.name + ': navigation must use a same-origin path.');
      if (step.action === 'download') assert.ok(step.download?.contains?.length || step.download?.sha256, 'A download requires byte/content validation.');
    }
  }
}

export function assertObservation(observed, expected, captures = new Map()) {
  if (expected.text !== undefined) assert.ok(observed.text.includes(expected.text), 'Expected text is missing: ' + expected.text);
  if (expected.value !== undefined && !expected.attribute) assert.equal(observed.value, expected.value, 'Entered value was lost or changed.');
  if (expected.attribute) assert.equal(observed.attributes[expected.attribute], expected.value, 'Rendered attribute does not match.');
  if (expected.count !== undefined) assert.equal(observed.count, expected.count, 'Unexpected result/control count.');
  if (expected.open !== undefined) assert.equal(observed.open, expected.open, 'Record disclosure state does not match.');
  if (expected.enabled !== undefined) assert.equal(observed.enabled, expected.enabled, 'Control is not ready for input.');
  const value = expected.kind === 'layout' ? observed.layout : expected.kind === 'value' || expected.value !== undefined ? observed.value : observed.text;
  if (expected.capture) captures.set(expected.capture, value);
  if (expected.sameAs) { assert.ok(captures.has(expected.sameAs), 'Missing prior capture: ' + expected.sameAs); assert.deepEqual(value, captures.get(expected.sameAs), 'Existing content or user state changed.'); }
  if (expected.differentFrom) { assert.ok(captures.has(expected.differentFrom), 'Missing prior layout capture.'); assert.notDeepEqual(value, captures.get(expected.differentFrom), 'Theme selection did not change the measured structure.'); }
}

export function assertDownload(download, expectation) {
  assert.ok(download.bytes > 0, 'Downloaded file is empty.');
  if (expectation.sha256) assert.equal(download.sha256, expectation.sha256, 'Downloaded revision/digest does not match.');
  if (expectation.filenameIncludes) assert.ok(download.filename.includes(expectation.filenameIncludes));
  for (const text of expectation.contains || []) assert.ok(download.text.includes(text), 'Downloaded content missing: ' + text);
}

export function candidateScenarios(index, ids, candidatePin) {
  assertCandidatePins(index, ids, candidatePin);
  const { entries } = index;
  const byId = new Map(entries.map(entry => [entry.id, entry]));
  const dithered = byId.get('dithered');
  assert.ok(dithered?.previewUrl && ids.includes('dithered'), 'Dithered source is required for its real editable-field workflow.');
  const theme = (id, revision) => [
    { selector: '.site-theme-frame', attribute: 'data-site-theme', value: id },
    ...(revision ? [{ selector: '.site-theme-frame', attribute: 'data-theme-revision', value: revision }] : []),
  ];
  const fieldText = 'Sample field note: the shaded rim stayed wet after the path dried.';
  const standalone = [
    { name: 'preview-ready', action: 'inspect', checks: [{ selector: 'h1', text: 'Keep an eye on the shore.' }, { selector: '#archive-controls', enabled: true }, { selector: '#note-fields', enabled: true }, { selector: '#draft-status', text: 'Storage unavailable. Download your note before leaving or reloading.' }] },
    { name: 'search-sample-record', action: 'fill', selector: '#query', value: 'wrack', checks: [{ selector: '.record:not([hidden])', count: 1 }, { selector: '#result-count', text: '1 of 6 sample observations' }] },
    { name: 'empty-result-recovery', action: 'fill', selector: '#query', value: 'no-record-can-match-this', checks: [{ selector: '.record:not([hidden])', count: 0 }, { selector: '#empty-results', visible: true }, { selector: '#result-count', text: '0 of 6 sample observations' }] },
    { name: 'clear-search', action: 'click', selector: '#clear-filters', checks: [{ selector: '.record:not([hidden])', count: 6 }, { selector: '#query', value: '' }] },
    { name: 'filter-habitat', action: 'select', selector: '#habitat', value: 'saltmarsh', checks: [{ selector: '.record:not([hidden])', count: 1 }, { selector: '#record-reeds', visible: true }] },
    { name: 'open-reader-by-keyboard', action: 'press', selector: '#record-reeds summary', value: 'Enter', checks: [{ selector: '#record-reeds', open: true }] },
    { name: 'note-date', action: 'fill', selector: '#note-date', value: '2026-11-30', checks: [{ selector: '#note-date', value: '2026-11-30' }] },
    { name: 'note-habitat', action: 'select', selector: '#note-habitat', value: 'Saltmarsh', checks: [{ selector: '#note-habitat', value: 'Saltmarsh' }] },
    { name: 'note-place', action: 'fill', selector: '#note-place', value: 'Firm path by the reed bed', checks: [{ selector: '#note-place', value: 'Firm path by the reed bed' }] },
    { name: 'note-text', action: 'fill', selector: '#note-text', value: fieldText, checks: [{ selector: '#note-text', value: fieldText, capture: 'draft' }, { selector: '#draft-status', text: 'Storage unavailable. Download your note before leaving or reloading.' }] },
    { name: 'download-exact-field-note', action: 'download', selector: '#note-form button[type="submit"]', download: { filenameIncludes: '2026-11-30', contains: [fieldText, 'Saltmarsh', 'Nothing was submitted to an archive.'] }, checks: [{ selector: '#note-text', value: fieldText }, { selector: '#draft-status', text: 'Download prepared. Nothing was sent; the unsaved note stays here until reload.' }] },
    { name: 'clear-requires-confirmation', action: 'click', selector: '#clear-draft', checks: [{ selector: '.draft-confirm', visible: true }, { selector: '#note-text', value: fieldText }] },
    { name: 'cancel-keeps-visible-note', action: 'press', selector: '.draft-confirm button:first-of-type', value: 'Escape', checks: [{ selector: '#note-text', value: fieldText }] },
    { name: 'storage-blocked-refresh', action: 'reload', checks: [{ selector: '#note-text', value: '', differentFrom: 'draft' }, { selector: '#draft-status', text: 'Storage unavailable. Download your note before leaving or reloading.' }] },
  ];
  const ditheredRevision = dithered.revision;
  const detailCopyCapture = 'native-detail-design-content';
  const defaultLayoutCapture = 'native-default-header-layout';
  const afterLayoutCapture = 'native-dithered-header-layout';
  const candidateScenarios = [
    { name: 'native-catalog-get-search-to-detail', startPath: '/themes?theme=eidova-default&mode=light', steps: [
      { name: 'verify-native-search-form-method', action: 'inspect', expect: { selector: 'form[role="search"]', attribute: 'method', value: 'get' } },
      { name: 'enter-search-query', action: 'fill', selector: '#theme-query', value: 'dithered', checks: [{ selector: '#theme-query', value: 'dithered' }] },
      { name: 'submit-native-get-search', action: 'press', selector: '#theme-query', value: 'Enter', checks: [
        { path: '/themes', selector: '#theme-query', value: 'dithered' },
        { selector: 'section[aria-label="Theme catalog"] ul li h2 ' + nativeLinkSelector('/themes/dithered'), text: 'Dithered' },
        { selector: 'section[aria-label="Theme catalog"] ul li h2 ' + nativeLinkSelector('/themes/dithered'), count: 1 },
      ] },
      { name: 'open-canonical-theme-detail', action: 'click', selector: 'section[aria-label="Theme catalog"] ul li h2 ' + nativeLinkSelector('/themes/dithered'), checks: [
        { path: '/themes/dithered' },
        ...theme('eidova-default', '1'),
        { selector: '.site-theme-frame', attribute: 'data-appearance', value: 'light' },
        { selector: 'h1', text: 'Dithered' },
        { selector: '.site-theme-secondary', text: dithered.revision },
      ] },
    ] },
    { name: 'real-authored-dithered-preview', startPath: dithered.previewUrl + '?theme=dithered', steps: standalone },
    { name: 'native-theme-apply-controls-docs-state', startPath: '/themes/dithered?theme=eidova-default&mode=light', steps: [
      { name: 'capture-unmodified-detail-content-and-layout', action: 'inspect', checks: [
        { selector: 'section[aria-labelledby="theme-character-heading"]', capture: detailCopyCapture },
        { selector: '.site-theme-header > header', kind: 'layout', capture: defaultLayoutCapture },
      ] },
      { name: 'apply-authored-theme-on-detail', action: 'click', selector: '.site-theme-secondary button.site-theme-button[aria-pressed]', checks: [
        ...theme('dithered', ditheredRevision),
        { selector: '.site-theme-frame', attribute: 'data-theme-readiness', value: 'ready' },
        { selector: 'section[aria-labelledby="theme-character-heading"]', sameAs: detailCopyCapture },
        { selector: '.site-theme-header > header', kind: 'layout', capture: afterLayoutCapture, differentFrom: defaultLayoutCapture },
      ] },
      { name: 'open-design-settings', action: 'click', selector: '.design-menu summary', checks: [{ selector: '.site-theme-current', text: 'Dithered' }] },
      { name: 'change-native-theme-appearance', action: 'select', selector: '.site-theme-appearance select', value: 'dark', checks: [
        { selector: '.site-theme-frame', attribute: 'data-appearance', value: 'dark' },
        ...theme('dithered', ditheredRevision),
        { selector: '.site-theme-header > header', kind: 'layout', sameAs: afterLayoutCapture },
      ] },
      { name: 'navigate-to-docs-with-selection', action: 'click', selector: '.site-theme-footer nav[aria-label="Explore"] ' + nativeLinkSelector('/docs'), checks: [
        { path: '/docs', selector: 'h1', text: 'The manual.' },
        { selector: '.design-menu', open: false },
        ...theme('dithered', ditheredRevision),
        { selector: '.site-theme-frame', attribute: 'data-theme-readiness', value: 'ready' },
        { selector: '.site-theme-frame', attribute: 'data-appearance', value: 'dark' },
      ] },
      { name: 'capture-docs-content', action: 'inspect', checks: [{ selector: '#main-content', capture: 'native-docs-copy' }] },
      { name: 'reload-docs-with-selected-revision', action: 'reload', checks: [{ selector: 'h1', text: 'The manual.' }, { selector: '.design-menu', open: false }, ...theme('dithered', ditheredRevision), { selector: '.site-theme-frame', attribute: 'data-theme-readiness', value: 'ready' }, { selector: '.site-theme-frame', attribute: 'data-appearance', value: 'dark' }] },
      { name: 'history-back-to-themed-detail', action: 'back', checks: [{ path: '/themes/dithered', selector: 'h1', text: 'Dithered' }, { selector: '.design-menu', open: false }, ...theme('dithered', ditheredRevision), { selector: '.site-theme-frame', attribute: 'data-theme-readiness', value: 'ready' }, { selector: '.site-theme-frame', attribute: 'data-appearance', value: 'dark' }] },
      { name: 'history-forward-to-themed-docs', action: 'forward', checks: [{ path: '/docs', selector: 'h1', text: 'The manual.' }, { selector: '.design-menu', open: false }, ...theme('dithered', ditheredRevision), { selector: '.site-theme-frame', attribute: 'data-theme-readiness', value: 'ready' }, { selector: '.site-theme-frame', attribute: 'data-appearance', value: 'dark' }] },
      { name: 'open-settings-on-docs', action: 'click', selector: '.design-menu summary', checks: [{ selector: '.site-theme-current', text: 'Dithered' }] },
      { name: 'reset-through-global-theme-controls', action: 'click', selector: 'button.site-theme-button:has-text("Reset website design")', checks: [
        ...theme('eidova-default'),
        { selector: '.site-theme-frame', attribute: 'data-theme-revision', value: '1' },
        { selector: '.site-theme-frame', attribute: 'data-theme-readiness', value: 'ready' },
        { selector: '.site-theme-frame', attribute: 'data-appearance', value: 'dark' },
        { selector: '#main-content', sameAs: 'native-docs-copy' },
      ] },
      { name: 'reload-with-reset-selection', action: 'reload', checks: [{ selector: 'h1', text: 'The manual.' }, ...theme('eidova-default'), { selector: '.site-theme-frame', attribute: 'data-theme-revision', value: '1' }, { selector: '.site-theme-frame', attribute: 'data-theme-readiness', value: 'ready' }, { selector: '.site-theme-frame', attribute: 'data-appearance', value: 'dark' }] },
    ] },
  ];
  const routeSelections = ['eidova-default', ...ids].flatMap(id => [
    '/?theme=' + id + '&mode=light',
    '/themes?theme=' + id + '&mode=light',
    '/themes/dithered?theme=' + id + '&mode=light',
    '/docs?theme=' + id + '&mode=light',
  ]);
  return { schemaVersion: 1, baselineInteractions: false, interception: false, defaultTheme: 'eidova-default', enforceSelectedAssets: true,
    expectedCandidateIdentity: { ...candidatePin, qualification: 'Expected caller-pinned local candidate; the main-owned browser runner must compare actual served build/index/source identity before executing. This contract is not a readiness probe.' },
    routes: [...new Set([...routeSelections, '/themes?q=dithered&theme=eidova-default&mode=light', '/themes?q=dithered&theme=dithered&mode=light', dithered.previewUrl + '?theme=dithered'])],
    selectedSourceRevisions: ids.map(id => ({ id, revision: byId.get(id).revision, previewUrl: byId.get(id).previewUrl })),
    scenarios: candidateScenarios,
    baselineQualification: { source: 'scripts/overhaul-browser-lab.mjs::runBaselineInteractions', legacyStartPath: '/playground?page-theme=arc&mode=light', limitation: 'Legacy theme-picker actions and palette-only switch are development baseline diagnostics; that helper records structural whole-site switching as unmeasured.' },
    coverage: { integrity: 'Sampled real public route and source revisions; use overhaul-public-contracts for exhaustive expected-ID checks.',
      nativeCatalog: 'GET search submits through the real /themes form and opens the canonical Dithered detail. The prior /playground?page-theme=... theme-picker scenario is baseline-only.',
      themeState: 'ApplyThemeButton applies the real adapter; ThemeControls changes appearance, navigation carries the selection into Docs, and reset preserves Docs content and mode.',
       standalone: 'Direct opaque Dithered source exercises search, disclosure, honest storage denial, local download, clear/cancel and unsaved-note loss on reload. Normal-origin storage persistence stays in the standalone owner harness; no injected storage or response interception.',
      measurements: 'The existing lab records route-load request bytes; per-action elapsed/task samples do not isolate request-byte deltas. Main must pin build and generated-index identity before execution.',
      fieldP75: 'unverified', clientCoverage: 'One installed Chromium browser only.' } };
}
