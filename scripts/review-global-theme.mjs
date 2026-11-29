// Reuse the maintained page appearance checks.
process.argv.push('--global-only');
await import('./review-page-themes.mjs');
