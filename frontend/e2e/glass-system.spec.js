import { test, expect } from '@playwright/test';

async function isolate(page) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.pathname.includes('/api/v1')) {
      const path = url.pathname.split('/api/v1')[1];
      const body = ['/settings', '/site-photos'].includes(path) ? {} : ['/hero/active', '/volunteer/me'].includes(path) ? null : [];
      return route.fulfill({ contentType: 'application/json', body: JSON.stringify(body) });
    }
    if (!['127.0.0.1', 'localhost'].includes(url.hostname)) return route.abort();
    return route.continue();
  });
}

for (const width of [390, 1440]) {
  test(`public pages keep the shared glass system at ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    await isolate(page);
    for (const path of ['/', '/about', '/celulas', '/events', '/donate', '/volunteering', '/gallery', '/blog', '/prayer', '/conectate', '/login', '/register']) {
      await page.goto(path);
      await expect(page.locator('h1, h2').first()).toBeVisible();
      await expect(page.getByText('Unexpected Application Error!', { exact: true })).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), path).toBe(false);
      // La captura va a la carpeta de salida de la prueba (ignorada por git), no a docs/.
      if (['/', '/about', '/donate'].includes(path)) await page.screenshot({ path: testInfo.outputPath(`${width}-${path.slice(1) || 'home'}.png`) });
    }
  });
}

test('el cristal vive solo sobre la foto y no sigue al cursor', async ({ page }) => {
  await isolate(page);
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/login');
  // En la página no hay cristal: el formulario va sobre el fondo, sin tarjeta.
  await expect(page.locator('main .liquid-glass, main .glass-light')).toHaveCount(0);
  // El único cristal es la barra, que va sobre la foto que abre la página.
  const barra = page.locator('.s-barra');
  await expect(barra).toBeVisible();
  const leer = () => barra.evaluate(el => { const estilo = getComputedStyle(el); return { fondo: estilo.backgroundColor, imagen: estilo.backgroundImage, filtro: estilo.backdropFilter || estilo.webkitBackdropFilter, reflejo: getComputedStyle(el, '::after').content }; });
  const material = await leer();
  expect(material.filtro).toContain('blur');
  expect(material.reflejo).toBe('none');
  await barra.hover({ position: { x: 300, y: 10 } });
  expect(await leer()).toEqual(material);
  expect(await barra.getAttribute('style') || '').not.toContain('--spec-');
});

test('an HTML response from an API rewrite is rejected before rendering a feed', async ({ page }) => {
  await isolate(page);
  await page.route('**/api/v1/fixture/html', route => route.fulfill({ contentType: 'text/html', body: '<!doctype html><html><body>SPA fallback</body></html>' }));
  await page.goto('/');
  const result = await page.evaluate(async () => {
    const { default: api } = await import('/src/lib/apiClient.js');
    try { await api.get('/fixture/html'); return 'accepted'; }
    catch (err) { return err.message; }
  });
  expect(result).toBe('La API devolvió una respuesta inválida.');
});
