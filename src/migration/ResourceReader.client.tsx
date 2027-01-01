'use client';
import brand from '../brand.json';

import { useEffect, useRef, useState } from 'react';
import { Button } from '../components/ui/button';
import { Textarea } from '../components/ui/textarea';
import { CopyButton } from '../components/CopyButton';
import { ResourcePreview } from './ResourcePreview.client';
import { safeResourcePath, type ResourceEntry, type ResourceFile } from './resource-types';

type Content = { path: string; state: 'loading' | 'error' | 'ready'; text?: string; asset?: string; mimeType?: string };

export default function ResourceReader({ entry, onClose, initialPreview = false }: { entry: ResourceEntry; onClose: () => void; initialPreview?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [manifest, setManifest] = useState<{ state: 'loading' | 'error' } | { state: 'ready'; files: ResourceFile[] }>({ state: 'loading' });
  const [filePath, setFilePath] = useState(initialPreview && entry.preview?.type === 'html' ? entry.preview.path || entry.entrypoint : entry.entrypoint);
  const [content, setContent] = useState<Content>({ path: filePath, state: 'loading' });
  const [preview, setPreview] = useState(initialPreview);
  const [retry, setRetry] = useState(0);
  const [resourceLink, setResourceLink] = useState('');
  const endpoint = `/api/resources/${encodeURIComponent(entry.kind)}/${encodeURIComponent(entry.id)}`;
  const file = manifest.state === 'ready' ? manifest.files.find(item => item.path === filePath) : undefined;
  const previewPath = file?.mimeType === 'text/html' ? file.path : entry.preview?.type === 'html' ? entry.preview.path : undefined;
  const previewUrl = previewPath ? endpoint + '/preview?path=' + encodeURIComponent(previewPath) : entry.preview?.url;
  const prompt = `Use ${brand.name}'s read-resource tool with uri "design://eidova/${entry.kind}/${entry.id}". Read its entrypoint, original components, assets and companion files, following nextOffset until each file is complete. Use the included build instructions. Preserve supplied licenses and attribution. Inspect scripts before running them and respect the user's permissions. Render the result, review source, copy and spacing, then repair and verify it.`;
  useEffect(() => {
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialog.current?.showModal();
    dialog.current?.querySelector<HTMLElement>('h2')?.focus();
    const url = new URL(window.location.href);
    url.searchParams.set('resource', entry.id); url.searchParams.set('resource-kind', entry.kind);
    if (initialPreview) url.searchParams.set('view', 'preview'); else url.searchParams.delete('view');
    setResourceLink(url.href);
    return () => { trigger?.focus({ preventScroll: true }); };
  }, [entry.id, entry.kind, initialPreview]);
  useEffect(() => {
    const controller = new AbortController(); let disposed = false;
    const timer = window.setTimeout(() => controller.abort(), 15000);
    setManifest({ state: 'loading' });
    fetch(endpoint, { signal: controller.signal }).then(response => { if (!response.ok) throw new Error(); return response.json(); }).then(value => {
      if (value.kind !== entry.kind || value.id !== entry.id || !Array.isArray(value.files) || !value.files.length || value.files.length > 500 || !value.files.every((item: ResourceFile) => safeResourcePath(item?.path) && Number.isSafeInteger(item.bytes) && item.bytes >= 0 && item.bytes <= 16 * 1024 * 1024 && typeof item.binary === 'boolean' && (item.mimeType === undefined || typeof item.mimeType === 'string' && item.mimeType.length <= 100) && (item.sha256 === undefined || /^[a-f0-9]{64}$/.test(item.sha256))) || !value.files.some((item: ResourceFile) => item.path === entry.entrypoint)) throw new Error();
      if (!disposed) setManifest({ state: 'ready', files: value.files });
    }).catch(() => { if (!disposed) setManifest({ state: 'error' }); }).finally(() => window.clearTimeout(timer));
    return () => { disposed = true; controller.abort(); window.clearTimeout(timer); };
  }, [endpoint, entry.id, entry.kind, entry.entrypoint, retry]);
  useEffect(() => {
    if (!file || preview) return;
    const controller = new AbortController(); let disposed = false; let asset: string | undefined;
    const timer = window.setTimeout(() => controller.abort(), 15000);
    setContent({ path: file.path, state: 'loading' });
    fetch(endpoint + '/file?path=' + encodeURIComponent(file.path), { signal: controller.signal }).then(async response => {
      if (!response.ok || !response.headers.get('content-type')?.startsWith('application/octet-stream')) throw new Error();
      const bytes = await response.arrayBuffer();
      if (bytes.byteLength !== file.bytes) throw new Error();
      if (file.sha256) {
        const digest = await crypto.subtle.digest('SHA-256', bytes);
        const actual = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
        if (actual !== file.sha256) throw new Error();
      }
      if (disposed) return;
      if (file.binary) { const mimeType = file.mimeType || 'application/octet-stream'; asset = URL.createObjectURL(new Blob([bytes], { type: mimeType })); setContent({ path: file.path, state: 'ready', asset, mimeType }); }
      else setContent({ path: file.path, state: 'ready', text: new TextDecoder().decode(bytes) });
    }).catch(() => { if (!disposed) setContent({ path: file.path, state: 'error' }); }).finally(() => window.clearTimeout(timer));
    return () => { disposed = true; controller.abort(); window.clearTimeout(timer); if (asset) URL.revokeObjectURL(asset); };
  }, [endpoint, file, retry, preview]);
  const displayed = content.path === filePath ? content : { state: 'loading' };
  return <dialog ref={dialog} className="resource-reader" aria-labelledby="resource-reader-title" onCancel={event => { event.preventDefault(); onClose(); }}>
    <div className="resource-reader-heading"><div><h2 id="resource-reader-title" tabIndex={-1}>{entry.name} files</h2><p>{entry.category} · {entry.license}{entry.attribution ? ' · ' + entry.attribution : ''}</p></div><Button variant="outline" onClick={onClose}>Close reader</Button></div>
    <div className="resource-reader-actions"><CopyButton value={prompt}>Copy agent prompt</CopyButton>{resourceLink && <CopyButton value={resourceLink} variant="outline">Copy resource link</CopyButton>}<details><summary>Agent instructions</summary><Textarea aria-label="Resource agent prompt" value={prompt} rows={5} readOnly onFocus={event => event.target.select()} /></details></div>
    {manifest.state === 'loading' && <p role="status">Loading resource files…</p>}
    {manifest.state === 'error' && <div role="alert"><p>Resource files could not load.</p><Button variant="outline" onClick={() => setRetry(value => value + 1)}>Retry loading files</Button></div>}
    {manifest.state === 'ready' && <>
      <div className="resource-file-picker"><div className="resource-file-field"><label htmlFor="resource-file">File</label><select id="resource-file" value={filePath} onChange={event => { setFilePath(event.target.value); setPreview(false); }}>{manifest.files.map(item => <option key={item.path} value={item.path}>{item.path}</option>)}</select></div><a className="text-link" href={endpoint + '/file?path=' + encodeURIComponent(filePath)} download={filePath.split('/').at(-1)}>Download file</a></div>
      {previewUrl && <div className="resource-preview-controls"><Button variant="outline" aria-pressed={preview} onClick={() => { if (!preview && previewPath) setFilePath(previewPath); setPreview(value => !value); }}>{preview ? 'Read source' : 'Preview design'}</Button></div>}
      {preview && previewUrl ? <ResourcePreview url={previewUrl} type={previewPath ? 'html' : entry.preview?.type || 'image'} name={entry.name} onClose={onClose} /> : <>
        {displayed.state === 'loading' && <p role="status">Loading file…</p>}
        {displayed.state === 'error' && <div role="alert"><p>This file could not load. Your selection is kept.</p><Button variant="outline" onClick={() => setRetry(value => value + 1)}>Retry loading file</Button></div>}
        {displayed.state === 'ready' && ('asset' in displayed && displayed.asset ? displayed.mimeType?.startsWith('image/') ? <img className="resource-file-image" src={displayed.asset} alt={filePath} /> : displayed.mimeType?.startsWith('video/') ? <video className="resource-file-media" src={displayed.asset} aria-label={filePath} controls playsInline preload="metadata" /> : displayed.mimeType?.startsWith('audio/') ? <audio src={displayed.asset} aria-label={filePath} controls preload="metadata" /> : <p>Download this file to use it in your project.</p> : <pre className="resource-file-content" tabIndex={0} aria-label={'Contents of ' + filePath}>{'text' in displayed ? displayed.text : ''}</pre>)}
      </>}
    </>}
    <div className="resource-reader-links">{resourceLink && <a href={resourceLink}>Open resource link</a>}<a href={manifest.state === 'ready' && manifest.files.some(item => item.path === 'LICENSE') ? endpoint + '/file?path=LICENSE' : '/api/resources/license'} download="LICENSE">License</a></div>
  </dialog>;
}
