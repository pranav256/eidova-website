(() => {
  'use strict';
  const config = JSON.parse(document.getElementById('eidova-study-config').textContent);
  const host = window.parent;
  const post = (type, detail = {}) => host.postMessage({ channel: 'eidova-study', id: config.id, revision: config.revision, type, ...detail }, '*');
  const nativeFrame = requestAnimationFrame.bind(window);
  const nativeCancel = cancelAnimationFrame.bind(window);
  const nativeInterval = setInterval.bind(window);
  const frames = new Map();
  let nextFrame = 0;
  let active = true;
  let interactionUntil = 0;
  let roots = [];

  const running = () => active || performance.now() < interactionUntil;
  function schedule(id, frame) {
    frame.handle = nativeFrame(time => {
      frame.handle = null;
      if (!running()) return;
      frames.delete(id);
      frame.callback(time);
    });
  }
  function flush() {
    for (const [id, frame] of frames) if (frame.handle === null) schedule(id, frame);
  }
  window.requestAnimationFrame = callback => {
    const id = ++nextFrame;
    const frame = { callback, handle: null };
    frames.set(id, frame);
    if (running()) schedule(id, frame);
    return id;
  };
  window.cancelAnimationFrame = id => {
    const frame = frames.get(id);
    if (frame?.handle !== null && frame?.handle !== undefined) nativeCancel(frame.handle);
    frames.delete(id);
  };
  window.setInterval = (callback, delay, ...args) => nativeInterval(typeof callback === 'function' ? () => { if (running()) callback(...args); } : callback, delay);

  function measure() {
    if (!roots.length) return;
    const bottom = Math.max(...roots.map(root => root.getBoundingClientRect().bottom + scrollY));
    post('size', { height: Math.ceil(bottom + 12), viewportHeight: innerHeight });
  }
  addEventListener('resize', () => nativeFrame(measure));
  addEventListener('message', event => {
    const message = event.data;
    if (event.source !== host || event.origin !== new URL(document.baseURI).origin || message?.channel !== 'eidova-study' || message.id !== config.id || message.revision !== config.revision || typeof message.active !== 'boolean') return;
    active = message.active;
    document.documentElement.dataset.studyPaused = String(!active);
    if (active) flush();
    if (roots.length) measure();
  });
  for (const type of ['pointerdown', 'keydown', 'input', 'click']) addEventListener(type, () => {
    interactionUntil = performance.now() + 150;
    flush();
    nativeFrame(measure);
  }, { capture: true, passive: true });
  addEventListener('click', event => {
    const link = event.target.closest?.('a[href]');
    if (link && !link.getAttribute('href').startsWith('#') && !(link.download && link.href.startsWith('blob:'))) event.preventDefault();
  }, true);
  addEventListener('error', event => {
    if (event instanceof ErrorEvent) post('error');
  });
  addEventListener('unhandledrejection', () => post('error'));
  addEventListener('load', () => {
    try {
      roots = config.roots.map(selector => document.querySelector(selector));
      if (roots.some(root => !root)) throw new Error('Study projection is unavailable.');
      for (const root of roots) {
        root.dataset.studyRoot = '';
        for (let node = root.parentElement; node; node = node.parentElement) node.dataset.studyPath = '';
      }
      const style = document.createElement('style');
      style.textContent = 'html,body{min-height:0!important;height:auto!important;margin:0!important;padding:0!important;overflow-x:clip!important}' +
        'body{background:transparent!important}' +
        '[data-study-path]>:not([data-study-path]):not([data-study-root]):not(script):not(style){display:none!important}' +
        '[data-study-path]{display:block!important;position:static!important;inset:auto!important;min-width:0!important;min-height:0!important;max-width:none!important;width:100%!important;height:auto!important;margin:0!important;padding:0!important;border:0!important;box-shadow:none!important}' +
        '[data-study-root]{box-sizing:border-box!important;max-width:100%!important;min-width:0!important;min-height:0!important;margin:0!important}' +
        '[data-study-root] :is(header,footer,nav,h1,.skip,.skip-link,noscript){display:none!important}' +
        '[data-study-root] :is(img,svg,canvas){max-width:100%}' +
        '[data-study-root] :is(button,select,input:not([type=radio]):not([type=checkbox]),summary){min-height:44px;box-sizing:border-box}' +
        '[data-study-root] label:has(input:is([type=radio],[type=checkbox])){display:inline-flex;align-items:center;min-height:44px}' +
        '[data-study-root] :focus-visible{outline:3px solid currentColor;outline-offset:3px}' +
        'html[data-study-paused=true] *,html[data-study-paused=true] *::before,html[data-study-paused=true] *::after{animation-play-state:paused!important;scroll-behavior:auto!important}';
      document.head.append(style);
      const observer = new ResizeObserver(() => nativeFrame(measure));
      for (const root of roots) observer.observe(root);
      nativeFrame(measure);
    } catch {
      post('error');
    }
  }, { once: true });
})();
