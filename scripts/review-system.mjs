import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { browserLaunchOptions, normalizeLineEndings } from './verification-config.mjs';
import { prepareLazyImages, assertImagesDecoded } from './overhaul-image-readiness.mjs';
import { requireNextProduction } from './overhaul-public-contracts.mjs';

const origin = process.env.REVIEW_URL || 'http://127.0.0.1:5512';
const output = resolve(process.env.SYSTEM_EVIDENCE_DIR || '.work/system');
const { buildId } = await requireNextProduction({ origin });
const browser = await chromium.launch(browserLaunchOptions());
const receipt = { buildId, views: [], errors: [], checks: [], accessibility: [], geometry: [] };
const routes = [['home', '/'], ['components', '/components'], ['foundations', '/foundations']];
await mkdir(output, { recursive: true });

async function open(context, route) {
  const page = await context.newPage();
  page.on('pageerror', error => receipt.errors.push({ route: page.url(), message: error.message }));
  page.setDefaultTimeout(10000);
  assert.equal((await page.goto(route)).status(), 200, route);
  await expect(page.locator('.site-theme-frame')).toHaveAttribute('data-theme-readiness', 'ready');
  await page.evaluate(() => document.fonts.ready);
  return page;
}

async function recordGeometry(page, name, mode, width) {
  const geometry = await page.evaluate(() => {
    const frame = document.querySelector('.site-theme-frame');
    const visible = element => element.checkVisibility() && !element.closest('details:not([open]) > :not(summary)');
    const elements = [...document.querySelectorAll('main h1, main h2, main button, main input, main select, main summary, main .system-preview, main .foundation-colors, main .specimen-sheet')].filter(visible).map((element, index) => {
      const rect = element.getBoundingClientRect(), style = getComputedStyle(element);
      return { id: element.id || 'element-' + index, tag: element.tagName.toLowerCase(), label: (element.getAttribute('aria-label') || element.textContent || '').trim().slice(0, 80), interactive: element.matches('button,input,select,summary'), rect: { x: rect.x, y: rect.y + scrollY, width: rect.width, height: rect.height }, clientWidth: element.clientWidth, scrollWidth: element.scrollWidth, style: { display: style.display, rowGap: parseFloat(style.rowGap) || 0, columnGap: parseFloat(style.columnGap) || 0 } };
    });
    return { width: innerWidth, scrollWidth: document.documentElement.scrollWidth, appearance: frame.dataset.appearance, font: getComputedStyle(document.querySelector('h1')).fontFamily, background: getComputedStyle(frame).backgroundColor, elements };
  });
  assert.ok(geometry.scrollWidth <= width + 1, name + ' horizontal overflow at ' + width);
  assert.ok(geometry.font.includes('Geist'));
  const sliderHeights = await page.locator('.system-demo-form input[type="range"]').evaluateAll(nodes => nodes.map(element => element.getBoundingClientRect().height));
  assert.ok(sliderHeights.every(height => height >= 44), name + ' slider touch target at ' + width);
  const boundaries = await page.locator('#inputs input, #inputs select, .specimen-form input').evaluateAll(nodes => nodes.map(element => {
    const luminance = color => {
      const values = color.match(/[0-9.]+/g).slice(0, 3).map(value => { const n = Number(value) / 255; return n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4; });
      return .2126 * values[0] + .7152 * values[1] + .0722 * values[2];
    };
    const style = getComputedStyle(element), surface = getComputedStyle(element.closest('.specimen-sheet, .system-preview'));
    const border = luminance(style.borderTopColor);
    return [style.backgroundColor, surface.backgroundColor].map(color => { const background = luminance(color); return (Math.max(border, background) + .05) / (Math.min(border, background) + .05); });
  }));
  assert.ok(boundaries.flat().every(ratio => ratio >= 3), name + ' control boundary contrast: ' + JSON.stringify(boundaries));
  geometry.controlContrast = boundaries;
  receipt.geometry.push({ name: name + '-' + mode, viewport: { width, height: 1000, devicePixelRatio: 1 }, elements: geometry.elements });
  delete geometry.elements;
  receipt.views.push({ name, mode, width, geometry });
}

