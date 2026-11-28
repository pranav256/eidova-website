import type { DesignSystem, ThemeMode } from './design-catalog';

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]!);

export function themeHtml(system: DesignSystem, mode: ThemeMode): string {
  const palette = system.modes[mode];
  const tokens = { ...palette.tokens, ...palette.siteOverrides };
  const variables = Object.entries({ ...tokens, '--primary': tokens['--action'] ?? tokens['--primary'], '--primary-foreground': tokens['--action-foreground'] ?? tokens['--primary-foreground'] }).map(([key, value]) => `${key}:${value.replace(/[<>]/g, '')}`).join(';');
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; form-action 'none'; base-uri 'none'">
<title>${escapeHtml(system.title)} — HTML sample</title>
<!-- Theme tokens: ${escapeHtml(system.title)}. License: ${escapeHtml(system.license ?? 'MIT')}. Font stacks use locally installed fonts and system fallbacks. -->
<style>
:root{${variables};--font-geist-sans:Geist;--font-geist:Geist;--font-geist-mono:"Space Mono";--font-inter-var:Inter;--font-inter:Inter;color-scheme:${mode}}
*{box-sizing:border-box}body{margin:0;padding:clamp(1rem,5vw,3rem);background:var(--background);color:var(--foreground);font:400 1rem/1.5 var(--font-sans)}
.ds{max-width:28rem;margin:auto}form{display:grid;gap:1rem;padding:1.5rem;background:var(--card);color:var(--card-foreground);border:1px solid var(--border);border-radius:var(--radius)}
h1,p{margin:0}h1{font:500 1.5rem/1.25 var(--font-display,var(--font-sans))}.ds-supporting{color:var(--muted-foreground)}.ds-field{display:grid;gap:.5rem}
.ds-input{display:flex;min-height:44px;width:100%;border:1px solid var(--border);border-radius:var(--radius);background:var(--input);padding:.5rem 1rem;font:inherit;color:var(--foreground)}
.ds-btn{position:relative;display:inline-flex;align-items:center;justify-content:center;gap:.5rem;min-height:44px;padding:.625rem 1rem;border:1px solid transparent;border-radius:var(--radius);font:600 .875rem/1.5 var(--font-sans);cursor:pointer;justify-self:start}
.ds-btn-primary{background:var(--primary);color:var(--primary-foreground)}.ds-btn{transition:transform 120ms ease}.ds-btn:active{transform:scale(.98)}:focus-visible{outline:2px solid var(--ring);outline-offset:3px}#sample-status{min-height:3em;font-size:.875rem}
@media(hover:hover) and (pointer:fine){.ds-btn:hover{outline:1px solid var(--border);outline-offset:1px}}
@media(max-width:30rem){body{padding:1rem}form{padding:1rem;gap:.75rem}h1{font-size:1.25rem}#sample-status{min-height:2.5em}}
@media(prefers-reduced-motion:reduce){.ds-btn{transition:none;transform:none}}
</style></head><body><main class="ds"><form>
<h1>Workspace details</h1><p class="ds-supporting">Your team sees this name.</p>
<div class="ds-field"><label for="sample-project-name">Project name</label><input class="ds-input" id="sample-project-name" name="project" value="My project" required maxlength="80"></div>
<button class="ds-btn ds-btn-primary" type="submit">Save sample</button>
<p class="ds-supporting" id="sample-status" role="status">Try the controls. This is sample data.</p>
</form></main><script>
const status=document.getElementById('sample-status');
let feedbackAnimation;
document.querySelector('form').addEventListener('submit',event=>{event.preventDefault();feedbackAnimation?.cancel();status.textContent='Sample saved. Changes stay in this preview.';if(!matchMedia('(prefers-reduced-motion: reduce)').matches)feedbackAnimation=status.animate([{opacity:.4,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:180,easing:'ease-out'})});
document.querySelector('input').addEventListener('input',()=>{feedbackAnimation?.cancel();status.textContent='Try the controls. This is sample data.'});
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&parent!==window)parent.postMessage({type:'eidova-theme-preview-escape'},'*')});
</script></body></html>`;
}

export function downloadText(filename: string, content: string, type: string): void {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
