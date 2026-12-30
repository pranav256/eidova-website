'use client';

import { useEffect, useRef, useState } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';

export function FerrariSculpture() {
  const plate = useRef<HTMLDivElement>(null);
  const [rotation, setRotation] = useState(18);
  const [attempt, setAttempt] = useState(0);
  const [running, setRunning] = useState(true);
  const [state, setState] = useState('Artwork');
  useEffect(() => {
    const root = plate.current;
    if (!root) return;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let controller: AbortController | undefined;
    function start() {
      controller?.abort();
      if (!root) return;
      if (motion.matches) { setRunning(false); setState('Reduced motion / Still engine'); return; }
      const { signal } = controller = new AbortController();
      setRunning(true);
      setState('Loading engine');
      void import('../migration/sculpture').then(({ sculpt }) => sculpt(root!, signal, (next: string) => {
        setState(next);
        if (next.startsWith('Still engine')) setRunning(false);
      })).catch(() => {
        if (!signal.aborted) { controller?.abort(); setRunning(false); setState('Still engine / Retry graphics'); }
      });
    }
    start();
    motion.addEventListener('change', start);
    return () => { controller?.abort(); motion.removeEventListener('change', start); };
  }, [attempt]);
  useEffect(() => {
    plate.current?.dispatchEvent(new CustomEvent('sculpture-rotate', { detail: rotation }));
  }, [rotation]);
  const active = state.endsWith('/ Interactive');
  useEffect(() => {
    plate.current?.dispatchEvent(new Event('engine-running'));
  }, [running, active]);
  return <figure className="ferrari-sculpture" aria-label="An original cutaway V12 engine with moving pistons, crankshaft and camshaft gears">
    <div className="ferrari-sculpture-plate" ref={plate} data-rotation={rotation} data-running={running} data-model="v12-engine" data-renderer={active ? state.startsWith('WebGPU') ? 'webgpu' : 'webgl2' : 'static'}>
      <img src="/sculpture/engine.png" width={577} height={515} alt="A cutaway V12 engine with cast red covers, polished intake trumpets, curved exhaust headers and exposed pistons" fetchPriority="high" />
    </div>
    <figcaption><div><span className="ferrari-sculpture-name">V12 / Cutaway study</span><span className="ferrari-gpu-state" role="status">{state}</span></div><label className="ferrari-rotation"><span>Rotate engine</span><Input type="range" min="-180" max="180" value={rotation} disabled={!active} onChange={event => setRotation(Number(event.target.value))} /></label><Button className="ferrari-engine-toggle" variant="outline" type="button" disabled={!active} aria-pressed={running} onClick={() => setRunning(value => !value)}>{running ? 'Pause engine' : 'Run engine'}</Button>{state.includes('Retry') && <Button variant="outline" type="button" onClick={() => setAttempt(value => value + 1)}>Retry graphics</Button>}</figcaption>
  </figure>;
}
