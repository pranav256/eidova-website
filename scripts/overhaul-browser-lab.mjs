import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { cpus, freemem, loadavg, platform, totalmem } from 'node:os';
import { createHash } from 'node:crypto';
import { chromium, expect } from '@playwright/test';
import { browserLaunchOptions } from './verification-config.mjs';
import { assertDownload, assertObservation, serviceWorkerPolicy, validateScenarios } from './overhaul-scenario-contract.mjs';
import { requireNextProduction } from './overhaul-public-contracts.mjs';
import { assertImagesDecoded, prepareLazyImages } from './overhaul-image-readiness.mjs';

const origin = new URL(process.env.REVIEW_URL || 'http://127.0.0.1:5173').origin;
assert.ok(process.env.OVERHAUL_EVIDENCE_DIR, 'Set OVERHAUL_EVIDENCE_DIR to an owned output directory.');
const output = resolve(process.env.OVERHAUL_EVIDENCE_DIR);
const repetitions = Number(process.env.OVERHAUL_REPETITIONS || 1);
assert.ok(Number.isInteger(repetitions) && repetitions > 0 && repetitions <= 20);
const label = process.env.OVERHAUL_LABEL || 'development-baseline';
const config = process.env.OVERHAUL_SCENARIOS
  ? JSON.parse(await readFile(process.env.OVERHAUL_SCENARIOS, 'utf8'))
  : { routes: ['/', '/docs', '/resources', '/playground'], baselineInteractions: true };
if (config.scenarios) validateScenarios(config);
const profiles = [
  { name: 'desktop', viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1, cpu: 1, network: null },
  { name: 'mobile', viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, cpu: 4,
    network: { offline: false, latency: 150, downloadThroughput: 200000, uploadThroughput: 93750, connectionType: 'cellular4g' } },
].filter(profile => !process.env.OVERHAUL_PROFILE || profile.name === process.env.OVERHAUL_PROFILE);
assert.ok(profiles.length, 'OVERHAUL_PROFILE must be desktop or mobile.');

