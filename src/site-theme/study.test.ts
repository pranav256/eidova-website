import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createContext, Script } from 'node:vm';
import focus from './study-focus.json';
import { studyDocument, studyPolicy } from './study';

const index = JSON.parse(readFileSync('public/theme-assets/index.json', 'utf8')) as { entries: { id: string; previewUrl: string; revision: string }[] };

test('every catalog identity has an explicit study projection', () => {
  assert.deepEqual(Object.keys(focus).sort(), index.entries.map(entry => entry.id).sort());
  for (const [id, selectors] of Object.entries(focus)) {
    assert.ok(selectors.length > 0 && selectors.length <= 4, id);
    assert.ok(selectors.every(selector => typeof selector === 'string' && selector.length < 500), id);
  }
});

test('the study uses the original source and revisioned asset base', () => {
  const entry = index.entries.find(entry => entry.id === 'pacman')!;
  const source = readFileSync('public' + entry.previewUrl, 'utf8');
  const document = studyDocument(entry.id, entry.revision, entry.previewUrl, source, focus.pacman);
  assert.ok(document.includes(source.slice(source.indexOf('<body>'))));
  assert.ok(document.includes('<base href="' + entry.previewUrl.slice(0, entry.previewUrl.lastIndexOf('/') + 1) + '">'));
  assert.ok(document.indexOf('/theme-study.js') < document.indexOf('src="script.js"'));
  assert.ok(document.includes('"roots":["'));
});

test('study projection rejects paths outside the exact identity and revision', () => {
  const entry = index.entries[0];
  for (const href of ['/theme-assets/other/' + entry.revision + '/source/index.html', entry.previewUrl + '?next=external', entry.previewUrl.replace('/source/', '/source/../')]) {
    assert.throws(() => studyDocument(entry.id, entry.revision, href, '<head></head><body></body>', ['main']));
  }
  assert.throws(() => studyDocument(entry.id, entry.revision, entry.previewUrl, '<body></body>', ['main']));
});

test('study configuration cannot end its JSON element or inject a base', () => {
  const entry = index.entries[0];
  const document = studyDocument(entry.id, entry.revision, entry.previewUrl, '<head></head><body></body>', ['#sample</script><script>bad()</script>']);
  assert.ok(!document.includes('<script>bad()'));
  assert.ok(document.includes('sample'));
});

test('studies allow local form handlers while blocking network and form navigation', () => {
  assert.ok(studyPolicy.includes('sandbox allow-scripts allow-forms allow-downloads'));
  assert.ok(studyPolicy.includes('sandbox allow-scripts'));
  assert.ok(!studyPolicy.includes('allow-same-origin'));
  for (const directive of ["connect-src 'none'", "form-action 'none'", "object-src 'none'", "frame-src 'none'", "frame-ancestors 'self'"]) assert.ok(studyPolicy.includes(directive));
  new Script(readFileSync('public/theme-study.js', 'utf8'));
});

test('an original named parent cannot shadow study messaging', () => {
  const listeners = new Map<string, ((event?: unknown) => void)[]>();
  const callbacks: (() => void)[] = [];
  let bottom = 100;
  const messages: { type: string; viewportHeight?: number }[] = [];
  const styles: { textContent: string }[] = [];
  const root = { dataset: {}, parentElement: null, getBoundingClientRect: () => ({ bottom }) };
  const host = { postMessage: (message: { type: string }) => messages.push(message) };
  const context = createContext({
    parent: host, requestAnimationFrame: (callback: () => void) => callbacks.push(callback), cancelAnimationFrame() {}, setInterval() {},
    document: { documentElement: { dataset: {} }, getElementById: () => ({ textContent: JSON.stringify({ id: 'example', revision: 'test', roots: ['main'] }) }), querySelector: () => root, createElement: () => ({ textContent: '' }), head: { append: (style: { textContent: string }) => styles.push(style) } },
    addEventListener: (name: string, callback: (event?: unknown) => void) => listeners.set(name, [...(listeners.get(name) ?? []), callback]),
    ResizeObserver: class { observe() {} }, performance: { now: () => 0 }, scrollY: 0, innerHeight: 520,
  });
  context.window = context;
  new Script(readFileSync('public/theme-study.js', 'utf8')).runInContext(context);
  new Script('const parent = { Ivo: "Ada" };').runInContext(context);
  for (const callback of listeners.get('load') ?? []) callback();
  for (let i = 0; i < callbacks.length; i++) callbacks[i]();
  assert.ok(messages.some(message => message.type === 'size'));
  assert.equal(messages.find(message => message.type === 'size')?.viewportHeight, 520);
  const inspect = () => { for (const callback of listeners.get('message') ?? []) callback({ source: host, origin: 'https://example.test', data: { channel: 'eidova-study', id: 'example', revision: 'test', type: 'inspect', active: true } }); };
  context.URL = URL;
  (context.document as { baseURI?: string }).baseURI = 'https://example.test/theme-assets/example/test/source/';
  const initial = messages.length;
  bottom = 80;
  inspect();
  inspect();
  assert.equal(messages.length, initial + 2);
  const pending = callbacks.length;
  context.innerHeight = 680;
  for (const callback of listeners.get('resize') ?? []) callback();
  for (const callback of callbacks.slice(pending)) callback();
  assert.equal(messages.at(-1)?.viewportHeight, 680);
  assert.ok(styles[0].textContent.startsWith('html,body{'));
});
