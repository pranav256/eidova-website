import { useId, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { ArrowUpRight, Bell, Check, ChevronDown, CircleHelp, Clock3, FileText, FolderClosed, LayoutGrid, ListFilter, MoreHorizontal, Plus, Search, Settings2, SlidersHorizontal, Users, X } from 'lucide-react';
import catalog from '../src/catalog-themes.json';
import { Badge, Button, Card, CardContent, CardFooter, CardHeader, Checkbox, Dialog, Input, Select, Switch, Table, Tabs, Textarea } from './kit/components';
import './kit/components.css';
import './specimen.css';

type Project = { id: string; name: string; client: string; kind: string; due: string; progress: number; status: 'active' | 'review' | 'hold'; tone: 'lilac' | 'mint' | 'butter'; initials: string };
const startingProjects: Project[] = [
  { id: '026', name: 'A softer kind of software.', client: 'Forma Studio', kind: 'Brand & website', due: 'Dec 08', progress: 72, status: 'active', tone: 'lilac', initials: 'AL' },
  { id: '025', name: 'Room for a new perspective.', client: 'Common Ground', kind: 'Digital experience', due: 'Dec 12', progress: 48, status: 'review', tone: 'mint', initials: 'JM' },
  { id: '024', name: 'Good things take their time.', client: 'Slow Assembly', kind: 'Art direction', due: 'Dec 16', progress: 24, status: 'hold', tone: 'butter', initials: 'RK' },
];
const statusLabels = { active: 'In progress', review: 'In review', hold: 'On hold' };
const navigation = [{ title: 'Overview', icon: LayoutGrid }, { title: 'Project orders', icon: FolderClosed }, { title: 'Activity', icon: Clock3 }, { title: 'People', icon: Users }];

function ProjectTrackerSpecimen({ theme, mode }: { theme: string; mode: 'dark' | 'light' }) {
  const id = useId();
  const [projects, setProjects] = useState(startingProjects);
  const [query, setQuery] = useState('');
  const [activeNav, setActiveNav] = useState('Overview');
  const [activeTab, setActiveTab] = useState('activity');
  const [noteAdded, setNoteAdded] = useState(false);
  const [filter, setFilter] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [notification, setNotification] = useState('');
  const [saving, setSaving] = useState(false);
  const [workspaceName, setWorkspaceName] = useState('The practice');
  const [digest, setDigest] = useState(true);
  const [notes, setNotes] = useState('A little structure. A lot of room to make good things.');
  const [clientName, setClientName] = useState('');
  const [projectName, setProjectName] = useState('');
  const [formError, setFormError] = useState('');
  const projectInput = useRef<HTMLInputElement>(null);
  const [syncState, setSyncState] = useState<'error' | 'loading' | 'ready'>('error');
  const selectedPalette = theme === 'mistral-ai' ? catalog['mistral-ai'].modes[mode] : undefined;
  const tokens = selectedPalette ? Object.fromEntries(Object.entries({ ...selectedPalette.tokens, ...selectedPalette.siteOverrides }).filter(([name]) => !name.startsWith('--font-'))) as CSSProperties : undefined;
  const matching = projects.filter(project => (!filter || project.status === 'active') && `${project.name} ${project.client} ${project.id}`.toLowerCase().includes(query.toLowerCase()));
  const notify = (message: string) => setNotification(message);

  function createOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!projectName.trim() || !clientName.trim()) {
      setFormError('Add a project name and client to create this order.');
      if (!projectName.trim()) projectInput.current?.focus();
      return;
    }
    setProjects(items => [...items, { id: String(27 + items.length - startingProjects.length).padStart(3, '0'), name: projectName.trim(), client: clientName.trim(), kind: 'New project', due: 'Not set', progress: 0, status: 'active', tone: 'lilac', initials: 'YOU' }]);
    setDialogOpen(false); setFormError(''); setProjectName(''); setClientName(''); setQuery('');
    notify('Project order created. Your new project is in the ledger.');
  }

  async function saveWorkspace(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    await new Promise(resolve => window.setTimeout(resolve, 650));
    setSaving(false); notify('Workspace details saved for this preview.');
  }

  async function retrySync() {
    setSyncState('loading');
    await new Promise(resolve => window.setTimeout(resolve, 650));
    setSyncState('ready'); notify('Everything is up to date.');
  }

  return <div className="theme-kit sp-workspace" data-design={theme} data-mode={mode} style={tokens}>
    <header className="sp-topbar"><div className="sp-wordmark"><span className="sp-mark" aria-hidden="true">p.</span><strong>Project desk</strong><span className="sp-topbar-divider" /><span className="sp-topbar-context">Sample workspace</span></div><div className="sp-topbar-actions"><span className="sp-live"><i />All changes saved</span><Button variant="quiet" aria-label="Show notifications" onClick={() => notify('You are all caught up. No new notifications.')}><Bell size={17} /></Button><span className="sp-avatar" role={theme === 'ant' ? 'img' : undefined} aria-label="Alex Lee">AL</span></div></header>
    <div className="sp-layout">
      <aside className="sp-sidebar tk-sidebar" aria-label="Workspace navigation">
        <button type="button" className="sp-workspace-select" onClick={() => notify('You are in The practice, your sample workspace.')}><span className="sp-workspace-icon" aria-hidden="true">T</span><span><strong>The practice</strong><small>Studio workspace</small></span><ChevronDown size={13} /></button>
        <p className="sp-nav-label">Workspace</p>
        <nav aria-label="Project desk">{navigation.map(({ title, icon: Icon }) => <button key={title} type="button" aria-current={activeNav === title ? 'page' : undefined} onClick={() => { setActiveNav(title); if (title === 'People') setActiveTab('people'); else if (title === 'Activity') setActiveTab('activity'); document.getElementById(id + (title === 'Project orders' ? '-ledger' : title === 'Overview' ? '-projects' : '-activity'))?.scrollIntoView({ block: 'center', behavior: 'smooth' }); }}><Icon size={16} strokeWidth={1.6} /><span>{title}</span>{title === 'Project orders' && <span className="sp-nav-count">{projects.length}</span>}</button>)}</nav>
        <hr className="tk-rule" />
        <div className="sp-sidebar-section"><p className="sp-nav-label">Pinned projects</p>{startingProjects.map(project => <button className="sp-pinned" type="button" key={project.id} onClick={() => { setQuery(project.client); document.getElementById(id + '-ledger')?.scrollIntoView({ block: 'center', behavior: 'smooth' }); }}><span className="sp-pin-dot" data-tone={project.tone} /><span>{project.client}</span><ArrowUpRight size={12} /></button>)}</div>
        <div className="sp-sidebar-bottom"><p className="sp-small-note">A place for your<br />work in progress.</p><hr className="tk-rule" /><Button variant="quiet" onClick={() => document.getElementById(id + '-settings')?.scrollIntoView({ block: 'center', behavior: 'smooth' })}><Settings2 size={15} />Workspace settings</Button><Button variant="quiet" onClick={() => notify('Try creating an order, searching the ledger, or changing workspace settings.')}><CircleHelp size={15} />A little help</Button></div>
      </aside>
      <main className="sp-body">
        <div className="sp-breadcrumb"><span>Workspace</span><span aria-hidden="true">/</span><strong>Overview</strong><span className="sp-page-date">Wednesday, December 02</span></div>
        <section className="sp-heading"><div><p className="sp-eyebrow">Make room for good work</p><h1>The project desk.</h1><p>Projects, people, and next steps in one place.</p></div><Button onClick={() => { setFormError(''); setDialogOpen(true); }}><Plus size={16} />New project order</Button></section>
        <section aria-labelledby={id + '-projects'}><div className="sp-section-heading"><div><p className="sp-eyebrow">On the desk</p><h2 id={id + '-projects'}>Work in progress</h2></div><Button variant="quiet" onClick={() => document.getElementById(id + '-ledger')?.scrollIntoView({ block: 'center', behavior: 'smooth' })}>View project ledger<ArrowUpRight size={14} /></Button></div>
          <div className="sp-project-grid">{projects.slice(0, 3).map(project => <Card key={project.id} tone={project.tone} className="sp-project-card"><CardHeader><span className="sp-order-number sp-project-number">Project order / {project.id}</span><Button variant="quiet" aria-label={'Show ' + project.client + ' details'} onClick={() => notify(`${project.client}: ${project.kind}. ${project.progress}% complete, due ${project.due}.`)}><MoreHorizontal size={18} /></Button></CardHeader><CardContent><div className="sp-project-meta"><span>{project.client}</span><Badge status={project.status}>{statusLabels[project.status]}</Badge></div><h3>{project.name}</h3><p className="sp-project-kind">{project.kind}</p><div className="sp-progress-label"><span>Progress</span><strong>{project.progress}%</strong></div><progress className="tk-progress" value={project.progress} max="100" aria-label={project.client + ' progress'} /></CardContent><CardFooter><span className="sp-avatar sp-avatar-small">{project.initials}</span><span className="sp-project-due"><Clock3 size={12} />Due {project.due}</span><span className="tk-stamp">Order {project.id}</span></CardFooter></Card>)}</div>
        </section>
        <div className="sp-stat-strip" role={theme === 'ant' ? 'group' : undefined} aria-label="Workspace summary"><div><span>Open projects</span><strong>{String(projects.length).padStart(2, '0')}<ArrowUpRight size={15} /></strong></div><div><span>In progress</span><strong>{String(projects.filter(project => project.status === 'active').length).padStart(2, '0')}<span className="sp-stat-note">Good momentum</span></strong></div><div><span>Team members</span><strong>04<span className="sp-stat-avatars"><i>AL</i><i>JM</i><i>+2</i></span></strong></div><div><span>Next delivery</span><strong className="sp-stat-date">Dec 08<span className="sp-stat-note">Forma Studio</span></strong></div></div>
        <div className="sp-content-grid">
          <Card className="sp-ledger" aria-labelledby={id + '-ledger'}><CardHeader><div><p className="sp-eyebrow">Every detail, accounted for</p><h2 id={id + '-ledger'}>The project ledger</h2></div><span className="tk-stamp">{projects.length} open orders</span></CardHeader><CardContent><div className="sp-ledger-controls"><label className="sp-search"><Search size={15} aria-hidden="true" /><Input value={query} onChange={event => setQuery(event.target.value)} placeholder="Find a project or client…" aria-label="Search project ledger" /></label><Button variant="secondary" aria-pressed={filter} onClick={() => setFilter(value => !value)}><ListFilter size={14} />{filter ? 'Active only' : 'Filter'}</Button></div></CardContent>{matching.length ? <Table><caption className="sp-sr-only">Project orders and current delivery status</caption><thead><tr><th scope="col">Project / client</th><th scope="col">Status</th><th scope="col">Due date</th><th scope="col">Order</th></tr></thead><tbody>{matching.map(project => <tr key={project.id}><td><strong>{project.client}</strong><small>{project.kind}</small></td><td><Badge status={project.status}>{statusLabels[project.status]}</Badge></td><td>{project.due}</td><td><span className="sp-order-id">#{project.id}</span></td></tr>)}</tbody></Table> : <div className="sp-empty"><Search size={24} /><h3>No projects found</h3><p>Try another name or clear your filters.</p><Button variant="secondary" onClick={() => { setQuery(''); setFilter(false); }}>Clear search</Button></div>}<CardFooter><span className="sp-muted">Showing {matching.length} of {projects.length} projects</span><Button variant="quiet" onClick={() => { setFormError(''); setDialogOpen(true); }}><Plus size={13} />Add order</Button></CardFooter></Card>
          <Card className="sp-settings" aria-labelledby={id + '-settings'}><CardHeader><div><p className="sp-eyebrow">Make yourself at home</p><h2 id={id + '-settings'}>Workspace details</h2></div><SlidersHorizontal size={17} /></CardHeader><CardContent><form className="sp-form" onSubmit={saveWorkspace}><label htmlFor={id + '-workspace'}>Workspace name<Input id={id + '-workspace'} value={workspaceName} onChange={event => setWorkspaceName(event.target.value)} required maxLength={60} /></label><div className="sp-form-pair"><label htmlFor={id + '-team'}>Team size<Select id={id + '-team'} defaultValue="small"><option value="solo">Just me</option><option value="small">2–5 people</option><option value="large">6–12 people</option></Select></label><label htmlFor={id + '-week'}>Week starts<Select id={id + '-week'} defaultValue="monday"><option value="monday">Monday</option><option value="sunday">Sunday</option></Select></label></div><label htmlFor={id + '-notes'}>A note to your team<Textarea id={id + '-notes'} rows={3} value={notes} onChange={event => setNotes(event.target.value)} maxLength={240} /></label><Switch checked={digest} onChange={event => setDigest(event.target.checked)}>Send a weekly project digest</Switch><Button type="submit" disabled={saving} aria-busy={saving}>Save workspace details{!saving && <ArrowUpRight size={14} />}</Button><p className="sp-field-hint">Changes stay in this sample workspace.</p></form></CardContent></Card>
        </div>
        <section className="sp-state-strip" aria-label="Component states"><div><p className="sp-eyebrow">The small details</p><h2>Made for the everyday.</h2></div><div className="sp-state-controls"><Button variant="secondary" onClick={() => notify('Secondary action selected.')}><Check size={14} />Secondary</Button><Button variant="quiet" onClick={() => notify('Quiet action selected.')}>Quiet action</Button><Button disabled>Unavailable</Button><Button variant="danger" onClick={() => notify('Nothing was removed. This is a sample destructive action.')}>Remove</Button><Checkbox defaultChecked>Ready for review</Checkbox></div></section>
        <div className="sp-notes-grid"><Card id={id + '-activity'}><CardContent><Tabs label="Workspace updates" value={activeTab} onValueChange={setActiveTab} items={[{ id: 'activity', label: 'Activity', content: <ol className="sp-activity-list"><li><span className="sp-activity-dot" /><div><p><strong>Alex</strong> updated the Forma Studio order.</p><small>Today, 10:24 am</small></div><span className="sp-activity-tag">#026</span></li><li><span className="sp-activity-dot" /><div><p><strong>Jamie</strong> shared a new direction for review.</p><small>Yesterday, 4:15 pm</small></div><span className="sp-activity-tag">#025</span></li></ol> }, { id: 'notes', label: 'Notes', content: <div className="sp-empty sp-empty-compact"><FileText size={20} /><h3>{noteAdded ? 'Keep the good work moving.' : 'A clean page, for now.'}</h3><p>{noteAdded ? 'A sample note: share the next direction with your team before Friday.' : 'Add your first note to keep the details together.'}</p><Button variant="secondary" onClick={() => { setNoteAdded(value => !value); notify(noteAdded ? 'Sample note removed.' : 'A sample note was added.'); }}>{noteAdded ? 'Remove sample note' : 'Add a sample note'}</Button></div> }, { id: 'people', label: 'People', content: <div id={id + '-people'} className="sp-people"><span className="sp-avatar">AL</span><div><strong>Alex Lee</strong><p>Workspace owner</p></div><Badge>Online</Badge></div> }]} /></CardContent></Card><div className="sp-help-stack"><div className="tk-alert" data-status={syncState === 'error' ? 'error' : 'success'} role={syncState === 'error' ? 'alert' : 'status'}><div><strong>{syncState === 'error' ? 'Your latest files could not sync.' : syncState === 'loading' ? 'Checking your latest files…' : 'Your files are up to date.'}</strong><p>{syncState === 'error' ? 'Your project details are safe. Give it another try.' : syncState === 'loading' ? 'You can keep working while we check.' : 'Everything is together, just as it should be.'}</p></div>{syncState !== 'ready' && <Button variant="secondary" disabled={syncState === 'loading'} aria-busy={syncState === 'loading'} onClick={retrySync}>Retry sync</Button>}</div><details className="sp-details"><summary>What happens when I create an order?<Plus size={15} /></summary><p>A new project appears in your ledger. These sample changes last until you reload the page.</p></details></div></div>
        <footer className="sp-footer"><span>Good work starts with a little space.</span><span>Project desk<span aria-hidden="true">↗</span></span></footer>
      </main>
    </div>
    {notification && <div className="sp-toast tk-alert" role="status"><span><Check size={16} />{notification}</span><Button variant="quiet" aria-label="Dismiss notification" onClick={() => setNotification('')}><X size={15} /></Button></div>}
    <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} title="Make space for a new project."><form className="sp-form" noValidate onSubmit={createOrder}>{formError && <p id={id + '-order-error'} className="sp-form-error" role="alert">{formError}</p>}<label htmlFor={id + '-project'}>Project name<Input ref={projectInput} id={id + '-project'} value={projectName} onChange={event => setProjectName(event.target.value)} aria-invalid={!!formError && !projectName.trim()} aria-describedby={formError ? id + '-order-error' : undefined} maxLength={90} placeholder="Something worth making" /></label><label htmlFor={id + '-client'}>Client<Input id={id + '-client'} value={clientName} onChange={event => setClientName(event.target.value)} aria-invalid={!!formError && !clientName.trim()} aria-describedby={formError ? id + '-order-error' : undefined} maxLength={60} placeholder="Who are we making it for?" /></label><p className="sp-field-hint">Both fields are required. Your order is saved for this preview.</p><div className="sp-dialog-actions"><Button variant="secondary" onClick={() => setDialogOpen(false)}>Cancel</Button><Button type="submit">Create project order<ArrowUpRight size={14} /></Button></div></form></Dialog>
  </div>;
}

export default function Specimen(props: { theme: string; mode: 'dark' | 'light' }) {
  return <ProjectTrackerSpecimen {...props} />;
}
