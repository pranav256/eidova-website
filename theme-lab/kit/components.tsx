import { useEffect, useId, useRef, useState, type ComponentProps, type ReactNode } from 'react';

export function ProjectTracker({ mode = 'dark', className = '', ...props }: ComponentProps<'div'> & { mode?: 'dark' | 'light' }) {
  return <div {...props} className={'theme-kit ' + className} data-design="project-tracker" data-mode={mode} />;
}

export function Button({ variant = 'primary', className = '', type = 'button', ...props }: ComponentProps<'button'> & { variant?: 'primary' | 'secondary' | 'quiet' | 'danger' }) {
  return <button className={'tk-button ' + className} data-variant={variant} type={type} {...props} />;
}

export function Input({ className = '', ...props }: ComponentProps<'input'>) {
  return <input className={'tk-input ' + className} {...props} />;
}

export function Textarea({ className = '', ...props }: ComponentProps<'textarea'>) {
  return <textarea className={'tk-textarea ' + className} {...props} />;
}

export function Select({ className = '', ...props }: ComponentProps<'select'>) {
  return <select className={'tk-select ' + className} {...props} />;
}

export function Card({ tone = 'plain', className = '', ...props }: ComponentProps<'section'> & { tone?: 'plain' | 'lilac' | 'mint' | 'butter' | 'rose' }) {
  return <section className={'tk-card ' + className} data-tone={tone} {...props} />;
}

export function CardHeader({ className = '', ...props }: ComponentProps<'header'>) {
  return <header className={'tk-card-header ' + className} {...props} />;
}

export function CardContent({ className = '', ...props }: ComponentProps<'div'>) {
  return <div className={'tk-card-content ' + className} {...props} />;
}

export function CardFooter({ className = '', ...props }: ComponentProps<'footer'>) {
  return <footer className={'tk-card-footer ' + className} {...props} />;
}

export function Badge({ status = 'active', className = '', ...props }: ComponentProps<'span'> & { status?: 'active' | 'review' | 'hold' }) {
  return <span className={'tk-badge ' + className} data-status={status} {...props} />;
}

export function Checkbox({ children, className = '', ...props }: Omit<ComponentProps<'input'>, 'type'> & { children: ReactNode }) {
  return <label className={'tk-check ' + className}><input type="checkbox" {...props} /><span aria-hidden="true" /><span>{children}</span></label>;
}

export function Switch({ children, className = '', ...props }: Omit<ComponentProps<'input'>, 'type' | 'role'> & { children: ReactNode }) {
  return <label className={'tk-switch ' + className}><input type="checkbox" role="switch" {...props} /><span aria-hidden="true" /><span>{children}</span></label>;
}

export function Table({ className = '', ...props }: ComponentProps<'table'>) {
  return <div className="tk-table-scroll" tabIndex={0} role="region" aria-label={props['aria-label'] || 'Scrollable table'}><table className={'tk-table ' + className} {...props} /></div>;
}

export function Tabs({ label, items, value, onValueChange }: { label: string; items: { id: string; label: string; content: ReactNode }[]; value?: string; onValueChange?: (id: string) => void }) {
  const id = useId();
  const [localValue, setLocalValue] = useState(items[0]?.id);
  const selected = Math.max(0, items.findIndex(item => item.id === (value ?? localValue)));
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const select = (index: number) => { setLocalValue(items[index].id); onValueChange?.(items[index].id); };
  return <div className="tk-tab-group">
    <div className="tk-tabs" role="tablist" aria-label={label}>{items.map((item, index) => <button key={item.id} ref={node => { buttons.current[index] = node; }} type="button" role="tab" id={id + '-tab-' + item.id} aria-controls={id + '-panel-' + item.id} aria-selected={index === selected} tabIndex={index === selected ? 0 : -1} onClick={() => select(index)} onKeyDown={event => {
      const next = event.key === 'ArrowRight' ? (index + 1) % items.length : event.key === 'ArrowLeft' ? (index + items.length - 1) % items.length : event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : null;
      if (next !== null) { event.preventDefault(); select(next); buttons.current[next]?.focus(); }
    }}>{item.label}</button>)}</div>
    {items.map((item, index) => <div key={item.id} className="tk-tab-panel" role="tabpanel" id={id + '-panel-' + item.id} aria-labelledby={id + '-tab-' + item.id} hidden={index !== selected} tabIndex={0}>{item.content}</div>)}
  </div>;
}

export function Dialog({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    if (open && !dialog.current?.open) {
      dialog.current?.showModal();
      dialog.current?.querySelector<HTMLElement>('input, textarea, select')?.focus();
    }
    else if (!open && dialog.current?.open) dialog.current.close();
  }, [open]);
  return <dialog ref={dialog} className="tk-dialog" aria-labelledby={titleId} onCancel={onClose} onClose={onClose} onClick={event => {
    if (event.target !== event.currentTarget) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) onClose();
  }}><header className="tk-dialog-header"><h2 id={titleId}>{title}</h2><Button variant="quiet" onClick={onClose} aria-label="Close dialog">×</Button></header>{children}</dialog>;
}
