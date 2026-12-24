async function decodeImage(image) {
  let timer;
  try {
    await Promise.race([
      image.decode(),
      new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('Image decode timed out')), 2000); }),
    ]);
    if (!image.complete || !image.naturalWidth || !image.naturalHeight) throw new Error('Image has no decoded pixels');
  } catch (error) {
    throw new Error(`${image.currentSrc || image.src}: ${error.message}`);
  } finally { clearTimeout(timer); }
}

async function settleLayout(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
}

export async function assertImagesDecoded(page) {
  for (const image of await page.locator('img').all()) await image.evaluate(decodeImage);
}

export async function prepareLazyImages(page) {
  const images = await page.locator('img').all();
  const lazyImages = await page.evaluateHandle(() => [...document.querySelectorAll('img[loading="lazy"]')]
    .map(image => ({ image, loading: image.getAttribute('loading') })));
  const scroll = await page.evaluateHandle(() => ({
    x: scrollX, y: scrollY,
    elements: [...document.querySelectorAll('*')]
      .filter(element => element.scrollHeight > element.clientHeight || element.scrollWidth > element.clientWidth)
      .map(element => ({ element, x: element.scrollLeft, y: element.scrollTop })),
  }));
  try {
    // Responsive hidden duplicates cannot intersect the viewport, even after scrolling.
    await lazyImages.evaluate(saved => { for (const { image } of saved) image.loading = 'eager'; });
    for (const image of images) {
      await image.evaluate(element => element.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }));
      await settleLayout(page);
      await image.evaluate(decodeImage);
    }
  } finally {
    try {
      await lazyImages.evaluate(saved => { for (const { image, loading } of saved) image.setAttribute('loading', loading); });
      await scroll.evaluate(saved => {
        for (const { element, x, y } of saved.elements) element.scrollTo({ left: x, top: y, behavior: 'instant' });
        window.scrollTo({ left: saved.x, top: saved.y, behavior: 'instant' });
      });
      await settleLayout(page);
    } finally { await lazyImages.dispose(); await scroll.dispose(); }
  }
}
