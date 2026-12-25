import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { Script } from 'node:vm';
import ts from 'typescript';

const source = await readFile(new URL('../src/migration/NavigationPersistence.client.tsx', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;

function mount() {
  function eventTarget() {
    const target = new EventTarget(), listeners = new Map();
    return {
      addEventListener(type, listener, capture = false) {
        const useCapture = typeof capture === 'boolean' ? capture : !!capture.capture;
        target.addEventListener(type, listener, { capture: useCapture });
        const registered = listeners.get(type) ?? [];
        if (!registered.some(entry => entry.listener === listener && entry.capture === useCapture)) registered.push({ listener, capture: useCapture });
        listeners.set(type, registered);
      },
      removeEventListener(type, listener, capture = false) {
        const useCapture = typeof capture === 'boolean' ? capture : !!capture.capture;
        target.removeEventListener(type, listener, { capture: useCapture });
        listeners.set(type, (listeners.get(type) ?? []).filter(entry => entry.listener !== listener || entry.capture !== useCapture));
      },
      dispatchEvent: event => target.dispatchEvent(event),
      listenerCount: () => [...listeners.values()].reduce((count, entries) => count + entries.length, 0),
    };
  }
  const events = eventTarget(), windowEvents = eventTarget(), mediaEvents = eventTarget();
  const media = { ...mediaEvents, media: '(max-width: 48rem)', matches: false, onchange: null };
  const document = {
    addEventListener(type, listener, capture) { events.addEventListener(type, listener, capture); },
    removeEventListener(type, listener, capture) { events.removeEventListener(type, listener, capture); },
    dispatchEvent(event) { return events.dispatchEvent(event); },
    createElement(type) { return { type, name: '', value: '' }; },
    querySelector(selector) { return selector === 'details[name="site-menu"][open]' ? this.menu : null; },
    hasFocus() { return true; },
  };
  const timers = [];
  let cleanup;
  class Element {
    constructor(href, download = false) { this.original = href; this.download = download; }
    closest(selector) { return selector === '.site-theme-frame a[href]' || selector === 'a' ? this : null; }
    get isConnected() { return true; }
    getClientRects() { return [{}]; }
    focus() { document.activeElement = this; const event = new Event('focusin'); Object.defineProperty(event, 'target', { value: this }); document.dispatchEvent(event); }
    get href() { return new URL(this.original, 'https://eidova.test/').href; }
    set href(value) { this.original = value; }
    getAttribute(name) { return name === 'href' ? this.original : null; }
    hasAttribute(name) { return name === 'download' && this.download; }
    setAttribute(name, value) { if (name === 'href') this.original = value; }
  }
  document.body = new Element(); document.activeElement = document.body;
  class HTMLFormElement {
    constructor(action, inputs = []) { this.action = new URL(action, 'https://eidova.test/').href; this.method = 'get'; this.inputs = inputs; }
    querySelector(selector) {
      const name = selector.match(/\[name="([^"]+)"\]/)?.[1];
      return this.inputs.find(input => input.type === 'hidden' && input.name === name) ?? null;
    }
    append(input) { this.inputs.push(input); }
  }
  const window = {
    addEventListener: windowEvents.addEventListener,
    removeEventListener: windowEvents.removeEventListener,
    dispatchEvent: windowEvents.dispatchEvent,
    matchMedia(query) { assert.equal(query, media.media); return media; },
    location: new URL('https://eidova.test/?theme=artistic&mode=dark'),
    setTimeout(callback) { timers.push(callback); },
    get localStorage() { throw new Error('Storage is blocked.'); },
    get sessionStorage() { throw new Error('Storage is blocked.'); },
    history: { pushState() { throw new Error('Link handling must retain native history.'); } },
  };
  const exports = {};
  new Script(compiled, { filename: 'NavigationPersistence.client.tsx' }).runInNewContext({
    exports, document, window, URL, Element, HTMLFormElement,
    require(name) {
      if (name === 'react') return { useEffect(effect) { cleanup = effect(); } };
      if (name === '../lib/theme-selection') return { defaultThemeId: 'eidova-default' };
      if (name === '../site-theme') return { useSiteTheme: () => ({ theme: { id: 'artistic' }, appearance: 'dark' }) };
      throw new Error('Unexpected navigation dependency: ' + name);
    },
  });
  exports.NavigationPersistence();
  return {
    document,
    listenerCounts: () => ({ document: events.listenerCount(), window: windowEvents.listenerCount(), media: mediaEvents.listenerCount() }),
    anchor: (href, download) => new Element(href, download), cleanup: () => cleanup(),
    form: (action, inputs) => new HTMLFormElement(action, inputs),
    flush() { for (const callback of timers.splice(0)) callback(); },
    dispatch(anchor, type, options = {}) {
      const event = new Event(type, { cancelable: true });
      Object.defineProperty(event, 'target', { value: anchor });
      Object.assign(event, { button: type === 'auxclick' ? 1 : 0, ...options });
      if (options.prevented) event.preventDefault();
      document.dispatchEvent(event);
      return event;
    },
    submit(form) {
      const event = new Event('submit', { cancelable: true });
      Object.defineProperty(event, 'target', { value: form });
      document.dispatchEvent(event);
      return event;
    },
  };
}

function submittedUrl(form) {
  const url = new URL(form.action);
  for (const input of form.inputs) if (input.type === 'hidden' && input.name) url.searchParams.append(input.name, input.value);
  return url;
}

test('middle-click uses the current selection without storage, retaining native navigation and a clean original link', () => {
  const view = mount();
  const anchor = view.anchor('/themes/airbnb?page=2&q=book#source');
  const event = view.dispatch(anchor, 'auxclick');
  assert.equal(anchor.getAttribute('href'), '/themes/airbnb?page=2&q=book&theme=artistic&mode=dark#source');
  assert.equal(event.defaultPrevented, false, 'The browser must still open the new tab itself.');
  view.flush();
  assert.equal(anchor.getAttribute('href'), '/themes/airbnb?page=2&q=book#source');
  view.cleanup();
});

test('ordinary, modified and keyboard clicks retain the same native selection contract', () => {
  const view = mount();
  for (const options of [{}, { ctrlKey: true }, { detail: 0 }]) {
    const anchor = view.anchor('/docs#quick-start');
    assert.equal(view.dispatch(anchor, 'click', options).defaultPrevented, false);
    assert.equal(anchor.getAttribute('href'), '/docs?theme=artistic&mode=dark#quick-start');
    view.flush();
    assert.equal(anchor.getAttribute('href'), '/docs#quick-start');
  }
  view.cleanup();
});

test('partial explicit links preserve their supplied dimension and fill only the missing one', () => {
  const view = mount();
  const themeOnly = view.anchor('/docs?theme=cosmic#quick-start');
  const themeEvent = view.dispatch(themeOnly, 'click');
  assert.equal(themeOnly.getAttribute('href'), '/docs?theme=cosmic&mode=dark#quick-start');
  assert.equal(themeEvent.defaultPrevented, false);
  view.flush();
  assert.equal(themeOnly.getAttribute('href'), '/docs?theme=cosmic#quick-start');

  const modeOnly = view.anchor('/docs?mode=light#quick-start');
  const modeEvent = view.dispatch(modeOnly, 'click');
  assert.equal(modeOnly.getAttribute('href'), '/docs?mode=light&theme=artistic#quick-start');
  assert.equal(modeEvent.defaultPrevented, false);
  view.flush();
  assert.equal(modeOnly.getAttribute('href'), '/docs?mode=light#quick-start');

  const complete = view.anchor('/docs?theme=cosmic&mode=light#quick-start');
  view.dispatch(complete, 'click');
  assert.equal(complete.getAttribute('href'), '/docs?theme=cosmic&mode=light#quick-start');
  view.cleanup();
});

test('storage-disabled GET navigation retains explicit action dimensions and fills missing dimensions', () => {
  const view = mount();
  for (const [action, explicitName, explicitValue, staleValue, missingName, missingValue] of [
    ['/docs?mode=light', 'mode', 'light', 'system', 'theme', 'artistic'],
    ['/docs?theme=cosmic', 'theme', 'cosmic', 'artistic', 'mode', 'dark'],
  ]) {
    const form = view.form(action, [{ type: 'hidden', name: explicitName, value: staleValue }]);
    const event = view.submit(form);
    assert.equal(event.defaultPrevented, false, 'Native GET submission must remain enabled');
    const url = submittedUrl(form);
    assert.equal(url.searchParams.get(explicitName), explicitValue, 'The explicit action query must take precedence');
    assert.equal(url.searchParams.get(missingName), missingValue, 'The missing selection dimension must use the active choice');
    assert.equal(form.inputs.find(input => input.name === explicitName).value, explicitValue, 'An existing hidden field must not contradict an explicit action query');
  }
  view.cleanup();
});

test('prevented events, right-click, downloads and external links remain untouched', () => {
  const view = mount();
  for (const [href, options, download] of [
    ['/docs', { prevented: true }], ['/docs', { button: 2 }], ['/docs', {}, true],
    ['https://external.test/docs', {}], ['#source', {}], ['/AGENTS.md', {}],
  ]) {
    const anchor = view.anchor(href, download);
    view.dispatch(anchor, 'auxclick', options);
    assert.equal(anchor.getAttribute('href'), href);
  }
  view.cleanup();
});

test('header disclosures keep inside actions open and dismiss on outside pointer or focus', () => {
  const view = mount();
  const inside = view.anchor('/themes');
  const outside = view.anchor('/docs');
  const menu = view.document.menu = { open: true, contains: target => target === inside };
  for (const type of ['pointerdown', 'focusin']) {
    menu.open = true;
    view.dispatch(inside, type);
    assert.equal(menu.open, true);
    view.dispatch(outside, type);
    assert.equal(menu.open, false);
  }
  view.cleanup();
});

test('unmount removes navigation, form, menu and breakpoint listeners', () => {
  const view = mount();
  assert.deepEqual(view.listenerCounts(), { document: 7, window: 1, media: 1 });
  view.cleanup();
  assert.deepEqual(view.listenerCounts(), { document: 0, window: 0, media: 0 });
  const form = view.form('/themes');
  assert.equal(view.submit(form).defaultPrevented, false);
  assert.deepEqual(form.inputs, []);
  const menu = view.anchor('/docs');
  menu.open = true;
  menu.closest = selector => selector.includes('mobile-menu') ? menu : null;
  menu.querySelector = () => null;
  assert.equal(view.dispatch(menu, 'keydown', { key: 'Escape' }).defaultPrevented, false);
  assert.equal(menu.open, true);
  for (const type of ['click', 'auxclick']) {
    const anchor = view.anchor('/docs');
    view.dispatch(anchor, type);
    assert.equal(anchor.getAttribute('href'), '/docs');
  }
});
