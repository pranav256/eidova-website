'use client';

import { useEffect, useId, useRef, useState, type PointerEvent } from 'react';
import { Button } from './ui/button';
import { useSiteTheme } from '../site-theme/SiteThemeProvider';

export function FerrariSculpture() {
  const plate = useRef<HTMLDivElement>(null);
  const drag = useRef<{ pointer: number; x: number; rotation: number } | null>(null);
  const instructions = useId();
  const { motion: preference } = useSiteTheme();
  const [rotation, setRotation] = useState(18);
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState('Artwork');
  useEffect(() => {
    const root = plate.current;
    if (!root) return;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let controller: AbortController | undefined;
    function start() {
      controller?.abort();
      if (!root) return;
      if (motion.matches || preference === 'reduce') { setState('Reduced motion / Still engine'); return; }
      const { signal } = controller = new AbortController();
      setState('Loading engine');
      void import('../migration/sculpture').then(({ sculpt }) => sculpt(root!, signal, (next: string) => {
        setState(next);
      })).catch(() => {
        if (!signal.aborted) { controller?.abort(); setState('Still engine / Retry graphics'); }
      });
    }
    start();
    motion.addEventListener('change', start);
    return () => { controller?.abort(); motion.removeEventListener('change', start); };
  }, [attempt, preference]);
  useEffect(() => {
    plate.current?.dispatchEvent(new CustomEvent('sculpture-rotate', { detail: rotation }));
  }, [rotation]);
  const active = state.endsWith('/ Interactive');
  useEffect(() => {
    plate.current?.dispatchEvent(new Event('engine-running'));
  }, [active]);

  function rotate(value: number) {
    setRotation(Math.max(-180, Math.min(180, value)));
  }

  function release(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.pointer !== event.pointerId) return;
    drag.current = null;
    delete event.currentTarget.dataset.dragging;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  }

  return <figure className="ferrari-sculpture" aria-label="An original cutaway V12 engine with moving pistons, crankshaft and camshaft gears">
    <div className="ferrari-sculpture-plate" ref={plate} data-rotation={rotation} data-running={active} data-model="v12-engine" data-renderer={active ? state.startsWith('WebGPU') ? 'webgpu' : 'webgl2' : 'static'}
      role={active ? 'slider' : undefined} tabIndex={active ? 0 : undefined} aria-label={active ? 'Rotate engine' : undefined} aria-valuemin={active ? -180 : undefined} aria-valuemax={active ? 180 : undefined} aria-valuenow={active ? Math.round(rotation) : undefined} aria-valuetext={active ? `${Math.round(rotation)} degrees` : undefined} aria-describedby={active ? instructions : undefined}
      onPointerDown={event => {
        if (!active || event.button !== 0) return;
        drag.current = { pointer: event.pointerId, x: event.clientX, rotation };
        event.currentTarget.setPointerCapture(event.pointerId);
        event.currentTarget.dataset.dragging = 'true';
      }}
      onPointerMove={event => {
        if (drag.current?.pointer === event.pointerId) rotate(drag.current.rotation + (event.clientX - drag.current.x) * .4);
      }}
      onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}
      onKeyDown={event => {
        const step = event.shiftKey ? 30 : 10;
        const turns: Record<string, number> = { ArrowRight: rotation + step, ArrowUp: rotation + step, ArrowLeft: rotation - step, ArrowDown: rotation - step, Home: -180, End: 180 };
        const next = turns[event.key];
        if (!active || next === undefined) return;
        event.preventDefault();
        rotate(next);
      }}>
      <img src="/sculpture/engine.png" width={577} height={515} alt="A cutaway V12 engine with cast red covers, polished intake trumpets, curved exhaust headers and exposed pistons" fetchPriority="high" draggable={false} />
    </div>
    <figcaption><span className="ferrari-sculpture-name">V12 / Cutaway study</span>{active && <span className="ferrari-sculpture-hint">Drag to rotate</span>}<span className="sr-only" role="status">{state}</span>{state.includes('Retry') && <Button variant="outline" type="button" onClick={() => setAttempt(value => value + 1)}>Retry graphics</Button>}</figcaption>
    <span id={instructions} className="sr-only">Drag horizontally or use the arrow keys to rotate. Hold Shift for larger steps. Reduce animation in Design settings.</span>
  </figure>;
}
