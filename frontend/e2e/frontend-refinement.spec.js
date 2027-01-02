import { test, expect } from '@playwright/test';
import { volunteerAreas } from './fixtures/published-content.js';

async function isolate(page) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.pathname.includes('/api/v1')) {
      const path = url.pathname.split('/api/v1')[1];
      const body = ['/settings', '/site-photos'].includes(path) ? {} : path === '/volunteer-areas' ? volunteerAreas : path === '/hero/active' ? null : [];
      return route.fulfill({ contentType: 'application/json', body: JSON.stringify(body) });
    }
    if (!['127.0.0.1', 'localhost'].includes(url.hostname)) return route.abort();
    return route.continue();
  });
}

for (const width of [320, 768, 1024]) {
  test(`main layouts fit at ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 850 });
    await isolate(page);
    for (const path of ['/about', '/conectate', '/donate', '/volunteering', '/events', '/gallery', '/blog']) {
      await page.goto(path);
      await expect(page.locator('h1')).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path).toBe(true);
      // La captura va a la carpeta de salida de la prueba (ignorada por git), no a docs/.
      if (path === '/conectate') await page.screenshot({ path: testInfo.outputPath(`${width}-connect-refined.png`), fullPage: true });
    }
  });
}

test('mobile navigation closes with Escape and removes hidden links from focus', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await isolate(page);
  await page.goto('/');
  const menu = page.getByRole('button', { name: 'Menú', exact: true });
  const sheet = page.locator('#mobile-menu');
  expect(await sheet.evaluate(el => el.inert)).toBe(true);
  await menu.click();
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  await expect(sheet.getByRole('link', { name: 'Galería', exact: true })).toBeVisible();
  expect(await page.locator('body').evaluate(el => el.style.overflow)).toBe('hidden');
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();
  expect(await sheet.evaluate(el => el.inert)).toBe(true);
  expect(await page.locator('body').evaluate(el => el.style.overflow)).not.toBe('hidden');
  await menu.click();
  await sheet.getByRole('link', { name: 'Galería', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Galería', exact: true })).toBeVisible();
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
});

test('la ventana se pinta sobre la navegación, deja inerte la página y devuelve el foco', async ({ page }) => {
  await isolate(page);
  // Dos álbumes: la ventana de la galería es la ventana compartida del sitio.
  await page.route('**/api/v1/gallery/**', route => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ data: [
    { ID: 1, title: 'Retiro - Llegada', url: '/images/backgrounds/congregacion.webp' },
    { ID: 2, title: 'Campamento - Fogata', url: '/images/backgrounds/comunidad-templo.webp' },
  ], meta: { pages: 1 } }) }));
  await page.goto('/gallery');
  const trigger = page.getByRole('button', { name: /^Retiro/ });
  await trigger.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.locator('#root [role="dialog"]')).toHaveCount(0);
  expect(await page.locator('#root').evaluate(el => el.inert)).toBe(true);
  // Es una hoja del color de la página, no un cristal.
  await expect(page.getByRole('dialog').locator('.s-ventana__hoja')).toHaveCSS('backdrop-filter', 'none');
  await page.getByRole('dialog').getByRole('button', { name: /^Siguiente/ }).click();
  await expect(page.getByRole('dialog')).toHaveAttribute('aria-label', 'Campamento');
  await page.getByRole('dialog').getByRole('button', { name: /^Anterior/ }).click();
  await expect(page.getByRole('dialog')).toHaveAttribute('aria-label', 'Retiro');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(await page.locator('#root').evaluate(el => el.inert)).toBe(false);
  await expect(trigger).toBeFocused();
});

test('public surfaces keep the real logo without decorative icons or 3D', async ({ page }) => {
  await isolate(page);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  for (const path of ['/', '/about', '/celulas', '/volunteering', '/events', '/gallery', '/blog', '/conectate']) {
    await page.goto(path);
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('canvas, model-viewer, spline-viewer, svg')).toHaveCount(0);
    await expect(page.locator('header img')).toHaveAttribute('src', '/logo.png');
    const perspective = await page.locator('main *').evaluateAll(nodes => nodes.some(el => {
      const style = getComputedStyle(el);
      return style.perspective !== 'none' || style.transformStyle === 'preserve-3d' || style.transform.startsWith('matrix3d');
    }));
    expect(perspective, path).toBe(false);
    expect(await page.locator('body').innerText()).not.toMatch(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F]/u);
  }
});

test('events keeps its hero visible while loading and can retry a failed feed', async ({ page }) => {
  await isolate(page);
  let release;
  let recovered = false;
  const gate = new Promise(resolve => { release = resolve; });
  await page.route('**/api/v1/events/**', async route => {
    await gate;
    await route.fulfill({ status: recovered ? 200 : 503, contentType: 'application/json', body: recovered ? '[]' : '{"error":"unavailable"}' });
  });
  await page.goto('/events');
  await expect(page.getByRole('heading', { name: 'Eventos', exact: true })).toBeVisible();
  await expect(page.getByRole('status')).toContainText('Cargando los eventos');
  release();
  await expect(page.getByRole('alert')).toContainText('No pudimos cargar');
  recovered = true;
  await page.getByRole('button', { name: 'Reintentar' }).click();
  await expect(page.getByText('Sin eventos publicados aún', { exact: true })).toBeVisible();
});

test('first photo is prioritized and local photos use responsive WebP', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await isolate(page);
  await page.goto('/about');
  // La foto que abre la página (no su copia desenfocada, que es el humo).
  const heroPhoto = page.locator('.s-apertura__foto > div > img');
  await expect(heroPhoto).toHaveAttribute('loading', 'eager');
  await expect(heroPhoto).toHaveAttribute('fetchpriority', 'high');
  await expect(heroPhoto).toHaveAttribute('srcset', /\.webp 640w, .*\.webp 1600w/);
  expect(await heroPhoto.evaluate(el => el.currentSrc)).toMatch(/\.webp$/);
  const valid = await heroPhoto.evaluate(el => el.complete && el.naturalWidth > 0);
  expect(valid).toBe(true);
});

for (const width of [390, 1440]) {
  // Todo lo administrado de un departamento está en la página: su texto y
  // sus DOS fotos, más la foto general en la escena que titula la sección.
  test(`a department shows its administered copy and both photographs in the page at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await isolate(page);
    await page.route('**/api/v1/volunteer-areas', route => route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify([{ value: 'equipo_nuevo', title: 'Equipo administrado', description: 'Descripción publicada desde el panel.', why: 'Motivo actualizado por el administrador.' }]),
    }));
    await page.route('**/api/v1/site-photos', route => route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ voluntariado_seccion: '/images/components/voluntariado_general.jpg', voluntariado_equipo_nuevo: '/images/components/vol_intercesor.jpg', voluntariado_equipo_nuevo_2: '/images/components/vol_alabanza.jpg' }),
    }));
    await page.goto('/volunteering');
    const section = page.getByRole('region', { name: '¿Dónde quieres servir?', exact: true });
    await expect(section.locator('figure.s-escena img.s-foto__img')).toHaveAttribute('src', /voluntariado_general/);
    const department = section.getByRole('list', { name: 'Departamentos de voluntariado', exact: true }).getByRole('listitem');
    await expect(department).toHaveCount(1);
    await expect(department.getByRole('heading', { name: 'Equipo administrado', exact: true })).toBeVisible();
    await expect(department.getByText('Descripción publicada desde el panel.')).toBeVisible();
    await expect(department.getByText('Motivo actualizado por el administrador.')).toBeVisible();
    const photos = department.locator('img.s-foto__img');
    await expect(photos).toHaveCount(2);
    await expect(department.getByRole('img', { name: 'Equipo administrado', exact: true })).toHaveAttribute('src', /vol_intercesor/);
    await expect(photos.nth(1)).toHaveAttribute('src', /vol_alabanza/);
    await photos.nth(1).scrollIntoViewIfNeeded();
    await expect.poll(() => photos.evaluateAll(images => images.every(image => image.complete && image.naturalWidth > 0))).toBe(true);
    // La segunda va montada sobre la primera, no debajo.
    const [first, second] = [await photos.nth(0).boundingBox(), await photos.nth(1).boundingBox()];
    expect(second.y).toBeLessThan(first.y + first.height);
    expect(second.width).toBeLessThan(first.width);
    // Nada se esconde detrás de una ventana.
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.locator('main [aria-haspopup="dialog"]')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await department.getByRole('button', { name: 'Aplicar a Equipo administrado', exact: true }).click();
    const form = page.getByRole('region', { name: 'Solicitud para servir', exact: true });
    await expect(form.getByRole('radio', { name: 'Equipo administrado', exact: true })).toBeChecked();
    await expect(form.getByRole('heading', { name: 'Equipo administrado', exact: true })).toBeVisible();
    await expect(form.getByText('Motivo actualizado por el administrador.')).toBeVisible();
    await expect(form.getByRole('button', { name: 'Continuar', exact: true })).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect(await page.locator('#root').evaluate(el => el.inert)).toBe(false);
  });
}

