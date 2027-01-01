import { test, expect } from '@playwright/test';
import { volunteerAreas } from './fixtures/published-content';
const photo = '/images/backgrounds/congregacion.webp';
const second = '/images/backgrounds/comunidad-templo.webp';
const settings = { about_founders_names: 'Fundadores administrados', about_founders_description: 'Historia guardada por el administrador.', about_pastors_names: 'Pastores administrados', about_pastors_description: 'Equipo pastoral actual.', about_address: 'Dirección administrada', about_map_url: 'https://maps.google.com/?q=iglesia', about_podcast_title: 'Podcast administrado', about_podcast_schedule: 'Horario administrado', about_podcast_url: 'https://example.com/escuchar' };
async function isolate(page) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.pathname.includes('/api/v1')) {
      const path = url.pathname.split('/api/v1')[1];
      let body = [];
      if (path === '/settings') body = settings;
      if (path === '/site-photos') body = { about_pastores: second, voluntariado_logistica: photo, voluntariado_logistica_2: second };
      if (path === '/volunteer-areas') body = volunteerAreas;
      if (path === '/hero/active') body = null;
      if (path.startsWith('/gallery/')) body = { data: [{ ID: 1, title: 'Comunidad - Encuentro', url: photo }, { ID: 2, title: 'Comunidad - Celebración', url: second }], meta: { pages: 1 } };
      return route.fulfill({ contentType: 'application/json', body: JSON.stringify(body) });
    }
    if (!['localhost', '127.0.0.1'].includes(url.hostname)) return route.abort();
    return route.continue();
  });
}
for (const viewport of [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 1024, height: 768 }, { width: 1440, height: 1000 }, { width: 844, height: 390 }]) {
  test(`viewer keeps the complete photograph, backdrop and controls accessible at ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport); await isolate(page); await page.goto('/gallery');
    const trigger = page.getByRole('region', { name: 'Álbumes', exact: true }).getByRole('button', { name: /^Comunidad/ });
    await trigger.click();
    const dialog = page.getByRole('dialog', { name: 'Comunidad', exact: true });
    const figure = dialog.getByRole('figure', { name: 'Fotografía ampliada' });
    const image = figure.getByRole('img', { name: 'Comunidad', exact: true });
    await expect(image).toBeVisible();
    await expect(image).toHaveCSS('object-fit', 'contain');
    await expect.poll(() => image.evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true);
    const pane = dialog.locator('[data-photo-window]'); const box = await pane.boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0); expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(viewport.width); expect(box.y + box.height).toBeLessThanOrEqual(viewport.height);
    const next = figure.getByRole('button', { name: 'Foto siguiente', exact: true });
    await next.click();
    await expect(figure.locator('[data-scene-photo]')).toHaveAttribute('data-scene-photo', second);
    await expect(dialog.locator(':scope > div').first().locator('[data-scene-photo]')).toHaveAttribute('data-scene-photo', second);
    await next.focus(); await page.keyboard.press('ArrowLeft');
    await expect(figure.locator('[data-scene-photo]')).toHaveAttribute('data-scene-photo', photo);
    await dialog.getByRole('tab', { name: 'Información', exact: true }).click();
    await expect(figure.locator('[data-scene-photo]')).toHaveAttribute('data-scene-photo', photo);
    expect(await pane.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await dialog.getByRole('button', { name: 'Cerrar', exact: true }).click();
    await expect(dialog).toHaveCount(0); await expect(trigger).toBeFocused();
  });
}
// Voluntariado ya no abre ventanas: el índice lleva al departamento, sus dos
// fotos están en la página y «Aplicar» deja elegido el departamento en la
// solicitud, que también vive en la página.
test('departments support direct selection, both photographs in the page and the existing application flow', async ({ page }) => {
  await isolate(page); await page.goto('/volunteering');
  await page.getByRole('navigation', { name: 'Elegir departamento', exact: true }).getByRole('link', { name: 'Logística', exact: true }).click();
  const list = page.getByRole('list', { name: 'Departamentos de voluntariado', exact: true });
  const department = list.getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'Logística', exact: true }) });
  await expect(department.getByRole('heading', { name: 'Logística', exact: true })).toBeFocused();
  await expect(department.getByRole('heading', { name: 'Logística', exact: true })).toBeInViewport();
  const photos = department.locator('img.s-foto__img');
  await expect(photos).toHaveCount(2);
  await expect(department.getByRole('img', { name: 'Logística', exact: true })).toHaveAttribute('src', /congregacion/);
  await expect(photos.nth(1)).toHaveAttribute('src', /comunidad-templo/);
  await expect.poll(() => photos.evaluateAll(images => images.every(image => image.complete && image.naturalWidth > 0))).toBe(true);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await department.getByRole('button', { name: 'Aplicar a Logística', exact: true }).click();
  const form = page.getByRole('region', { name: 'Solicitud para servir', exact: true });
  await expect(form.getByRole('heading', { name: 'Solicitud para servir', exact: true })).toBeFocused();
  await expect(form.getByRole('radio', { name: 'Logística', exact: true })).toBeChecked();
  await expect(form.getByRole('heading', { name: 'Logística', exact: true })).toBeVisible();
});
test('los pastores conservan su retrato de respaldo o el que sube el equipo; visítanos y el podcast llevan a donde dicen', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await isolate(page); await page.goto('/about');
  // Los dos retratos están a la vista, sin carrusel: el de los fundadores
  // (sin foto en el panel) usa el de respaldo; el de los pastores, el subido.
  const gente = page.getByRole('region', { name: 'Pastores', exact: true });
  await expect(gente.getByRole('heading', { name: 'Fundadores administrados', exact: true })).toBeVisible();
  await expect(gente.getByRole('img', { name: 'Fundadores administrados', exact: true })).toHaveAttribute('src', /fundadores/);
  await expect(gente.getByRole('img', { name: 'Pastores administrados', exact: true })).toHaveAttribute('src', /comunidad-templo/);
  const visit = page.getByRole('region', { name: 'Visítanos y escucha', exact: true });
  await expect(visit.getByRole('link', { name: 'Cómo llegar', exact: true })).toHaveAttribute('href', settings.about_map_url);
  await visit.getByRole('button', { name: 'Copiar dirección', exact: true }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(settings.about_address);
  await expect(visit.getByRole('button', { name: 'Dirección copiada', exact: true })).toBeVisible();
  // El podcast va al lado, a la vista: ya no hay pestañas.
  await expect(visit.getByRole('tab')).toHaveCount(0);
  await expect(visit.getByRole('heading', { name: 'Podcast administrado', exact: true })).toBeVisible();
  await expect(visit.getByText('Horario administrado', { exact: true })).toBeVisible();
  await expect(visit.getByRole('link', { name: 'Escuchar podcast', exact: true })).toHaveAttribute('href', settings.about_podcast_url);
});
test('las fotos del collage flotan con el scroll sin inclinarse ni girar', async ({ page }) => {
  await isolate(page); await page.emulateMedia({ reducedMotion: 'no-preference' }); await page.goto('/about');
  // El segundo retrato: una pieza del collage que se mueve con el scroll.
  const pieza = page.locator('.s-nos-persona--espejo .s-nos-persona__foto');
  await pieza.scrollIntoViewIfNeeded();
  const leer = () => pieza.evaluate(el => { const m = new DOMMatrix(getComputedStyle(el).transform); return { a: m.a, b: m.b, c: m.c, d: m.d, y: m.m42, is2D: m.is2D }; });
  await expect.poll(async () => (await leer()).a).toBe(1);
  const antes = (await leer()).y;
  await page.mouse.wheel(0, 260);
  await expect.poll(async () => Math.abs((await leer()).y - antes)).toBeGreaterThan(0.5);
  // Solo se desplaza: sin escala, sin giro, sin perspectiva.
  const { a, b, c, d, is2D } = await leer();
  expect({ a, b, c, d, is2D }).toEqual({ a: 1, b: 0, c: 0, d: 1, is2D: true });
  // Y el cursor no la mueve: nada sigue al puntero.
  // (se espera a que el scroll suave y el resorte terminen de asentarse)
  let previa = NaN;
  await expect.poll(async () => { const actual = (await leer()).y; const igual = Math.abs(actual - previa) < 0.05; previa = actual; return igual; }, { intervals: [250] }).toBe(true);
  const caja = await pieza.boundingBox(); const quieta = (await leer()).y;
  await page.mouse.move(caja.x + caja.width * 0.9, caja.y + caja.height * 0.7);
  await page.waitForTimeout(400);
  expect(Math.abs((await leer()).y - quieta)).toBeLessThan(0.5);
});