function git(...args) {
  try { return execFileSync('git', args, { encoding: 'utf8' }).trim(); }
  catch { return 'unavailable'; }
}
function host() {
  const cpuList = cpus();
  return { at: new Date().toISOString(), platform: platform(), cpu: cpus()[0]?.model,
    logicalCpus: cpuList.length, totalMemoryBytes: totalmem(), freeMemoryBytes: freemem(),
    cpuTimesMs: cpuList.reduce((total, cpu) => Object.fromEntries(Object.keys(total).map(key => [key, total[key] + cpu.times[key]])), { user: 0, nice: 0, sys: 0, idle: 0, irq: 0 }),
    osLoadAverage: platform() === 'win32' ? null : loadavg(),
    loadLimit: 'Other application and worker activity is not controlled by this harness.' };
}
function publicUrl(value) {
  const url = new URL(value);
  if (url.origin !== origin) { url.search = ''; url.hash = ''; }
  return url.href;
}
function observe() {
  const state = { lcp: null, cls: 0, shifts: [], interactions: {}, longTaskMs: 0, unsupported: [] };
  window.__overhaulLab = state;
  for (const type of ['largest-contentful-paint', 'layout-shift', 'event', 'longtask']) {
    if (!PerformanceObserver.supportedEntryTypes.includes(type)) { state.unsupported.push(type); continue; }
    new PerformanceObserver(list => {
      for (const entry of list.getEntries()) {
        if (type === 'largest-contentful-paint') state.lcp = entry.startTime;
        if (type === 'longtask') state.longTaskMs += entry.duration;
        if (type === 'event' && entry.interactionId) {
          state.interactions[entry.interactionId] = Math.max(state.interactions[entry.interactionId] || 0, entry.duration);
        }
        if (type === 'layout-shift' && !entry.hadRecentInput) {
          state.shifts.push({ start: entry.startTime, value: entry.value });
          let max = 0, sum = 0, start = 0, last = 0;
          for (const shift of state.shifts) {
            if (shift.start - last > 1000 || shift.start - start > 5000) { start = shift.start; sum = 0; }
            sum += shift.value; last = shift.start; max = Math.max(max, sum);
          }
          state.cls = max;
        }
      }
    }).observe(type === 'event' ? { type, buffered: true, durationThreshold: 16 } : { type, buffered: true });
  }
}
async function rendered(page) {
  await page.locator('main').first().waitFor({ timeout: 30000 });
  await page.locator('h1').first().waitFor({ timeout: 30000 });
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}
async function snapshot(page) {
  return page.evaluate(() => {
    const state = window.__overhaulLab;
    return { title: document.title, url: location.href, timeOrigin: performance.timeOrigin,
      viewport: { width: innerWidth, height: innerHeight, dpr: devicePixelRatio },
      heading: document.querySelector('h1')?.textContent,
      activeFont: getComputedStyle(document.querySelector('h1') || document.body).fontFamily,
      loadedFontFaces: [...document.fonts].filter(font => font.status === 'loaded').map(font => ({ family: font.family, weight: font.weight })),
      theme: { ...document.documentElement.dataset }, horizontalOverflow: document.documentElement.scrollWidth > innerWidth,
      navigation: performance.getEntriesByType('navigation').map(entry => entry.toJSON()),
      resources: performance.getEntriesByType('resource').map(entry => ({ name: entry.name, initiatorType: entry.initiatorType,
        duration: entry.duration, transferSize: entry.transferSize, encodedBodySize: entry.encodedBodySize, decodedBodySize: entry.decodedBodySize })),
      lab: state ? { lcpMs: state.lcp, clsSessionWindow: state.cls,
        interactionDurationsMs: Object.values(state.interactions), longTaskTotalMs: state.longTaskMs,
        unsupported: state.unsupported, eventTimingThresholdMs: 16,
        interactionQualification: 'Observed Event Timing interaction durations for exercised inputs; not field INP.' } : null,
      iframeCount: document.querySelectorAll('iframe').length };
  });
}
async function metrics(cdp) {
  const result = await cdp.send('Performance.getMetrics');
  return Object.fromEntries(result.metrics.map(metric => [metric.name, metric.value]));
}
async function phase(page, cdp, samples, name, action, postcondition) {
  const before = await metrics(cdp);
  const beforeTimeOrigin = await page.evaluate(() => performance.timeOrigin);
  const started = performance.now();
  const result = { name, status: 'failed', startedAt: new Date().toISOString() };
  try {
    await action();
    await postcondition();
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    result.elapsedMs = performance.now() - started;
    result.status = 'passed';
  } catch (error) { result.error = error.message; result.elapsedMs = null; }
  const after = await metrics(cdp);
  const sameDocument = beforeTimeOrigin === await page.evaluate(() => performance.timeOrigin);
  result.rendererTaskDurationMs = sameDocument ? (after.TaskDuration - before.TaskDuration) * 1000 : null;
  result.rendererTaskScope = sameDocument ? 'CDP renderer task duration delta; not OS CPU' : 'Unmeasured across document transition';
  result.sampledJsHeapUsedBytes = after.JSHeapUsedSize;
  result.state = await snapshot(page);
  samples.push(result);
  return result.status === 'passed';
}
async function runBaselineInteractions(page, cdp, samples) {
  await page.goto(origin + '/playground?page-theme=arc&mode=light', { waitUntil: 'domcontentloaded' });
  await rendered(page);
  if (!await phase(page, cdp, samples, 'catalog-open',
    () => page.locator('.theme-picker-trigger').click(),
    () => page.getByRole('dialog', { name: 'Choose a theme', exact: true }).waitFor())) return;
  const search = page.getByRole('searchbox', { name: 'Search page themes', exact: true });
  if (!await phase(page, cdp, samples, 'catalog-search', () => search.fill('recent-i50sj5g'),
    async () => {
      await page.waitForFunction(() => document.querySelectorAll('.theme-website-choice').length === 1);
      assert.match(await page.locator('.theme-website-choice').getAttribute('aria-label'), /Eidova Design Almanac/);
    })) return;
  if (!await phase(page, cdp, samples, 'preview-open', () => page.locator('.theme-website-choice').click(),
    () => page.locator('.pg-original-preview .resource-file-preview[data-preview-loaded="true"]').waitFor({ timeout: 30000 }))) return;
  await phase(page, cdp, samples, 'source-reader-open', () => page.getByRole('button', { name: 'Read source & components', exact: true }).click(),
    async () => { await page.getByLabel('File', { exact: true }).waitFor(); assert.ok((await page.locator('.resource-file-content').textContent()).length > 100); });
  await page.keyboard.press('Escape');
  await page.locator('.theme-picker-trigger').click();
  await search.fill('linear-quality');
  await phase(page, cdp, samples, 'palette-preview-switch',
    () => page.getByRole('button', { name: 'Apply page theme: Linear Quality', exact: true }).click(),
    () => page.waitForFunction(() => document.documentElement.dataset.pageTheme === 'linear-quality'));
  samples.push({ name: 'structural-whole-site-switch', status: 'unmeasured', reason: 'Existing baseline isolates palettes in Playground; no whole-site composition switch exists.' });
  await phase(page, cdp, samples, 'connected-navigation',
    () => page.locator('.desktop-navigation').getByRole('link', { name: 'Docs', exact: true }).click(),
    async () => { await page.getByRole('heading', { name: 'The manual.', exact: true }).waitFor(); assert.equal(new URL(page.url()).pathname, '/docs'); });
}
async function runScenario(page, cdp, samples, scenario) {
  await page.goto(new URL(scenario.startPath || '/', origin).href, { waitUntil: 'domcontentloaded' });
  await rendered(page);
  const nativeFrame = page.locator('.site-theme-frame');
  if (await nativeFrame.count()) {
    await page.locator('.site-theme-frame[data-theme-readiness="ready"]').first().waitFor({ timeout: 30000 });
    try { await page.waitForLoadState('networkidle', { timeout: 5000 }); } catch {}
  }
  const captures = new Map();
  const targetFor = check => check.frame ? page.frameLocator(check.frame).locator(check.selector) : page.locator(check.selector || 'main');
  async function checkCompletion(check) {
    if (check.path) assert.equal(new URL(page.url()).pathname, check.path);
    if (check.share) {
      await expect(page.locator('.site-theme-status')).toContainText(/Link copied\.|Select and copy this link\./);
      const fallback = page.locator('.site-theme-share input');
      let href;
      if (await fallback.count()) href = await fallback.inputValue();
      else href = await page.evaluate(() => navigator.clipboard.readText());
      const shared = new URL(href);
      assert.equal(shared.searchParams.get('theme'), check.share.theme);
      assert.equal(shared.pathname, check.share.path);
      if (check.share.mode !== undefined) assert.equal(shared.searchParams.get('mode'), check.share.mode);
      if (check.share.preview) assert.equal(shared.searchParams.get('preview'), check.share.preview);
      return;
    }
    const locator = targetFor(check);
    if (check.count !== undefined) await expect(locator).toHaveCount(check.count);
    else await locator.waitFor({ state: check.visible === false ? 'hidden' : 'visible', timeout: 30000 });
    if (check.visible === false) return;
    if (check.enabled !== undefined) await expect(locator).toBeEnabled({ enabled: check.enabled });
    if (check.attribute) await expect(locator).toHaveAttribute(check.attribute, check.value, { timeout: 30000 });
    if (check.open !== undefined) await expect(locator).toHaveJSProperty('open', check.open);
    if (check.text !== undefined) await expect(locator).toContainText(check.text);
    if (check.value !== undefined && !check.attribute) await expect(locator).toHaveValue(check.value);
    if (check.count !== undefined) { assertObservation({ count: await locator.count() }, check, captures); return; }
    const observed = await locator.evaluate((node, attribute) => {
      const style = getComputedStyle(node), parent = node.getBoundingClientRect();
      return { text: node.textContent.replace(/\s+/g, ' ').trim(), value: 'value' in node ? node.value : undefined,
        open: 'open' in node ? node.open : undefined, enabled: !node.disabled,
        attributes: attribute ? { [attribute]: node.getAttribute(attribute) } : {},
        layout: { columns: style.gridTemplateColumns, flow: style.display,
          children: [...node.children].map(child => { const rect = child.getBoundingClientRect(); return { slot: child.getAttribute('data-theme-slot'),
            x: Math.round(rect.x - parent.x), width: Math.round(rect.width) }; }) } };
    }, check.attribute);
    assertObservation(observed, check, captures);
  }
  for (const step of scenario.steps) {
    let downloaded;
    const ok = await phase(page, cdp, samples, step.name, async () => {
      const locator = step.selector ? targetFor(step) : null;
      if (step.action === 'click') await locator.click();
      else if (step.action === 'fill') await locator.fill(step.value);
      else if (step.action === 'press') await locator.press(step.value);
      else if (step.action === 'select') await locator.selectOption(step.value);
      else if (step.action === 'reload') await page.reload({ waitUntil: 'domcontentloaded' });
      else if (step.action === 'back') await page.goBack({ waitUntil: 'domcontentloaded' });
      else if (step.action === 'forward') await page.goForward({ waitUntil: 'domcontentloaded' });
      else if (step.action === 'goto') await page.goto(new URL(step.path, origin).href, { waitUntil: 'domcontentloaded' });
      else if (step.action === 'inspect') return;
      else if (step.action === 'download') {
        const pending = page.waitForEvent('download');
        await locator.click();
        const download = await pending;
        assert.equal(await download.failure(), null, 'The file download failed.');
        const bytes = await readFile(await download.path());
        downloaded = { bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex'), text: bytes.toString('utf8'), filename: download.suggestedFilename() };
      }
      else throw new Error('Unknown scenario action: ' + step.action);
    }, async () => {
      if (step.action === 'download') assertDownload(downloaded, step.download);
      for (const check of step.checks || [step.expect]) await checkCompletion(check);
    });
    if (downloaded) samples.at(-1).download = { bytes: downloaded.bytes, sha256: downloaded.sha256, filename: downloaded.filename };
    samples.at(-1).scenario = scenario.name;
    if (!ok) break;
  }
}

await mkdir(output, { recursive: true });
const readiness = await fetch(origin, { signal: AbortSignal.timeout(10000) });
const html = await readiness.text();
assert.equal(readiness.status, 200);
assert.match(html, /Eidova/i, 'Expected Eidova host; refusing an unrelated listener.');
let servedIdentity = null;
const buildCurrencyOptions = { origin,
  mode: config.expectedCandidateIdentity || !config.baselineInteractions ? 'candidate' : 'baseline',
  expectedBuildId: config.expectedCandidateIdentity?.buildId ?? process.env.WEBSITE_EXPECTED_BUILD_ID };
const buildCurrency = await requireNextProduction(buildCurrencyOptions);
if (config.expectedCandidateIdentity) {
  const expected = config.expectedCandidateIdentity;
  const indexResponse = await fetch(new URL('/theme-assets/index.json', origin), { signal: AbortSignal.timeout(10000) });
  assert.equal(indexResponse.status, 200, 'Expected the public theme index to be served.');
  const index = await indexResponse.json();
  assert.equal(index.revision, expected.indexRevision, 'Expected the served theme index revision.');
  servedIdentity = { ...buildCurrency, indexRevision: index.revision, qualification: expected.qualification };
}
else servedIdentity = buildCurrency;
const receipt = { schemaVersion: 1, label, origin, marker: 'eidova-agent-6-' + Date.now(), startedAt: new Date().toISOString(),
  source: { head: git('rev-parse', 'HEAD'), workingStatus: git('status', '--short'), buildKind: process.env.OVERHAUL_BUILD_KIND || 'development',
    buildQualification: process.env.OVERHAUL_BUILD_QUALIFICATION || 'Development server; no production build or frozen-source identity established.' },
  runtime: { node: process.version, browserExecutable: browserLaunchOptions().executablePath || browserLaunchOptions().channel },
  conditions: { repetitions, profiles, cache: 'New isolated context for every route/repetition; HTTP cache disabled via CDP; service workers blocked for Eidova pages, not injected into opaque immutable website source pages.',
    interception: false, userViewportObserved: false, method: 'First visible main and h1, then two animation frames; per-route screenshot after load settling.',
    noFieldData: 'Mobile/desktop field p75 and Core Web Vitals compliance are unverified. Lab samples cannot establish those claims.' },
  candidateIdentity: servedIdentity,
  hostBefore: host(), loads: [], interactions: [], failures: [] };
await writeFile(resolve(output, 'started.json'), JSON.stringify(receipt, null, 2) + '\n', 'utf8');
const launchOptions = browserLaunchOptions();
const browser = await chromium.launch({ ...launchOptions, args: [...(launchOptions.args ?? []), '--eidova-lab-marker=' + receipt.marker] });
receipt.runtime.browserVersion = browser.version();
try {
  for (const profile of profiles) for (let repetition = 1; repetition <= repetitions; repetition++) {
    for (const route of config.routes) {
      const context = await browser.newContext({ viewport: profile.viewport, deviceScaleFactor: profile.deviceScaleFactor,
        colorScheme: 'light', reducedMotion: 'reduce', serviceWorkers: serviceWorkerPolicy(route) });
      try {
        await context.addInitScript(observe);
        const page = await context.newPage();
        page.setDefaultTimeout(15000);
        const errors = [], requests = new Map();
        page.on('pageerror', error => errors.push(error.message));
        const failedRequests = [];
        page.on('requestfailed', request => failedRequests.push({ url: publicUrl(request.url()), error: request.failure()?.errorText }));
        const cdp = await context.newCDPSession(page);
        await cdp.send('Network.enable');
        await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
        await cdp.send('Performance.enable');
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: profile.cpu });
        if (profile.network) await cdp.send('Network.emulateNetworkConditions', profile.network);
        cdp.on('Network.responseReceived', event => requests.set(event.requestId, { url: publicUrl(event.response.url), type: event.type,
          status: event.response.status, fromDiskCache: event.response.fromDiskCache || false,
          fromServiceWorker: event.response.fromServiceWorker || false, encodedReceivedBytes: 0 }));
        cdp.on('Network.loadingFinished', event => { const request = requests.get(event.requestId); if (request) request.encodedReceivedBytes = event.encodedDataLength; });
        const sample = { profile: profile.name, route, repetition, status: 'failed', errors, failedRequests };
        receipt.loads.push(sample);
        const started = performance.now();
        try {
          const response = await page.goto(new URL(route, origin).href, { waitUntil: 'domcontentloaded', timeout: 60000 });
          assert.equal(response.status(), 200);
          await rendered(page);
          sample.renderedMs = performance.now() - started;
          sample.status = 'passed';
          try { await page.waitForLoadState('networkidle', { timeout: 5000 }); sample.networkIdleObserved = true; }
          catch { sample.networkIdleObserved = false; }
          sample.state = await snapshot(page);
          sample.rendererMetrics = await metrics(cdp);
          sample.requests = [...requests.values()];
          sample.requestCount = sample.requests.length;
          sample.cdpReceivedBytes = sample.requests.reduce((sum, item) => sum + item.encodedReceivedBytes, 0);
          sample.byteScope = 'CDP loadingFinished encodedDataLength received bytes, not decoded resource bytes or process RSS.';
          sample.initialImplementationIds = [...new Set(sample.requests.filter(request => ['Stylesheet', 'Script', 'Font'].includes(request.type))
            .flatMap(request => new URL(request.url).pathname.match(/^\/theme-assets\/([^/]+)\//)?.slice(1) || []))];
          if (config.enforceSelectedAssets) {
            const selected = new URL(route, origin).searchParams.get('theme') || config.defaultTheme;
            assert.ok(selected, 'Selected-asset verification requires an explicit URL theme or config.defaultTheme.');
            assert.ok(sample.initialImplementationIds.every(id => id === selected), 'Initial requests include an unselected implementation.');
          }
          await prepareLazyImages(page);
          await assertImagesDecoded(page);
          await page.screenshot({ path: resolve(output, `${profile.name}-${repetition}-${route.replace(/[^a-z0-9]/gi, '') || 'home'}.png`), fullPage: true, timeout: 20000 });
        } catch (error) { sample.status = 'failed'; sample.error = error.message; sample.renderedMs = null; receipt.failures.push({ profile: profile.name, route, repetition, error: error.message }); }
        await writeFile(resolve(output, 'receipt.json'), JSON.stringify(receipt, null, 2) + '\n', 'utf8');
      } finally { await context.close(); }
    }
    if (config.baselineInteractions || config.scenarios?.length) {
      const runInteraction = async (scenario, run) => {
        const context = await browser.newContext({
          viewport: profile.viewport,
          deviceScaleFactor: profile.deviceScaleFactor,
          reducedMotion: 'reduce',
          serviceWorkers: serviceWorkerPolicy(scenario?.startPath || '/'),
          acceptDownloads: true,
          permissions: config.contextPermissions || [],
        });
        try {
          await context.addInitScript(observe);
          const page = await context.newPage();
          page.setDefaultTimeout(12000);
          const cdp = await context.newCDPSession(page);
          await cdp.send('Performance.enable');
          await cdp.send('Network.enable');
          await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
          await cdp.send('Emulation.setCPUThrottlingRate', { rate: profile.cpu });
          if (profile.network) await cdp.send('Network.emulateNetworkConditions', profile.network);
          const samples = [];
          receipt.interactions.push({ profile: profile.name, repetition, scenario: scenario?.name || 'baseline', samples });
          await run(page, cdp, samples, scenario);
        } catch (error) {
          receipt.failures.push({ profile: profile.name, repetition, scenario: scenario?.name || 'baseline', error: error.message });
        } finally { await context.close(); }
      };
      if (config.baselineInteractions) await runInteraction({ startPath: '/playground?page-theme=arc&mode=light' }, runBaselineInteractions);
      for (const scenario of config.scenarios || []) await runInteraction(scenario, runScenario);
      await writeFile(resolve(output, 'receipt.json'), JSON.stringify(receipt, null, 2) + '\n', 'utf8');
    }
  }
} finally {
  await browser.close();
  try {
    receipt.buildCurrencyAfter = await requireNextProduction({ ...buildCurrencyOptions,
      expectedBuildId: buildCurrency?.buildId ?? buildCurrencyOptions.expectedBuildId });
  } catch (error) {
    receipt.failures.push({ phase: 'final-build-currency', error: error.message });
  }
  receipt.finishedAt = new Date().toISOString();
  receipt.hostAfter = host();
  const cpuBefore = receipt.hostBefore.cpuTimesMs, cpuAfter = receipt.hostAfter.cpuTimesMs;
  const cpuTotalDelta = Object.keys(cpuBefore).reduce((sum, key) => sum + cpuAfter[key] - cpuBefore[key], 0);
  receipt.hostCpuBusyFraction = cpuTotalDelta > 0 ? 1 - (cpuAfter.idle - cpuBefore.idle) / cpuTotalDelta : null;
  receipt.source.headAfter = git('rev-parse', 'HEAD');
  receipt.source.workingStatusAfter = git('status', '--short');
  receipt.source.activeWritesQualification = 'Working-tree file bytes are not frozen; retain server/build/source receipts before interpreting comparisons.';
  await writeFile(resolve(output, 'receipt.json'), JSON.stringify(receipt, null, 2) + '\n', 'utf8');
}
console.log(JSON.stringify({ output, loads: receipt.loads.length, failedLoads: receipt.loads.filter(load => load.status !== 'passed').length,
  failedInteractions: receipt.interactions.flatMap(item => item.samples).filter(step => step.status === 'failed').length,
  failures: receipt.failures.length, fieldP75: 'unverified' }));
if (receipt.failures.length || receipt.interactions.some(item => item.samples.some(step => step.status === 'failed'))) process.exitCode = 1;
