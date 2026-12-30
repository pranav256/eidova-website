'use client';

import { useId, useState, type CSSProperties } from 'react';
import { ArrowUpRight, Check, Plus } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';

const directions = ['Interface', 'Editorial', 'Studio'] as const;

export function SystemSpecimen() {
  const id = useId();
  const [direction, setDirection] = useState<typeof directions[number]>('Interface');
  const [radius, setRadius] = useState(12);
  const [name, setName] = useState('Something good');
  const [created, setCreated] = useState('');
  return <section className="system-specimen" aria-label="Interactive design specimen" data-direction={direction.toLowerCase()} style={{ '--specimen-radius': radius / 16 + 'rem' } as CSSProperties}>
    <div className="specimen-toolbar"><span><span className="specimen-dot" aria-hidden="true" /> Live specimen</span><span>Made of decisions</span></div>
    <div className="specimen-stage">
      <div className="specimen-sheet">
        <div className="specimen-masthead"><span className="specimen-monogram" aria-hidden="true">a.</span><span>Another good idea<span>YOUR NEXT PROJECT</span></span><span className="specimen-number">№ 001</span></div>
        <div className="specimen-story"><span className="specimen-stamp" aria-hidden="true">✳</span><p>A little space<br />for <em>big ideas.</em></p><span className="specimen-caption">A starting point for whatever comes next.</span></div>
        <form onSubmit={event => { event.preventDefault(); setCreated(name.trim()); }} className="specimen-form">
          <label htmlFor={id + '-project'}>Give your idea a name</label>
          <div><Input id={id + '-project'} value={name} onChange={event => { setName(event.target.value); setCreated(''); }} maxLength={48} required pattern=".*\S.*" autoComplete="off" /><Button type="submit" aria-label="Create example project"><Plus aria-hidden="true" /></Button></div>
          <span className="specimen-form-status" role="status">{created ? <><Check aria-hidden="true" /> {created} is ready. This example stays in your browser.</> : <>Your next chapter starts here. <ArrowUpRight aria-hidden="true" /></>}</span>
        </form>
      </div>
      <span className="specimen-coordinate" aria-hidden="true">E / 001</span>
    </div>
    <div className="specimen-settings">
      <fieldset><legend>Design direction</legend><div className="specimen-directions">{directions.map(item => <label key={item}><input type="radio" name={id + '-direction'} value={item} checked={direction === item} onChange={() => setDirection(item)} /><span>{item}</span></label>)}</div></fieldset>
      <label className="specimen-radius" htmlFor={id + '-radius'}><span>Radius <output>{radius}px</output></span><input id={id + '-radius'} type="range" min="0" max="24" step="4" value={radius} onChange={event => setRadius(Number(event.target.value))} /></label>
    </div>
  </section>;
}