async function checkExamples() {
  const context = await browser.newContext({ baseURL: origin, viewport: { width: 1440, height: 1000 }, colorScheme: 'light', reducedMotion: 'reduce' });
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const home = await open(context, '/');
  await expect(home.locator('.site-theme-frame')).toHaveAttribute('data-appearance', 'dark');
  const specimen = home.getByRole('region', { name: 'Interactive design specimen' });
  for (const direction of ['Editorial', 'Studio', 'Interface']) {
    await specimen.getByText(direction, { exact: true }).click();
    await expect(specimen.getByRole('radio', { name: direction })).toBeChecked();
    await expect(specimen).toHaveAttribute('data-direction', direction.toLowerCase());
  }
  const radius = specimen.getByRole('slider', { name: 'Radius' });
  await radius.focus();
  await radius.press('End');
  await expect(radius).toHaveValue('24');
  await expect(specimen.locator('.specimen-sheet')).toHaveCSS('border-radius', '24px');
  const project = specimen.getByRole('textbox', { name: 'Give your idea a name' });
  await project.fill('   ');
  await specimen.getByRole('button', { name: 'Create example project' }).click();
  assert.equal(await project.evaluate(element => element.validity.valid), false);
  await project.fill('A considered website');
  await specimen.getByRole('button', { name: 'Create example project' }).press('Enter');
  await expect(specimen.locator('.specimen-form-status')).toContainText('A considered website is ready.');
  receipt.checks.push('Three specimen directions, keyboard radius, required project name and local feedback');

  const page = await open(context, '/components');
  const primary = page.getByRole('button', { name: 'Make it happen', exact: true });
  await expect(primary).toHaveCSS('background-color', 'rgb(194, 175, 255)');
  await primary.press('Enter');
  await expect(page.locator('#buttons .preview-status')).toHaveText('Primary action selected.');
  await page.getByRole('button', { name: 'Another way', exact: true }).click();
  await expect(page.locator('#buttons .preview-status')).toHaveText('Secondary action selected.');
  await expect(page.getByRole('button', { name: 'Unavailable' })).toBeDisabled();
  const email = page.getByRole('textbox', { name: 'Email address' });
  await email.fill('invalid');
  await page.getByRole('button', { name: 'Try the form' }).click();
  assert.equal(await email.evaluate(element => element.validity.valid), false);
  await email.fill('designer@example.com');
  await page.getByRole('button', { name: 'Try the form' }).click();
  await expect(page.locator('#inputs .preview-status')).toHaveText('Valid email. This example sends nothing.');
  const toggle = page.getByRole('switch', { name: 'Project updates' });
  await toggle.focus();
  await toggle.press('Space');
  await expect(toggle).not.toBeChecked();
  const trigger = page.getByRole('button', { name: 'Open example dialog' });
  const dialog = page.getByRole('dialog', { name: 'A little room to decide.' });
  await trigger.press('Enter');
  await expect(dialog.getByRole('button', { name: 'Cancel', exact: true })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(dialog.getByRole('button', { name: 'Confirm example' })).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(dialog.getByRole('button', { name: 'Cancel', exact: true })).toBeFocused();
  assert.equal(await dialog.evaluate(element => element.matches(':modal')), true);
  await primary.evaluate(element => element.focus());
  await expect(dialog.getByRole('button', { name: 'Cancel', exact: true })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  await trigger.click();
  await dialog.getByRole('button', { name: 'Confirm example' }).click();
  await expect(page.locator('#dialogs .preview-status')).toContainText('Example confirmed.');
  await trigger.click();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(page.locator('#dialogs .preview-status')).not.toContainText('Example confirmed.');
  await page.getByRole('button', { name: 'Dismiss example notice' }).click();
  await page.getByRole('button', { name: 'Show notice again' }).click();
  await expect(page.locator('#feedback .demo-notice')).toContainText('All the pieces are here.');
  await page.getByRole('slider', { name: 'Adjust example progress' }).press('End');
  await expect(page.getByRole('progressbar')).toHaveAttribute('value', '100');
  receipt.checks.push('Buttons, email validation, keyboard switch, dialog focus/Escape/reopen, dismiss/reopen notice and progress');

  const source = page.locator('#buttons .system-code');
  await source.locator('summary').press('Enter');
  const code = await source.locator('code').innerText();
  assert.ok(code.includes(String.fromCharCode(10, 10) + '<Button'));
  assert.ok(!code.includes(String.fromCharCode(92) + 'n'));
  await source.getByRole('button', { name: 'Copy code' }).click();
  await expect(source.getByRole('status')).toHaveText('Copied to clipboard.');
  assert.equal(normalizeLineEndings(await page.evaluate(() => navigator.clipboard.readText())), code);
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async () => { throw new Error('Denied for recovery test'); } } }));
  const inputSource = page.locator('#inputs .system-code');
  await inputSource.locator('summary').click();
  await inputSource.getByRole('button', { name: 'Copy code' }).click();
  await expect(inputSource.getByRole('status')).toHaveText('Select the text and copy it manually.');
  await page.screenshot({ path: resolve(output, 'components-code.png'), fullPage: true });
  receipt.checks.push('Rendered code newlines, actual browser clipboard roundtrip and denied-copy recovery');

  const settings = page.locator('.design-menu summary');
  await settings.click();
  const appearance = page.getByRole('combobox', { name: 'Appearance' });
  await appearance.selectOption('light');
  await expect(primary).toHaveCSS('background-color', 'rgb(91, 64, 198)');
  await settings.press('Escape');
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Foundations', exact: true }).click();
  await expect(page.locator('.site-theme-frame')).toHaveAttribute('data-appearance', 'light');
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('The building blocks,');
  await page.locator('.design-menu summary').click();
  await appearance.selectOption('dark');
  await expect(page.locator('.site-theme-frame')).toHaveAttribute('data-appearance', 'dark');
  await page.locator('.design-menu summary').press('Escape');
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Foundations', exact: true }).click();
  await page.goBack();
  await expect(page.locator('.site-theme-frame')).toHaveAttribute('data-appearance', 'dark');
  await page.goForward();
  await expect(page.locator('.site-theme-frame')).toHaveAttribute('data-appearance', 'dark');
  await page.goto('/foundations');
  await expect(page.locator('.site-theme-frame')).toHaveAttribute('data-appearance', 'dark');
  await page.locator('.design-menu summary').click();
  await appearance.selectOption('system');
  await expect(page.locator('.site-theme-frame')).toHaveCSS('color-scheme', 'light');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator('.site-theme-frame')).toHaveCSS('color-scheme', 'dark');
  const foundationsLink = page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Foundations', exact: true });
  await page.locator('.design-menu summary').press('Escape');
  await foundationsLink.focus();
  await page.setViewportSize({ width: 900, height: 1000 });
  await expect(page.locator('.mobile-menu summary')).toBeFocused();
  await page.setViewportSize({ width: 1440, height: 1000 });
  await expect(foundationsLink).toBeFocused();
  receipt.checks.push('Dark default, explicit light/dark/system, semantic colors, saved preferences, connected navigation and history');
  await context.close();
}

