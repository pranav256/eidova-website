import { ImageResponse } from 'next/og';
import brand from '../../../brand.json';
import logo from '../../../brand/logo.json';

export const dynamic = 'force-static';

export async function GET() {
  return new ImageResponse(
    <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: '100%', height: '100%', padding: '72px', background: '#0a0a0a', color: '#faf9f6' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '20px', fontSize: 44 }}><img src={logo.dataUrl} width={56} height={56} alt="" />{brand.name}</div>
      <div style={{ display: 'flex', flexDirection: 'column', fontSize: 78, lineHeight: 1.06, letterSpacing: '-4px' }}><span>Build websites</span><span>worth looking at.</span></div>
      <div style={{ fontSize: 24, color: '#b5b5b5' }}>Design systems for coding agents</div>
    </div>,
    { width: 1200, height: 630 },
  );
}
