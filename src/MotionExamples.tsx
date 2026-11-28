import { useState } from 'react';
import { Button } from './components/ui/button';
import { appearanceHref } from './theme';
import './motion-examples.css';

export function MotionExamples() {
  const [moved, setMoved] = useState(false);
  const [replay, setReplay] = useState(0);
  const [expanded, setExpanded] = useState(false);
  return <section className="motion-examples" aria-label="Interactive animation examples">
    <p className="motion-intro">Try the motion in this palette. Reduced-motion settings are respected.</p>
    <div className="motion-example"><div className="motion-example-heading"><h4>State transition</h4><Button variant="outline" onClick={() => setMoved(value => !value)}>{moved ? 'Move back' : 'Move across'}</Button></div><div className="motion-track" aria-hidden="true"><span className={moved ? 'motion-marker is-moved' : 'motion-marker'} /></div></div>
    <div className="motion-example"><div className="motion-example-heading"><h4>Staggered reveal</h4><Button variant="outline" onClick={() => setReplay(value => value + 1)}>Replay reveal</Button></div><div key={replay} className={replay ? 'motion-stagger is-playing' : 'motion-stagger'}>{['Choose', 'Build', 'Review'].map(label => <span key={label}>{label}</span>)}</div></div>
    <div className="motion-example"><Button className="motion-disclosure-trigger" variant="outline" aria-expanded={expanded} aria-controls="motion-details" onClick={() => setExpanded(value => !value)}><span>Expandable details</span><span aria-hidden="true">{expanded ? '−' : '+'}</span></Button><div id="motion-details" className={expanded ? 'motion-disclosure is-expanded' : 'motion-disclosure'} aria-hidden={!expanded}><div><p>One smooth change. Click again to reverse it at any point.</p></div></div></div>
    <nav className="motion-source-links" aria-label="Animation resources"><a href={appearanceHref('/resources?kind=skills&resource=ui-animation')}>UI motion guide</a><a href={appearanceHref('/resources?kind=templates&resource=sprite-animation')}>Sprite animation template</a></nav>
  </section>;
}
