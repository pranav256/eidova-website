import { defaultDesignSystemId, type ThemeMode } from './design-catalog';
import palettes from './catalog-themes.json' with { type: 'json' };
import { playgroundFontKey, playgroundFonts, type LoadedPlaygroundFonts, type PlaygroundFontId } from './playground-fonts';

export const playgroundModules = [
  { kind: 'buttons', name: 'Buttons' },
  { kind: 'card', name: 'Card' },
  { kind: 'form', name: 'Form' },
  { kind: 'table', name: 'Table' },
  { kind: 'tabs', name: 'Tabs' },
  { kind: 'accordion', name: 'Accordion' },
  { kind: 'dialog', name: 'Dialog' },
  { kind: 'metrics', name: 'Metrics' },
] as const;

type ModuleKind = typeof playgroundModules[number]['kind'];
type PlaygroundBlock = { id: string; kind: ModuleKind; title: string; description: string; action: string };
export type PlaygroundAppearance = { bodyFont: PlaygroundFontId; headingFont: PlaygroundFontId };
export const defaultPlaygroundAppearance: PlaygroundAppearance = { bodyFont: 'inter', headingFont: 'inter' };

const blockDefaults: Record<ModuleKind, [string, string, string]> = {
  buttons: ['A good next step', 'Give every action the right amount of emphasis.', 'Continue'],
  card: ['Room for your next idea', 'A small space to make something useful. Start with a thought, then make it your own.', 'Start a project'],
  form: ['Make yourself at home', 'Give your workspace a name. You can change it later.', 'Save workspace'],
  table: ['Recent projects', 'A clear view of what is moving forward.', 'Add a project'],
  tabs: ['One place, two perspectives', 'Keep related information within easy reach.', 'View details'],
  accordion: ['A few useful answers', 'The details, without all the clutter.', 'Read more'],
  dialog: ['A moment to focus', 'Open a dialog to try a focused, keyboard-friendly interaction.', 'Open dialog'],
  metrics: ['The week at a glance', 'Small steps add up.', 'View activity'],
};

const moduleExamples: PlaygroundBlock[] = playgroundModules.map(({ kind }) => {
  const [title, description, action] = blockDefaults[kind];
  return { id: 'block-' + kind, kind, title, description, action };
});

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]!);

const defaults: Record<ThemeMode, Record<string, string>> = {
  light: { ...palettes[defaultDesignSystemId].modes.light.tokens, ...palettes[defaultDesignSystemId].modes.light.siteOverrides },
  dark: { ...palettes[defaultDesignSystemId].modes.dark.tokens, ...palettes[defaultDesignSystemId].modes.dark.siteOverrides },
};