test('the two questions recommend a department and lead to it in the page', async ({ page }) => {
  await isolate(page);
  await page.goto('/volunteering');
  await page.getByRole('button', { name: 'Dos preguntas y te decimos dónde', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Dos preguntas y te decimos dónde', exact: true })).toBeFocused();
  const quiz = page.getByRole('group', { name: 'Dos preguntas y te decimos dónde', exact: true });
  await expect(quiz.getByText('Pregunta 1 de 2', { exact: true })).toBeVisible();
  await quiz.getByRole('button', { name: 'Me encanta la música y el arte', exact: true }).click();
  await quiz.getByRole('button', { name: 'Al frente, visible', exact: true }).click();
  // Empate honesto: dos preguntas no separan Alabanza de Danza.
  await expect(quiz.getByRole('heading', { name: 'Alabanza o Danza', exact: true })).toBeVisible();
  await quiz.getByRole('button', { name: 'Ver detalle de Alabanza', exact: true }).click();
  const department = page.getByRole('list', { name: 'Departamentos de voluntariado', exact: true }).getByRole('heading', { name: 'Alabanza', exact: true });
  await expect(department).toBeFocused();
  await expect(department).toBeInViewport();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(await page.locator('#root').evaluate(el => el.inert)).toBe(false);
  // Y desde el resultado se aplica sin pasar por otra pantalla.
  await quiz.getByRole('button', { name: 'Aplicar a Danza', exact: true }).click();
  const form = page.getByRole('region', { name: 'Solicitud para servir', exact: true });
  await expect(form.getByRole('heading', { name: 'Solicitud para servir', exact: true })).toBeFocused();
  await expect(form.getByRole('radio', { name: 'Danza', exact: true })).toBeChecked();
  // Volver a contestar no arrastra la respuesta anterior.
  await quiz.getByRole('button', { name: 'Volver a intentar', exact: true }).click();
  await quiz.getByRole('button', { name: 'Amo trabajar con niños', exact: true }).click();
  await quiz.getByRole('button', { name: 'Detrás, dando soporte', exact: true }).click();
  await expect(quiz.getByRole('heading', { name: 'Maestros de Niños', exact: true })).toBeVisible();
});

test('the application asks for confirmation before it is sent and reports the result in the page', async ({ page }) => {
  await isolate(page);
  const sent = [];
  let fail = true;
  await page.route('**/api/v1/volunteer/register', route => {
    sent.push(route.request().postDataJSON());
    return route.fulfill(fail ? { status: 503, contentType: 'application/json', body: '{"error":"Servicio no disponible."}' } : { status: 201, contentType: 'application/json', body: '{"id":7}' });
  });
  // El enlace profundo deja elegido el departamento y lleva a la solicitud.
  await page.goto('/volunteering?departamento=oracion');
  const form = page.getByRole('region', { name: 'Solicitud para servir', exact: true });
  await expect(form.getByRole('radio', { name: 'Oración', exact: true })).toBeChecked();
  await expect(form.getByRole('heading', { name: 'Solicitud para servir', exact: true })).toBeInViewport();
  await form.getByLabel('Nombre completo *', { exact: true }).fill('   ');
  await form.getByLabel('Correo electrónico *', { exact: true }).fill('ana@example.invalid');
  await form.getByRole('button', { name: 'Continuar', exact: true }).click();
  await expect(form.getByRole('alert')).toHaveText('Nombre y correo son requeridos');
  expect(sent).toEqual([]);
  await form.getByLabel('Nombre completo *', { exact: true }).fill('Ana Pérez');
  // El radio es nativo pero lo que se toca es su cápsula de texto.
  await form.getByRole('radiogroup').getByText('Logística', { exact: true }).click();
  await expect(form.getByRole('radio', { name: 'Logística', exact: true })).toBeChecked();
  await expect(form.getByRole('heading', { name: 'Logística', exact: true })).toBeVisible();
  await form.getByRole('button', { name: 'Continuar', exact: true }).click();
  const confirm = form.getByRole('group', { name: 'Confirmar aplicación', exact: true });
  await expect(confirm.getByRole('heading', { name: 'Confirmar aplicación', exact: true })).toBeFocused();
  await expect(confirm.getByText('Motivo publicado de Logística')).toBeVisible();
  expect(sent).toEqual([]);
  await confirm.getByRole('button', { name: 'Confirmar y Enviar', exact: true }).click();
  // Un fallo devuelve al formulario con los datos intactos.
  await expect(form.getByRole('alert')).toHaveText('Servicio no disponible.');
  await expect(form.getByLabel('Nombre completo *', { exact: true })).toHaveValue('Ana Pérez');
  fail = false;
  await form.getByRole('button', { name: 'Continuar', exact: true }).click();
  await form.getByRole('button', { name: 'Confirmar y Enviar', exact: true }).click();
  await expect(form.getByRole('heading', { name: '¡Inscripción recibida!', exact: true })).toBeFocused();
  expect(sent.at(-1)).toEqual({ name: 'Ana Pérez', email: 'ana@example.invalid', phone: '', message: '', department: 'logistica' });
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

for (const width of [390, 1440]) {
  test(`every department is in the page with its own photograph and no window at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await isolate(page);
    await page.goto('/volunteering');
    const titles = ['Alabanza', 'Danza', 'Servidores', 'Protocolo', 'Pancartas', 'Maestros de Niños', 'Técnicos Audiovisuales', 'Multimedia', 'Oración', 'Logística'];
    const list = page.getByRole('list', { name: 'Departamentos de voluntariado', exact: true });
    const items = list.getByRole('listitem');
    await expect(items).toHaveCount(10);
    await expect(list.getByRole('heading', { level: 3 })).toHaveText(titles);
    // El índice lleva a cada uno, en el orden publicado.
    const index = page.getByRole('navigation', { name: 'Elegir departamento', exact: true });
    await expect(index.getByRole('link')).toHaveText(titles);
    // Cada departamento con su propia foto (aquí, la local de respaldo).
    const scenes = await list.locator('img.s-foto__img').evaluateAll(images => images.map(image => image.getAttribute('src')));
    expect(scenes).toHaveLength(10);
    expect(new Set(scenes).size).toBe(10);
    // Cuatro composiciones que se alternan: ninguna repite la del vecino.
    const shapes = await items.evaluateAll(nodes => nodes.map(node => [...node.classList].find(name => name.startsWith('s-vol-depto--'))));
    for (let i = 1; i < shapes.length; i++) expect(shapes[i], titles[i]).not.toBe(shapes[i - 1]);
    expect(new Set(shapes).size).toBe(4);
    await index.getByRole('link', { name: 'Logística', exact: true }).click();
    await expect(list.getByRole('heading', { name: 'Logística', exact: true })).toBeFocused();
    await expect(list.getByRole('heading', { name: 'Logística', exact: true })).toBeInViewport();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.locator('main [aria-haspopup="dialog"]')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

test('a failed managed photograph falls back to the matching department scene', async ({ page }) => {
  await isolate(page);
  await page.route('**/api/v1/site-photos', route => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ voluntariado_alabanza: '/fixture/missing-background.jpg' }) }));
  await page.route('**/fixture/missing-background.jpg', route => route.fulfill({ status: 404, body: '' }));
  await page.goto('/volunteering');
  const photo = page.getByRole('list', { name: 'Departamentos de voluntariado', exact: true }).getByRole('img', { name: 'Alabanza', exact: true });
  await photo.scrollIntoViewIfNeeded();
  await expect(photo).toHaveAttribute('src', '/images/backgrounds/vol-alabanza.webp');
  await expect(photo).toBeVisible();
  await expect.poll(() => photo.evaluate(el => el.complete && el.naturalWidth > 0)).toBe(true);
});