try {
  await checkExamples();
  for (const width of [320, 390, 768, 1440]) for (const mode of ['dark', 'light']) {
    const context = await browser.newContext({ baseURL: origin, viewport: { width, height: 1000 }, colorScheme: mode === 'dark' ? 'light' : 'dark', reducedMotion: 'reduce' });
    for (const [name, route] of routes) {
      const page = await open(context, route + '?mode=' + mode);
      await expect(page.locator('.site-theme-frame')).toHaveAttribute('data-appearance', mode);
      await page.screenshot({ path: resolve(output, name + '-' + width + '-' + mode + '-opening.png') });
      await prepareLazyImages(page);
      await assertImagesDecoded(page);
      await recordGeometry(page, name, mode, width);
      await page.screenshot({ path: resolve(output, name + '-' + width + '-' + mode + '-full.png'), fullPage: true });
      const { violations, incomplete } = await new AxeBuilder({ page }).exclude('iframe').analyze();
      receipt.accessibility.push({ name, mode, width, violations, incomplete });
      if (width === 390 && mode === 'dark') {
        await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), name + ' enlarged text overflow');
        await page.screenshot({ path: resolve(output, name + '-390-text-200.png'), fullPage: true });
      }
      console.log(name + ' ' + width + ' ' + mode + ' reviewed');
      await page.close();
    }
    await context.close();
  }
  assert.deepEqual(receipt.errors, []);
  assert.deepEqual(receipt.accessibility.flatMap(view => view.violations.map(rule => ({ name: view.name, width: view.width, mode: view.mode, id: rule.id, targets: rule.nodes.map(node => node.target) }))), []);
} catch (error) {
  receipt.errors.push({ message: error.message });
  throw error;
} finally {
  await writeFile(resolve(output, 'review.json'), JSON.stringify(receipt, null, 2));
  await writeFile(resolve(output, 'spacing-input.json'), JSON.stringify({ states: receipt.geometry }, null, 2));
  await browser.close();
}
console.log(JSON.stringify({ buildId, views: receipt.views.length, checks: receipt.checks, errors: receipt.errors.length }));