function renderBlock(block: PlaygroundBlock, index: number): string {
  const title = escapeHtml(block.title);
  const description = escapeHtml(block.description);
  const action = escapeHtml(block.action || 'Continue');
  const id = block.id;
  const moduleName = playgroundModules.find(module => module.kind === block.kind)!.name;
  const intro = `<header class="block-heading"><p class="eyebrow muted">${moduleName}</p><h2 id="${id}-title">${title || moduleName}</h2><p class="muted">${description}</p></header>`;
  const button = `<button class="button" type="button" data-feedback="Your project is ready to take shape.">${action}</button>`;
  let content = '';
  switch (block.kind) {
    case 'buttons':
      content = `<div class="actions">${button}<button class="button secondary" type="button" data-feedback="Your changes have been saved in this preview.">Save for later</button><button class="button quiet" type="button" data-feedback="You can always come back to this.">Maybe later</button></div><button class="button secondary" type="button" disabled>Unavailable</button>`;
      break;
    case 'card':
      content = `<div class="card-art" aria-hidden="true"><span></span><span></span><span></span></div><p class="eyebrow">YOUR NEXT CHAPTER</p>${button}`;
      break;
    case 'form':
      content = `<form><label for="${id}-name">Workspace name<input id="${id}-name" name="workspace" required maxlength="80" placeholder="e.g. Sunday studio" autocomplete="organization"></label><label for="${id}-email">Email address<input id="${id}-email" name="email" type="email" required placeholder="you@example.com" autocomplete="email"></label><label class="checkbox"><input name="updates" type="checkbox"> Keep me in the loop</label><button class="button" type="submit">${action}</button></form>`;
      break;
    case 'table':
      content = `<div class="table-scroll"><table><caption class="sr-only">Project status and last update</caption><thead><tr><th scope="col">Project</th><th scope="col">Status</th><th scope="col">Updated</th></tr></thead><tbody><tr><th scope="row">New beginnings</th><td><span class="badge">In progress</span></td><td>Today</td></tr><tr><th scope="row">The small details</th><td><span class="badge secondary">In review</span></td><td>Yesterday</td></tr><tr><th scope="row">A fresh perspective</th><td><span class="badge secondary">Planned</span></td><td>Mon</td></tr></tbody></table></div>${button}`;
      break;
    case 'tabs':
      content = `<div class="tabs" role="tablist" aria-label="${title || 'Project views'}"><button type="button" role="tab" id="${id}-overview-tab" aria-controls="${id}-overview" aria-selected="true">Overview</button><button type="button" role="tab" id="${id}-activity-tab" aria-controls="${id}-activity" aria-selected="false" tabindex="-1">Activity</button></div><div class="tab-panel" role="tabpanel" id="${id}-overview" aria-labelledby="${id}-overview-tab" tabindex="0"><h3>Everything has a starting point.</h3><p class="muted">Bring your notes, your plans, and your best unfinished ideas.</p>${button}</div><div class="tab-panel" role="tabpanel" id="${id}-activity" aria-labelledby="${id}-activity-tab" tabindex="0" hidden><h3>A little progress, every day.</h3><p class="muted">Your workspace was created today. Add a project to start your activity.</p></div>`;
      break;
    case 'accordion':
      content = `<div class="questions"><details open><summary>Can I use these in my project?</summary><p class="muted">Yes. Ask your coding agent to use Eidova. It can choose components and adapt them to your project.</p></details><details><summary>Do these controls work?</summary><p class="muted">Yes. Try the form, switch the tabs, or open the dialog. These examples run in your browser.</p></details><details><summary>What happens to the sample data?</summary><p class="muted">The form validates locally. Your entries stay in this preview and are not sent anywhere.</p></details></div>`;
      break;
    case 'dialog':
      content = `<button class="button" type="button" data-open="${id}-dialog">${action}</button><dialog id="${id}-dialog" aria-labelledby="${id}-dialog-title" aria-describedby="${id}-dialog-description"><h2 id="${id}-dialog-title">${title || 'A moment to focus'}</h2><p id="${id}-dialog-description" class="muted">${description}</p><p>Everything in this demo stays in your browser.</p><div class="actions"><button class="button secondary" type="button" data-close>Cancel</button><button class="button" type="button" data-confirm>Looks good</button></div></dialog><p class="muted small">Try Escape to close it, or Tab to move between actions.</p>`;
      break;
    case 'metrics':
      content = `<dl class="metrics"><div><dt>Projects in motion</dt><dd>12<span class="muted">+2 this week</span></dd></div><div><dt>Tasks completed</dt><dd>48<span class="muted">A little closer</span></dd></div><div><dt>Time to create</dt><dd>8.5<span class="muted">hours this week</span></dd></div></dl>`;
      break;
  }
  return `<section class="block block-${block.kind}" aria-labelledby="${id}-title" style="--module-order:${index}">${intro}${content}<p class="status muted small" role="status" aria-live="polite"></p></section>`;
}

