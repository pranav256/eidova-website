import { CopyText } from '../migration/CopyText.client';

export function SourceExample({ code, label = 'View code' }: { code: string; label?: string }) {
  return <details className="system-code"><summary>{label}</summary><div><pre><code>{code}</code></pre><CopyText value={code} variant="outline">Copy code</CopyText></div></details>;
}
