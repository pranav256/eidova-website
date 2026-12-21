import type { SiteTheme } from './types';

// These immutable revisions contain no package font-face consumers in their adapters.
const reviewedRevisions: Record<string, string> = {
  'draft-baseline-binance': '544dc66a5d92171e49b00267eb112d780d0e5967724efb3982ed36db648ac30e',
  'draft-baseline-ferrari': '2651851b6a52cbd6ac51419543b730ea464f2d41942b2346fc6897a57ffb1921',
  'draft-baseline-playstation': '7d1b6fe2d36342f19fe8073ae1220bc48bbc1ed37b5c1557493b6131858998e8',
  'draft-beam-wayfinding': '7c71c82ec4795e093f268ea7299c580dfbb15f83e930c8f5cc2607f557d4f6bb',
  'draft-chromatic-canvas': '5b1cf3162c605a79d69f2cbb7d889faf462eccdd88ee9a94fa4c9a3720335a34',
  'draft-deepsec-lab': 'ec4134518d1b31792bf22b8db6d4d9dc77d660a5888633d649d69c80976dc176',
  'draft-focal-studio': '71cbe82e0dfcaa6bb319dc4763121aa97d6124a98e7faa4597c29f96ecb6b529',
  'draft-halftone-supply': '5d4862f8e316cf89baa54a049d9c4fbcef0fc1c1dc71eb656a9e1ad310c145f2',
  'draft-layered-assurance': 'c35ba9a072d1be54cdcbdcc700970137429d1fb9fef876fc3841b94ac0e85525',
  'draft-open-works': 'c555c2a527696cf3217371ac08317002913a86406bbaf0285d8fabc7c122b9f9',
  'draft-orbit-atlas': '77907cc370c69ed36359867d0cdf28b3cc8a971e0028c827a463b2df48608423',
  'draft-project-tracker': '0221097e4e2a1f104c076d2f79450f29b0abdafb5ecb3d36784f1487b803cf45',
  'draft-ring-workspace': '80faeb9923ecb325b5674c83afedf7b3a11c136c0a8e1da7b39097366a2780b1',
  'draft-soft-matter': '1ee1a72e0daaa4095bbdccb8a7562e70716bb1ad4066060cf96a097ccd01d132',
  'draft-threshold': '8b7a1900c43b1321f3ba403ed80a5a17e182966e88bcad79f5c90f2eafdd33ca',
};

export function themeFontPreloads(theme: SiteTheme): string[] {
  const fonts = [...new Set(theme.fonts ?? [])];
  if (reviewedRevisions[theme.id] !== theme.revision || typeof document === 'undefined' || !document.fonts) return fonts;
  const loaded = new Set<string>();
  for (const face of document.fonts) {
    if (face.family.replace(/["']/g, '') === 'Inter' && face.style === 'normal' && face.status === 'loaded') loaded.add(face.weight);
  }
  return fonts.filter(path => {
    const match = path.match(new RegExp(`^/theme-assets/${theme.id}/${theme.revision}/source/assets/inter-latin-(400|500|600)-normal\\.woff2$`));
    return !match || !loaded.has(match[1]);
  });
}