export function renderPlaygroundHtml(appearance: PlaygroundAppearance, options: { mode: ThemeMode; themeName: string; fonts: LoadedPlaygroundFonts; tokens?: Record<string, string>; license?: string }): string {
  if (options.fonts?.key !== playgroundFontKey([appearance.bodyFont, appearance.headingFont])) throw new Error('Load the selected fonts before rendering this page.');
  const tokens = { ...defaults[options.mode], ...options.tokens };
  tokens['--primary'] = tokens['--action'] ?? tokens['--primary'];
  tokens['--primary-foreground'] = tokens['--action-foreground'] ?? tokens['--primary-foreground'];
  if (options.tokens) {
    tokens['--card'] = options.tokens['--card'] ?? tokens['--background'];
    tokens['--card-foreground'] = options.tokens['--card-foreground'] ?? tokens['--foreground'];
    tokens['--popover'] = options.tokens['--popover'] ?? tokens['--card'];
    tokens['--popover-foreground'] = options.tokens['--popover-foreground'] ?? tokens['--foreground'];
    tokens['--secondary'] = options.tokens['--secondary'] ?? tokens['--card'];
    tokens['--secondary-foreground'] = options.tokens['--secondary-foreground'] ?? tokens['--foreground'];
    tokens['--input'] = options.tokens['--field'] ?? options.tokens['--input'] ?? tokens['--background'];
  }
  tokens['--font-sans'] = playgroundFonts.find(font => font.id === appearance.bodyFont)!.family;
  tokens['--font-display'] = playgroundFonts.find(font => font.id === appearance.headingFont)!.family;
  const variables = Object.entries(tokens).filter(([key]) => /^--[a-z0-9-]+$/i.test(key)).map(([key, value]) => `${key}:${value.replace(/[<>{};]/g, '')}`).join(';');
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; font-src data:; form-action 'none'; base-uri 'none'">
<title>Eidova component playground</title>
<meta name="generator" content="Eidova modular playground">
<style>
${options.fonts.css}
:root{${variables};--radius:12px;--gap:20px;color-scheme:${options.mode};--font-geist-sans:Geist;--font-geist:Geist;--font-geist-mono:'Space Mono';--font-inter-var:Inter;--font-inter:Inter}
*{box-sizing:border-box}body{margin:0;background:var(--background);color:var(--foreground);font:400 14px/1.55 var(--font-sans,system-ui,sans-serif)}button,input{font:inherit}button{cursor:pointer}button:disabled{cursor:not-allowed;opacity:.5}button,input,summary{touch-action:manipulation}:focus-visible{outline:2px solid var(--ring,var(--primary));outline-offset:3px}button,input,dialog{border-radius:var(--radius)}button{min-height:44px}h2,h3,p,dl{margin:0}h2,h3{font-family:var(--font-display,Georgia,serif)}h2{font-size:17px;line-height:1.3;font-weight:600;letter-spacing:-.025em}h3{font-size:16px}.page{margin:0;padding:28px}.eyebrow{font-size:10px;font-weight:650;letter-spacing:.14em}.muted{color:var(--muted-foreground)}.small{font-size:12px}.composition{display:grid;gap:var(--gap);grid-template-columns:repeat(3,minmax(0,1fr));align-items:start}.block{min-width:0;display:grid;gap:20px;padding:24px;border:1px solid var(--border);border-radius:var(--radius);background:var(--card);color:var(--card-foreground,var(--foreground))}.block-heading{display:grid;gap:7px}.block-heading p{max-width:52ch;font-size:13px}.block-heading .eyebrow{font-size:10px}.block-metrics{grid-column:span 2}.button{display:inline-flex;align-items:center;justify-content:center;justify-self:start;max-width:100%;padding:10px 16px;min-height:44px;border:1px solid transparent;background:var(--primary);color:var(--primary-foreground);font-size:12px;font-weight:600;line-height:1.5;white-space:normal}.secondary{background:var(--secondary);color:var(--secondary-foreground,var(--foreground));border-color:var(--border)}.quiet{background:transparent;color:var(--foreground);border-color:var(--border)}.actions{display:flex;flex-wrap:wrap;gap:8px}.card-art{height:110px;border-radius:max(0px,calc(var(--radius) - 4px));background:var(--secondary);display:flex;align-items:center;justify-content:center;gap:12px;overflow:hidden}.card-art span{width:52px;height:70px;border:1px solid var(--primary);border-radius:var(--radius);background:var(--card);transform:rotate(-12deg)}.card-art span:nth-child(2){height:84px;transform:rotate(8deg);background:var(--primary);opacity:.8}.card-art span:last-child{transform:rotate(22deg)}form{display:grid;gap:15px}label{display:grid;gap:7px;font-size:12px;font-weight:500}input{width:100%;min-height:44px;padding:10px 12px;background:var(--input);color:var(--foreground);border:1px solid var(--border)}input::placeholder{color:var(--muted-foreground);opacity:1}.checkbox{display:flex;align-items:center;gap:9px;font-weight:400}.checkbox input{width:16px;min-height:16px;accent-color:var(--primary)}.table-scroll{overflow:auto}table{width:100%;border-collapse:collapse;font-size:12px;text-align:left;white-space:nowrap}th,td{padding:12px 10px;border-bottom:1px solid var(--border)}thead th{color:var(--muted-foreground);font-size:10px;font-weight:500}tbody th{font-weight:500}.badge{display:inline-block;padding:3px 8px;border:1px solid var(--border);border-radius:99px;font-size:10px;background:var(--secondary);color:var(--secondary-foreground,var(--foreground))}.tabs{display:flex;gap:4px;border-bottom:1px solid var(--border)}.tabs button{padding:8px 14px;border:0;border-radius:0;background:transparent;color:var(--muted-foreground);border-bottom:2px solid transparent}.tabs button[aria-selected=true]{color:var(--foreground);border-color:var(--primary)}.tab-panel{display:grid;gap:14px}.tab-panel[hidden]{display:none}.questions details{padding:14px 0;border-bottom:1px solid var(--border)}.questions details:first-child{padding-top:0}summary{min-height:30px;cursor:pointer;font-weight:500;font-size:13px}.questions details p{padding-top:10px;font-size:12px}.metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px}.metrics div+div{border-left:1px solid var(--border);padding-left:20px}dt{font-size:11px;color:var(--muted-foreground)}dd{margin:8px 0 0;font-size:32px;font-weight:500;line-height:1.2;letter-spacing:-.04em}dd span{display:block;margin-top:7px;font-size:10px;font-weight:400;letter-spacing:0}.status:empty{display:none}dialog{width:min(420px,calc(100% - 32px));padding:28px;background:var(--background);color:var(--foreground);border:1px solid var(--border)}dialog[open]{display:grid;gap:18px}dialog::backdrop{background:#000}.preview-note{margin-top:24px;font-size:11px}.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
@media(max-width:1100px){.composition{grid-template-columns:repeat(2,minmax(0,1fr))}.block-metrics{grid-column:auto}}
@media(max-width:680px){.page{padding:24px 18px}.composition{grid-template-columns:minmax(0,1fr)}.block{padding:20px}.metrics{gap:12px}.metrics div+div{padding-left:12px}dd{font-size:26px}dt{font-size:10px}}
@media(hover:hover){.button:not(:disabled):hover{filter:brightness(.94)}summary:hover{text-decoration:underline}}
@media(prefers-reduced-motion:no-preference){.button{transition:filter .15s ease}.block{animation:module-in .32s ease both;animation-delay:calc(var(--module-order)*25ms)}@keyframes module-in{from{opacity:0;transform:translateY(7px)}to{opacity:1;transform:translateY(0)}}}
html{scrollbar-width:thin;scrollbar-color:var(--muted-foreground) var(--background)}::-webkit-scrollbar{width:7px;height:7px}::-webkit-scrollbar-track{background:var(--background)}::-webkit-scrollbar-thumb{border:2px solid var(--background);border-radius:8px;background:var(--muted-foreground)}
</style></head><body><main class="page"><h1 class="sr-only">Interactive components</h1><div class="composition">${moduleExamples.map(renderBlock).join('\n')}</div><footer class="preview-note muted">${escapeHtml(options.themeName)} · ${escapeHtml(options.license ?? palettes[defaultDesignSystemId].license)} · Sample interactions stay in your browser.</footer></main>
<script>
const reportHeight=()=>parent.postMessage({type:'eidova-preview-height',height:Math.ceil(document.body.getBoundingClientRect().height)},'*');
if(typeof ResizeObserver==='function')new ResizeObserver(reportHeight).observe(document.body);
window.addEventListener('resize',reportHeight);
document.fonts.ready.then(reportHeight);
reportHeight();
document.querySelectorAll('form').forEach(form=>{function save(event){event.preventDefault();if(form.reportValidity())form.closest('.block').querySelector('.status').textContent='Workspace saved in this preview. No data was sent.'}form.addEventListener('submit',save);form.querySelector('[type=submit]').addEventListener('click',save)});
document.querySelectorAll('[data-feedback]').forEach(button=>button.addEventListener('click',()=>{button.closest('.block').querySelector('.status').textContent=button.dataset.feedback}));
document.querySelectorAll('[data-open]').forEach(button=>button.addEventListener('click',()=>{parent.postMessage({type:'eidova-preview-dialog-open'},'*');document.getElementById(button.dataset.open).showModal()}));
document.querySelectorAll('dialog').forEach(dialog=>dialog.addEventListener('close',()=>parent.postMessage({type:'eidova-preview-dialog-close'},'*')));
document.querySelectorAll('[data-close],[data-confirm]').forEach(button=>button.addEventListener('click',()=>{const dialog=button.closest('dialog');dialog.close();if(button.hasAttribute('data-confirm'))dialog.closest('.block').querySelector('.status').textContent='All set. Your choice stays in this preview.'}));
document.querySelectorAll('[role=tablist]').forEach(list=>{const tabs=[...list.querySelectorAll('[role=tab]')];function select(tab){tabs.forEach(item=>{const active=item===tab;item.setAttribute('aria-selected',String(active));item.tabIndex=active?0:-1;document.getElementById(item.getAttribute('aria-controls')).hidden=!active});tab.focus()}tabs.forEach((tab,index)=>{tab.addEventListener('click',()=>select(tab));tab.addEventListener('keydown',event=>{let next;if(event.key==='ArrowRight')next=(index+1)%tabs.length;if(event.key==='ArrowLeft')next=(index-1+tabs.length)%tabs.length;if(event.key==='Home')next=0;if(event.key==='End')next=tabs.length-1;if(next!==undefined){event.preventDefault();select(tabs[next])}})})});
</script></body></html>`;
}
