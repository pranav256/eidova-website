import type { ThemeRecord } from './catalog/model';

export type HomeEdition = { id: string; title: string; image: string; material: string };

export function getHomeEditions(resolveTheme: (id: string) => ThemeRecord | undefined): HomeEdition[] {
  return [
    { id: 'ferrari', material: 'Carbon and racing red' },
    { id: 'kami', material: 'Ink on warm paper' },
    { id: 'pacman', material: 'An arcade-inspired system' },
  ].map(edition => {
    const theme = resolveTheme(edition.id);
    const image = theme?.coverHref ?? (theme?.implementation.revision ? `/theme-covers/${theme.implementation.revision}.webp` : undefined);
    if (!theme || !image) throw new Error(`Missing homepage design ${edition.id}`);
    return { ...edition, title: theme.title, image };
  });
}

const featuredThemes = [
  {
    id: 'recent-i50sj5g',
    name: 'Under Canvas',
    category: 'Editorial',
    line: 'Choose three acts from a touring circus archive for your own playbill.',
    move: 'A year index sits beside the poster so visitors can compare editions.',
    image: '/featured/under-canvas.svg',
    imageSubject: 'A striped circus tent on a vintage playbill',
  },
  {
    id: 'recent-cv7a3zm',
    name: 'Night Disc',
    category: 'Spatial',
    line: 'Explore how much of the Moon appears lit during a lunar cycle.',
    move: 'The phase name and illumination percentage flank a textured lunar disc.',
    image: '/featured/night-disc.svg',
    imageSubject: 'A waxing gibbous moon at 85% illumination',
  },
  {
    id: 'recent-40ga8dy',
    name: 'All Twenty-Six',
    category: 'Type',
    line: 'Write a sentence that uses every letter of the alphabet.',
    move: 'The alphabet above the writing line shows which letters are missing.',
    image: '/featured/all-twenty-six.svg',
    imageSubject: 'A letter tile and a handwritten check on ruled paper',
  },
  {
    id: 'recent-3lhe3e6',
    name: 'Still Hour',
    category: 'Spatial',
    line: 'Choose a watch face and compare its markings at different times.',
    move: 'A large dial shows the effect of each change to the finish or hour marks.',
    image: '/featured/still-hour.svg',
    imageSubject: 'A porcelain watch dial with dark hour marks',
  },
  {
    id: 'recent-mi01tni',
    name: 'Ink Reader',
    category: 'Type',
    line: 'Identify a digit from the bars and spaces on a printed label.',
    move: 'A blue window picks out one digit for comparison with the key.',
    image: '/featured/ink-reader.svg',
    imageSubject: 'A barcode label with one digit highlighted',
  },
] as const;

export function getFeaturedThemes(resolveTheme: (id: string) => ThemeRecord | undefined) {
  return featuredThemes.map(feature => {
    const theme = resolveTheme(feature.id);
    const name = theme?.concept?.name ?? theme?.title ?? feature.name;
    const screenshot = theme?.implementation.revision && theme.implementation.reviews?.standalone === 'passed'
      ? theme.implementation.screenshots.find(shot => !shot.retained && shot.view === 'standalone'
        && shot.sourceRevision === theme.implementation.revision && shot.url && shot.alt.trim() && shot.caption.trim())
      : undefined;
    return {
      id: feature.id,
      name,
      category: theme?.category ?? feature.category,
      line: theme?.concept?.purpose ?? theme?.description ?? feature.line,
      move: theme?.design.summary ?? feature.move,
      image: screenshot?.url ?? feature.image,
      imageAlt: screenshot ? `${name} standalone website` : feature.imageSubject,
      imageCaption: screenshot?.caption ?? `Cover illustration for ${name}.`,
    };
  });
}
