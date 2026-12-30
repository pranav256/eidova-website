'use client';

import { useId, useRef, useState } from 'react';
import { ArrowUpRight, Check, X } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { SourceExample } from './SourceExample';

export function SystemExamples() {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [action, setAction] = useState('Try an action to see its feedback.');
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [enabled, setEnabled] = useState(true);
  const [notice, setNotice] = useState(true);
  const [progress, setProgress] = useState(64);
  const [dialogResult, setDialogResult] = useState('');
  return <div className="system-doc-content">
    <section className="system-doc-section" id="buttons"><h2>Buttons</h2><p>Give the next step a clear label. Keep one primary action per group, with quieter treatments for supporting choices.</p>
      <div className="system-preview"><div className="preview-row"><Button onClick={() => setAction('Primary action selected.')}>Make it happen <ArrowUpRight aria-hidden="true" /></Button><Button variant="outline" onClick={() => setAction('Secondary action selected.')}>Another way</Button><Button variant="ghost" onClick={() => setAction('Text action selected.')}>A quieter option</Button><Button disabled>Unavailable</Button></div><p className="preview-status" role="status">{action}</p></div>
      <SourceExample code={'import { Button } from "@/components/ui/button";\n\n<Button onClick={handleAction}>Make it happen</Button>\n<Button variant="outline">Another way</Button>\n<Button variant="ghost">A quieter option</Button>\n<Button disabled>Unavailable</Button>'} />
    </section>
    <section className="system-doc-section" id="inputs"><h2>Inputs</h2><p>Keep the label visible. Use the appropriate input type and explain the outcome next to the field.</p><div className="system-preview"><form className="system-demo-form" onSubmit={event => { event.preventDefault(); setSubmitted(true); }}><label htmlFor={id + '-email'}>Email address<Input id={id + '-email'} type="email" required maxLength={254} placeholder="you@example.com" autoComplete="email" value={email} onChange={event => { setEmail(event.target.value); setSubmitted(false); }} /></label><label htmlFor={id + '-role'}>Your role<select id={id + '-role'} defaultValue="designer"><option value="designer">Designer</option><option value="developer">Developer</option><option value="both">A bit of both</option></select></label><Button type="submit">Try the form <ArrowUpRight aria-hidden="true" /></Button><p className="preview-status" role="status">{submitted ? 'Valid email. This example sends nothing.' : 'An interactive example. No data leaves this page.'}</p></form></div>
      <SourceExample code={'import { Input } from "@/components/ui/input";\n\n<label htmlFor="email">Email address</label>\n<Input id="email" type="email" required\n  autoComplete="email" placeholder="you@example.com" />'} />
    </section>
    <section className="system-doc-section" id="selection"><h2>Selection</h2><p>A switch makes a setting immediate. Keep its name stable so the checked state carries the change.</p><div className="system-preview"><label className="demo-switch"><input type="checkbox" role="switch" checked={enabled} onChange={event => setEnabled(event.target.checked)} /><span>Project updates</span></label><p className="preview-status" role="status">Project updates are {enabled ? 'on' : 'off'} for this example.</p></div>
      <SourceExample code={'<label className="demo-switch">\n  <input type="checkbox" role="switch" checked={enabled}\n    onChange={event => setEnabled(event.target.checked)} />\n  <span>Project updates</span>\n</label>'} />
    </section>
    <section className="system-doc-section" id="dialogs"><h2>Dialogs</h2><p>Use a dialog when a decision needs attention. Opening it moves focus inside. Escape or Cancel closes it and returns focus to the trigger.</p><div className="system-preview"><div className="preview-row"><Button variant="outline" onClick={() => { setDialogResult(''); if (dialog.current) { dialog.current.returnValue = ''; dialog.current.showModal(); } }}>Open example dialog <ArrowUpRight aria-hidden="true" /></Button></div><p className="preview-status" role="status">{dialogResult || 'Use Tab to move between actions. Escape closes the dialog.'}</p></div>
      <dialog ref={dialog} className="demo-dialog" aria-labelledby={id + '-dialog-title'} aria-describedby={id + '-dialog-description'} onClose={() => { if (dialog.current?.returnValue === 'confirm') setDialogResult('Example confirmed. No project was changed.'); }}><form method="dialog"><h3 id={id + '-dialog-title'}>A little room to decide.</h3><p id={id + '-dialog-description'}>This is a working dialog example. Confirming it changes only the message on this page.</p><div><Button variant="outline" value="cancel" autoFocus>Cancel</Button><Button value="confirm">Confirm example</Button></div></form></dialog>
      <SourceExample code={'const dialog = useRef<HTMLDialogElement>(null);\n\n<Button onClick={() => dialog.current?.showModal()}>Open dialog</Button>\n<dialog ref={dialog} aria-labelledby="dialog-title">\n  <form method="dialog">\n    <h3 id="dialog-title">A little room to decide.</h3>\n    <Button value="cancel">Cancel</Button>\n    <Button value="confirm">Confirm</Button>\n  </form>\n</dialog>'} />
    </section>
    <section className="system-doc-section" id="feedback"><h2>Feedback</h2><p>Say what happened and what it means. Pair the visual treatment with text so color never carries the message alone.</p><div className="system-preview">{notice ? <div className="demo-notice" role="status"><Check aria-hidden="true" /><div><strong>All the pieces are here.</strong><p>Your example is ready to explore. Nothing has been published.</p></div><Button variant="ghost" aria-label="Dismiss example notice" onClick={() => setNotice(false)}><X aria-hidden="true" /></Button></div> : <div className="preview-row"><span className="preview-status">Notice dismissed.</span><Button variant="outline" onClick={() => setNotice(true)}>Show notice again</Button></div>}</div>
      <SourceExample code={'<div role="status">\n  <strong>All the pieces are here.</strong>\n  <p>Your example is ready to explore.</p>\n</div>'} />
    </section>
    <section className="system-doc-section" id="progress"><h2>Progress</h2><p>Use measured progress when the total is known. This example is controlled by the slider so you can inspect each state.</p><div className="system-preview"><label htmlFor={id + '-progress'} className="preview-status">Example progress · {progress}%</label><progress id={id + '-progress'} className="demo-progress" max="100" value={progress}>{progress}%</progress><label className="system-demo-form" htmlFor={id + '-progress-control'}>Adjust example progress<input id={id + '-progress-control'} type="range" min="0" max="100" value={progress} onChange={event => setProgress(Number(event.target.value))} /></label></div>
      <SourceExample code={'<label htmlFor="progress">Example progress</label>\n<progress id="progress" max="100" value={progress}>\n  {progress}%\n</progress>'} />
    </section>
  </div>;
}
