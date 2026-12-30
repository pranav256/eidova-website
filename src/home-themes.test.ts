import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { getFeaturedThemes, getHomeEditions } from './home-themes';
import { getRetainedThemes } from './catalog/retained';
import { mergeGeneratedThemes } from './catalog/generated';
import type { ThemeRecord, ThemeScreenshot } from './catalog/model';

const id = 'recent-i50sj5g';
const current = getRetainedThemes().find(theme => theme.id === id)!;

test('homepage editions use current catalog names and covers in the chosen order', () => {
  const themes = mergeGeneratedThemes(getRetainedThemes(), JSON.parse(readFileSync(new URL('../public/theme-assets/index.json', import.meta.url), 'utf8')), 'runtime');
  const editions = getHomeEditions(key => themes.find(theme => theme.id === key));
  assert.deepEqual(editions.map(edition => edition.id), ['ferrari', 'kami', 'pacman']);
  for (const edition of editions) {
    const theme = themes.find(theme => theme.id === edition.id)!;
    assert.equal(edition.title, theme.title);
    assert.equal(edition.image, `/theme-covers/${theme.implementation.revision}.webp`);
    assert.ok(readFileSync(new URL(`../public${edition.image}`, import.meta.url)).length);
  }
  const updated = getHomeEditions(key => ({ ...themes[0], id: key, title: 'Updated design', coverHref: '/updated-cover.webp' }));
  assert.ok(updated.every(edition => edition.title === 'Updated design' && edition.image === '/updated-cover.webp'));
});

test('a missing homepage edition or cover fails explicitly', () => {
  assert.throws(() => getHomeEditions(() => undefined), /Missing homepage design ferrari/);
  assert.throws(() => getHomeEditions(() => ({ ...current, coverHref: undefined })), /Missing homepage design ferrari/);
});
const revision = 'a'.repeat(64);
const shot: ThemeScreenshot = {
  url: '/theme-assets/current.png', alt: 'Old catalog title standalone website',
  caption: 'Under Canvas at desktop width.', retained: false, view: 'standalone', sourceRevision: revision,
};
function resolve(screenshots: ThemeScreenshot[], passed = true) {
  return (key: string): ThemeRecord | undefined => key === id ? {
    ...current, concept: { name: 'Under Canvas', audience: 'Visitors', purpose: 'Explore the travelling ring.', primaryAction: 'Choose a show' },
    implementation: { ...current.implementation, revision, screenshots,
      reviews: { standalone: passed ? 'passed' : 'unreviewed', eidova: 'unreviewed', humanApproved: false } },
  } : undefined;
}
test('unreviewed features use the corresponding illustrated covers and current catalog content', () => {
  const cards = getFeaturedThemes(resolve([]));
  assert.equal(cards.length, 5);
  assert.equal(cards[0].name, 'Under Canvas');
  assert.equal(cards[0].line, 'Explore the travelling ring.');
  assert.match(cards[0].imageAlt, /circus tent/);
  for (const card of cards) {
    const svg = readFileSync(new URL(`../public${card.image}`, import.meta.url), 'utf8');
    assert.ok(svg.includes(`<title>${card.name}</title>`));
    assert.equal(card.imageCaption, `Cover illustration for ${card.name}.`);
    assert.ok(card.imageAlt.trim());
  }
});
test('an eligible current screenshot replaces the shared illustration and caption together', () => {
  const card = getFeaturedThemes(resolve([shot]))[0];
  assert.equal(card.image, shot.url);
  assert.equal(card.imageAlt, 'Under Canvas standalone website');
  assert.equal(card.imageCaption, shot.caption);
});
test('unreviewed, retained, wrong-view, stale and incomplete screenshots never replace the cover', () => {
  const variants = [
    { ...shot, retained: true }, { ...shot, view: 'eidova' as const },
    { ...shot, sourceRevision: 'b'.repeat(64) }, { ...shot, caption: '' },
    { ...shot, alt: ' ' }, { ...shot, url: '' },
  ];
  for (const invalid of variants) {
    const card = getFeaturedThemes(resolve([invalid]))[0];
    assert.equal(card.image, '/featured/under-canvas.svg');
    assert.match(card.imageCaption, /Cover illustration/);
  }
  assert.equal(getFeaturedThemes(resolve([shot], false))[0].image, '/featured/under-canvas.svg');
  assert.equal(getFeaturedThemes(resolve([...variants, shot]))[0].image, shot.url);
  const missingRevision = resolve([{ ...shot, sourceRevision: undefined }])(id)!;
  missingRevision.implementation.revision = undefined;
  assert.equal(getFeaturedThemes(() => missingRevision)[0].image, '/featured/under-canvas.svg');
});
test('all five hero IDs, order and sources stay fixed with unavailable catalog records', () => {
  assert.deepEqual(getFeaturedThemes(() => undefined).map(card => [card.id, card.image]), [
    ['recent-i50sj5g', '/featured/under-canvas.svg'], ['recent-cv7a3zm', '/featured/night-disc.svg'],
    ['recent-40ga8dy', '/featured/all-twenty-six.svg'], ['recent-3lhe3e6', '/featured/still-hour.svg'],
    ['recent-mi01tni', '/featured/ink-reader.svg'],
  ]);
});
