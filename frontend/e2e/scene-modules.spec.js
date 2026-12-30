import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
const image = '/images/backgrounds/congregacion.webp';
async function isolate(page, custom = () => undefined) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.pathname.includes('/api/v1')) {
      const path = url.pathname.split('/api/v1')[1];
      const response = await custom(path, route.request(), url);
      const body = response?.body ?? (['/settings', '/site-photos'].includes(path) ? {} : path === '/hero/active' ? null : []);
      return route.fulfill({ status: response?.status || 200, contentType: 'application/json', body: JSON.stringify(body) });
    }
    if (!['localhost', '127.0.0.1'].includes(url.hostname)) return route.abort();
    return route.continue();
  });
}
for (const width of [390, 1440]) {
  test(`gallery discovers all pages, one glass panel and compact photo controls at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const requests = [];
    await isolate(page, (path, req, url) => {
      if (!path.startsWith('/gallery/')) return;
      const next = Number(url.searchParams.get('page')); requests.push(next);
      return { body: { data: next === 1 ? Array.from({ length: 5 }, (_, i) => ({ ID: i + 1, title: `Encuentro nuevo - Foto ${i}`, url: image })) : [{ ID: 20, title: 'Álbum agregado - Foto', url: image }], meta: { pages: 2 } } };
    });
    await page.goto('/gallery');
    const scene = page.getByRole('region', { name: 'Álbumes', exact: true });
    await expect(scene.getByRole('heading', { name: 'Encuentro nuevo' })).toBeVisible();
    expect([...new Set(requests)]).toEqual([1, 2]);
    await expect(scene.locator('.liquid-glass img')).toHaveCount(0);
    await scene.getByRole('button', { name: /^Siguiente/ }).click();
    await expect(scene.getByRole('heading', { name: 'Álbum agregado' })).toBeVisible();
    await scene.getByRole('button', { name: /^Anterior/ }).click();
    await expect(scene.getByRole('heading', { name: 'Encuentro nuevo' })).toBeVisible();
    await scene.getByRole('button', { name: /^Encuentro nuevo/ }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('tab', { name: 'Galería' })).toHaveAttribute('aria-selected', 'true');
    await dialog.getByRole('tab', { name: 'Fotos', exact: true }).click();
    await expect(dialog.getByRole('button', { name: /^Foto \d/ })).toHaveCount(0);
    await dialog.getByRole('button', { name: 'Foto siguiente' }).click();
    await expect(dialog.getByRole('status').first()).toHaveText('2 de 5');
    await expect(dialog.getByRole('figure', { name: 'Fotografía ampliada' }).getByRole('img', { name: 'Encuentro nuevo' })).toBeVisible();
    await page.keyboard.press('Escape'); await expect(dialog).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}
test('empty API does not resurrect local departments, albums or fixed totals', async ({ page }) => {
  await isolate(page);
  await page.goto('/volunteering');
  await expect(page.getByText('Sin departamentos publicados aún.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Alabanza', exact: true })).toHaveCount(0);
  await page.goto('/about'); await expect(page.getByText('Sin categorías publicadas aún.')).toBeVisible();
  await expect(page.getByText('~90', { exact: true })).toHaveCount(0);
  await page.goto('/gallery'); await expect(page.getByText('Sin fotos publicadas aún.')).toBeVisible();
});
test('admin institutional copy and a newly created cell flow stay accessible', async ({ page }) => {
  await isolate(page, path => {
    if (path === '/settings') return { body: { about_title: 'Título editado', about_intro: 'Presentación administrada', about_mission: 'Misión administrada' } };
    if (path === '/cell-categories') return { body: [{ ID: 81, name: 'Comunidad nueva', description: 'Descripción administrada', image_url: image, type_key: 'nuevo', is_active: true }] };
    if (path === '/cells') return { body: [{ ID: 91, name: 'Célula nueva', type: 'nuevo', leader: 'Líder de prueba', zone: 'Zona 2' }] };
  });
  await page.goto('/about'); await expect(page.getByRole('heading', { name: 'Título editado', exact: true })).toBeVisible();
  await expect(page.getByText('Misión administrada')).toBeVisible();
  await page.goto('/celulas');
  await page.getByRole('region', { name: 'Tipos de células', exact: true }).getByRole('button', { name: /^Comunidad nueva/ }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('tab', { name: 'Información', exact: true }).click();
  await expect(dialog.getByText('Descripción administrada')).toBeVisible();
  await dialog.getByRole('button', { name: 'Ver la célula Célula nueva' }).click();
  await expect(dialog.getByRole('heading', { name: 'Célula nueva' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Quiero unirme a Célula nueva' }).click();
  await expect(page.getByRole('dialog').last().getByRole('textbox').first()).toBeVisible();
});
test('blog filters use real categories and an event deep link still opens registration', async ({ page }) => {
  await isolate(page, path => {
    if (path === '/blog/') return { body: [{ ID: 1, title: 'Mensaje nuevo', slug: 'nuevo', category: 'Nueva categoría', cover_image: image }, { ID: 2, title: 'Otro mensaje', slug: 'otro', category: 'Otra categoría', cover_image: image }] };
    if (path === '/events/') return { body: [{ ID: 1, title: 'Evento uno', date: '2099-11-01', is_active: true }, { ID: 2, title: 'Evento elegido', date: '2099-11-02', is_active: true, requires_payment: false }] };
  });
  await page.goto('/blog'); await page.getByLabel('Categoría', { exact: true }).selectOption('Otra categoría');
  const scene = page.getByRole('region', { name: 'Mensajes', exact: true });
  await expect(scene.getByRole('heading', { name: 'Otro mensaje' })).toBeVisible();
  await expect(scene.getByRole('link', { name: 'Leer mensaje' })).toHaveAttribute('href', '/blog/otro');
  await page.goto('/events?id=2'); await expect(page.getByRole('heading', { name: 'Evento elegido' })).toBeVisible();
  await page.getByRole('button', { name: 'Confirmar', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByRole('dialog').getByRole('textbox').first()).toBeVisible();
});
test('normal motion keeps glass fixed and focus on navigation when scenes share a photo', async ({ page }) => {
  await isolate(page, path => path === '/cell-categories' ? { body: [{ ID: 1, name: 'Primer grupo', image_url: image }, { ID: 2, name: 'Segundo grupo', image_url: image }] } : undefined);
  await page.emulateMedia({ reducedMotion: 'no-preference' }); await page.goto('/celulas');
  const scene = page.getByRole('region', { name: 'Tipos de células', exact: true });
  // La ficha es .liquid-glass--photo; los controles del recorrido también son de cristal.
  const card = scene.locator('.liquid-glass--photo');
  const next = scene.getByRole('button', { name: /^Siguiente/ }); await next.scrollIntoViewIfNeeded();
  const before = await card.boundingBox(); await next.click();
  await expect(scene.getByRole('heading', { name: 'Segundo grupo' })).toBeVisible();
  const after = await card.boundingBox();
  const section = page.locator('section[aria-label="Tipos de células"]');
  const background = await section.locator('[data-scene-photo]').boundingBox();
  expect(Math.abs(background.height - (await section.boundingBox()).height)).toBeLessThan(1);
  expect(after.x).toBe(before.x); expect(after.y).toBe(before.y); expect(after.height).toBe(before.height);
  await expect(next).toBeFocused(); expect(await card.evaluate(el => getComputedStyle(el).transform)).toBe('none');
});

test('administrator can edit an existing gallery record and institutional settings', async ({ page }) => {
  const writes = [];
  const photo = { ID: 42, title: 'Álbum original - Foto', url: image, description: 'Original', sort_order: 0, is_active: true };
  await isolate(page, (path, request) => {
    if (request.method() === 'PUT') { writes.push({ path, data: request.postDataJSON() }); return { body: { ...request.postDataJSON(), ID: 42 } }; }
    if (path === '/admin/gallery/') return { body: { data: [photo], meta: { total: 1, page: 1, pages: 1 } } };
    if (path === '/admin/settings') return { body: [{ key: 'about_mission', label: 'Nosotros — Misión', value: 'Anterior', using_default: false }] };
  });
  const token = ['eyJhbGciOiJIUzI1NiJ9', Buffer.from(JSON.stringify({ user_id: 999, name: 'Synthetic admin', role: 'admin', exp: 2000000000 })).toString('base64url'), 'fixture'].join('.');
  await page.addInitScript(value => localStorage.setItem('token', value), token);
  await page.goto('/admin/gallery');
  await page.getByRole('button', { name: 'Editar', exact: true }).click();
  await page.getByLabel('Título', { exact: true }).fill('Álbum editado - Foto');
  await page.getByLabel('Orden', { exact: true }).fill('7');
  await page.getByRole('button', { name: 'Guardar cambios', exact: true }).click();
  expect(writes[0].path).toBe('/admin/gallery/42');
  expect(writes[0].data.title).toBe('Álbum editado - Foto');
  expect(writes[0].data.sort_order).toBe(7);
  await page.goto('/admin/settings');
  await page.getByLabel('Nosotros — Misión', { exact: true }).fill('Misión editada');
  await page.getByRole('button', { name: 'Guardar', exact: true }).click();
  expect(writes.at(-1)).toEqual({ path: '/admin/settings/about_mission', data: { value: 'Misión editada' } });
});


test.describe('Oración y lectura editorial', () => {

const photo = '/e2e/editorial/one.webp';
const nextPhoto = '/e2e/editorial/two.webp';
const imageFile = fileURLToPath(new URL('../public/images/backgrounds/congregacion.webp', import.meta.url));
const posts = [
  { ID: 71, slug: 'mensaje-administrado', title: 'Un mensaje administrado para caminar juntos como comunidad', category: 'Comunidad', cover_image: photo, excerpt: 'Un resumen editado desde el panel.', content: '<p>Contenido administrado con suficiente extensión para la lectura.</p>', CreatedAt: '2026-10-15T12:00:00Z' },
  { ID: 72, slug: 'otra-ensenanza', title: 'Otra enseñanza publicada', category: 'Enseñanza', cover_image: nextPhoto, content: '<p>Un segundo mensaje publicado por administración.</p>' },
];

async function isolate(page, custom = () => undefined) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.pathname.startsWith('/e2e/editorial/')) return route.fulfill({ path: imageFile, contentType: 'image/webp' });
    if (url.pathname.includes('/api/v1')) {
      const path = url.pathname.split('/api/v1')[1];
      const response = await custom(path, route.request());
      const body = response?.body ?? (path === '/blog/' ? posts : path.startsWith('/blog/') ? posts.find(post => path === `/blog/${post.slug}`) : path === '/site-photos' ? { hero_oracion: photo, hero_blog: photo } : path === '/settings' ? {} : []);
      return route.fulfill({ status: response?.status || 200, contentType: 'application/json', body: JSON.stringify(body ?? {}) });
    }
    if (!['localhost', '127.0.0.1'].includes(url.hostname)) return route.abort();
    return route.continue();
  });
}

for (const viewport of [{ width: 320, height: 568 }, { width: 768, height: 1024 }, { width: 1440, height: 900 }]) {
  test(`prayer keeps one usable form, private draft and retry at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    const writes = [];
    await isolate(page, (path, request) => {
      if (path !== '/contact/petition') return;
      writes.push(request.postDataJSON());
      return writes.length === 1 ? { status: 503, body: { error: 'Inténtalo de nuevo en un momento.' } } : { status: 201, body: { id: 51 } };
    });
    await page.goto('/prayer');
    await expect(page.getByRole('heading', { level: 1, name: 'Oración' })).toBeVisible();
    expect(await page.locator('h1').evaluate(el => el.getBoundingClientRect().top)).toBeGreaterThan(90);
    await expect(page.locator('main .glass-light')).toHaveCount(1);
    await expect(page.locator('main img')).toHaveAttribute('src', photo);
    await expect(page.getByLabel('Correo electrónico', { exact: true })).toBeHidden();
    await page.getByLabel('Nombre *', { exact: true }).fill('  Visitante de revisión  ');
    await page.getByLabel('Asunto *', { exact: true }).fill('Una petición de la comunidad');
    await page.getByLabel('Petición *', { exact: true }).fill('Una petición privada que debe conservarse si falla el envío.');
    const submit = page.getByRole('button', { name: 'Enviar petición', exact: true });
    await submit.click();
    await expect(page.getByRole('alert')).toHaveText('Inténtalo de nuevo en un momento.');
    await expect(page.getByLabel('Petición *', { exact: true })).toHaveValue('Una petición privada que debe conservarse si falla el envío.');
    await submit.click();
    await expect(page.getByRole('status')).toContainText('Petición recibida.');
    expect(writes[1]).toEqual({ name: 'Visitante de revisión', subject: 'Una petición de la comunidad', message: 'Una petición privada que debe conservarse si falla el envío.', category: '', email: '' });
    await page.getByRole('button', { name: 'Enviar otra petición' }).click();
    await expect(page.getByLabel('Nombre *', { exact: true })).toHaveValue('');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });

  test(`blog gives the real message priority and preserves filters and links at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await isolate(page);
    await page.goto('/blog');
    const scene = page.getByRole('region', { name: 'Mensajes', exact: true });
    await expect(scene.getByRole('heading', { name: posts[0].title })).toBeVisible();
    await expect(page.getByRole('heading', { level: 1, name: 'Blog', exact: true })).toBeVisible();
    await expect(scene.locator('.liquid-glass img')).toHaveCount(0);
    const next = scene.getByRole('button', { name: /^Siguiente/ });
    await next.click();
    await expect(scene.getByRole('heading', { name: posts[1].title })).toBeVisible();
    await expect(next).toBeFocused();
    await page.getByLabel('Categoría', { exact: true }).selectOption('Comunidad');
    await expect(scene.getByRole('heading', { name: posts[0].title })).toBeVisible();
    await expect(scene.getByRole('link', { name: 'Leer mensaje' })).toHaveAttribute('href', `/blog/${posts[0].slug}`);
    await expect(scene.locator('.collection-navigation')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });

  test(`article keeps its complete photograph inside the reader and in the background at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await isolate(page);
    await page.goto(`/blog/${posts[0].slug}`);
    const article = page.getByRole('article');
    await expect(article.getByRole('heading', { level: 1, name: posts[0].title })).toBeVisible();
    await expect(article).toContainText('Contenido administrado');
    const cover = page.getByRole('figure', { name: 'Portada del mensaje' }).getByRole('img');
    await expect(cover).toHaveAttribute('src', photo);
    expect(await cover.evaluate(el => getComputedStyle(el).objectFit)).toBe('contain');
    await expect(page.locator('main > [aria-hidden="true"] img')).toHaveAttribute('src', photo);
    await expect(article.locator('time')).toHaveAttribute('datetime', '2026-10-15T12:00:00.000Z');
    await expect(page.getByRole('button', { name: 'Escuchar', exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

test('an invalid optional email opens and focuses its field without losing the prayer', async ({ page }) => {
  await isolate(page);
  await page.goto('/prayer');
  await page.getByLabel('Nombre *', { exact: true }).fill('Visitante');
  await page.getByLabel('Asunto *', { exact: true }).fill('Asunto privado');
  await page.getByLabel('Petición *', { exact: true }).fill('Contenido privado de la petición.');
  await page.getByText('Datos opcionales', { exact: true }).click();
  await page.getByLabel('Correo electrónico', { exact: true }).fill('correo-incompleto');
  await page.getByText('Datos opcionales', { exact: true }).click();
  await page.getByRole('button', { name: 'Enviar petición', exact: true }).click();
  await expect(page.getByLabel('Correo electrónico', { exact: true })).toBeFocused();
  await expect(page.getByText('Revisa el correo electrónico.', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Petición *', { exact: true })).toHaveValue('Contenido privado de la petición.');
});

test('blog failure, retry and empty do not publish invented messages or dates', async ({ page }) => {
  let failing = true;
  await isolate(page, path => path === '/blog/' ? (failing ? { status: 503, body: {} } : { body: [] }) : undefined);
  await page.goto('/blog');
  await expect(page.getByRole('alert')).toContainText('No pudimos cargar los mensajes.');
  failing = false;
  await page.getByRole('button', { name: 'Reintentar', exact: true }).click();
  await expect(page.getByText('Sin mensajes publicados aún.', { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Leer mensaje' })).toHaveCount(0);
});

test('an article without cover, date or body keeps the managed background without fabricated metadata', async ({ page }) => {
  await isolate(page, path => path === '/blog/sin-portada' ? { body: { ID: 90, slug: 'sin-portada', title: 'Mensaje sin portada', CreatedAt: 'invalid', redirect_url: null } } : undefined);
  await page.goto('/blog/sin-portada');
  await expect(page.getByRole('article')).toBeVisible();
  await expect(page.locator('main > [aria-hidden="true"] img')).toHaveAttribute('src', photo);
  await expect(page.locator('article time')).toHaveCount(0);
  await expect(page.getByRole('figure')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Escuchar' })).toHaveCount(0);
});

test('audio controls wrap, pause and release playback when leaving the article', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.addInitScript(() => {
    window.editorialAudio = [];
    window.Audio = class {
      constructor() { this.paused = true; this.duration = 60; this.currentTime = 0; window.editorialAudio.push(this); }
      async play() { this.paused = false; this.onplay?.(); }
      pause() { this.paused = true; this.onpause?.(); }
    };
  });
  await isolate(page, path => path === '/tts' ? { body: { audio: 'AA==', engine: 'fixture' } } : undefined);
  await page.goto(`/blog/${posts[0].slug}`);
  const player = page.getByRole('group', { name: 'Lectura en voz alta' });
  await player.getByRole('button', { name: 'Escuchar', exact: true }).click();
  await expect(player).toContainText('Leyendo el mensaje');
  await player.getByRole('button', { name: 'Pausar', exact: true }).click();
  await expect(player).toContainText('Lectura en pausa');
  await player.getByRole('button', { name: 'Continuar', exact: true }).click();
  await expect(player).toContainText('Leyendo el mensaje');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('link', { name: 'Volver al blog', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Blog', exact: true })).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.editorialAudio.every(audio => audio.paused))).toBe(true);
});

test('stopping an audio request prevents late playback and permits retry', async ({ page }) => {
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  let requests = 0;
  await page.addInitScript(() => { window.editorialAudioStarts = 0; window.Audio = class { async play() { window.editorialAudioStarts += 1; } pause() {} }; });
  await isolate(page, async path => {
    if (path !== '/tts') return;
    requests += 1;
    if (requests === 1) await gate;
    return { status: 503, body: { error: 'Audio no disponible' } };
  });
  await page.goto(`/blog/${posts[0].slug}`);
  await page.getByRole('button', { name: 'Escuchar', exact: true }).click();
  await expect.poll(() => requests).toBe(1);
  await page.getByRole('button', { name: 'Detener', exact: true }).click();
  release();
  await expect(page.getByRole('button', { name: 'Escuchar', exact: true })).toBeVisible();
  expect(await page.evaluate(() => window.editorialAudioStarts)).toBe(0);
  await page.getByRole('button', { name: 'Escuchar', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Reintentar audio', exact: true })).toBeVisible();
});

});

// El cristal oscuro tiene variantes con nombre en index.css. Un estilo en linea
// que redefina sus tokens crea una variante que nadie ve desde el sistema.
test('photo scenes share one named glass variant and no component overrides the glass tokens', async ({ page }) => {
  const src = fileURLToPath(new URL('../src', import.meta.url));
  const sources = dir => readdirSync(dir, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? sources(join(dir, entry.name)) : /\.jsx?$/.test(entry.name) ? [join(dir, entry.name)] : []);
  expect(sources(src).filter(file => readFileSync(file, 'utf8').includes('--glass-dark-')).map(file => relative(src, file))).toEqual([]);

  await isolate(page, path => path === '/blog/' ? { body: [{ ID: 1, title: 'Mensaje', slug: 'mensaje', excerpt: 'Resumen' }] } : path === '/volunteer-areas' ? { body: [{ value: 'alabanza', title: 'Alabanza', description: 'Musica en los servicios' }] } : undefined);
  const material = card => card.evaluate(el => ({ blur: getComputedStyle(el).backdropFilter, fill: getComputedStyle(el).backgroundImage, inline: el.getAttribute('style') || '' }));
  await page.goto('/volunteering');
  const department = page.locator('button.liquid-glass--photo[aria-haspopup="dialog"]');
  await expect(department).toBeVisible();
  const look = await material(department);
  expect(look.blur).toBe('blur(14px) saturate(1.4) brightness(0.48)');
  expect(look.fill).toContain('rgba(255, 255, 255, 0.05)');
  expect(look.inline).not.toContain('--glass');
});

// Gama baja = poca memoria reportada por Chromium. Safari no la reporta y
// recorta los nucleos de todo iPhone, asi que los nucleos solos no clasifican.
for (const [device, memory, cores, low] of [['a 2 GB phone', 2, 8, true], ['a 4 GB quad-core phone', 4, 4, true], ['a 4 GB octa-core phone', 4, 8, false], ['an iPhone, with no memory hint and clamped cores,', null, 4, false]]) {
  test(`${device} ${low ? 'drops every blur and keeps solid surfaces' : 'keeps the glass'}`, async ({ page }) => {
    await page.addInitScript(([deviceMemory, hardwareConcurrency]) => {
      Object.defineProperty(Navigator.prototype, 'deviceMemory', { get: () => deviceMemory ?? undefined, configurable: true });
      Object.defineProperty(Navigator.prototype, 'hardwareConcurrency', { get: () => hardwareConcurrency, configurable: true });
    }, [memory, cores]);
    await isolate(page);
    await page.goto('/');
    const bar = page.locator('.s-barra').first();
    await expect(bar).toBeVisible();
    await expect(page.getByRole('link', { name: 'Ver calendario completo', exact: true })).toBeVisible();
    const blurred = () => page.evaluate(() => [...document.querySelectorAll('body *')].filter(el => el.getClientRects().length && getComputedStyle(el).backdropFilter !== 'none').length);
    if (low) {
      await expect(page.locator('html')).toHaveClass(/low-tier/);
      expect(await blurred()).toBe(0);
      // Barra maciza y sin la copia desenfocada de las fotos: nada que componer en cada cuadro.
      expect(await bar.evaluate(el => getComputedStyle(el).backgroundColor)).toBe('rgb(13, 15, 20)');
      expect(await page.locator('.s-humo__eco, .s-portada__eco').evaluateAll(list => list.filter(el => el.getClientRects().length).length)).toBe(0);
    } else {
      await expect(page.locator('html')).not.toHaveClass(/low-tier/);
      expect(await blurred()).toBeGreaterThan(0);
      expect(await bar.evaluate(el => getComputedStyle(el).backdropFilter)).toContain('blur(26px)');
    }
  });
}

// ── Ahumado primero, sin plástico (24 de diciembre) ──────────────────────────
// Decisiones del dueño al ver el sitio publicado en Safari; ver
// docs/DISENO_LIQUID_GLASS.md, «Ahumado primero, sin plástico».
test('buttons over the navy canvas are matte and scene controls share the smoked glass', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await isolate(page, path => {
    if (path === '/settings') return { body: { contact_whatsapp: '50200000000', social_instagram_url: 'https://instagram.com/ig.casadelrey/' } };
    if (path.startsWith('/gallery/')) return { body: { data: [1, 2, 3].map(n => ({ ID: n, title: `Álbum ${n} - Foto`, url: image })), meta: { pages: 1 } } };
  });
  await page.goto('/gallery');
  const finish = el => {
    const style = getComputedStyle(el);
    return { variant: el.classList.contains('liquid-glass--button'), shadow: style.boxShadow, top: style.borderTopColor, bottom: style.borderBottomColor, fill: style.backgroundImage, edge: getComputedStyle(el, '::before').content, blur: style.backdropFilter };
  };
  // Pie: relleno parejo y borde del mismo tono; sin filo brillante, reflejo, degradado ni sombra.
  const channel = page.locator('footer a.liquid-glass').first();
  await expect(channel).toBeVisible();
  const matte = await channel.evaluate(finish);
  expect(matte).toMatchObject({ variant: true, shadow: 'none', fill: 'none', edge: 'none' });
  expect(matte.top).toBe(matte.bottom);

  // Escena: los controles usan el mismo ahumado que la ficha, sin brillos.
  const scene = page.getByRole('region', { name: 'Álbumes', exact: true });
  const card = scene.locator('.liquid-glass--photo');
  const controls = scene.locator('.collection-navigation > button');
  await expect(controls).toHaveCount(2);
  for (const control of await controls.all()) {
    const look = await control.evaluate(finish);
    expect(look).toMatchObject({ variant: true, shadow: 'none', edge: 'none', blur: 'blur(14px) saturate(1.4) brightness(0.48)' });
  }

  // La ficha es breve y va abajo, en el eje del titular: la mitad superior es de la foto.
  const section = page.locator('section[aria-label="Álbumes"]');
  const box = await card.boundingBox(), area = await section.boundingBox(), title = await page.locator('h1').boundingBox();
  expect(Math.abs(box.x - title.x)).toBeLessThan(2);
  expect(box.width).toBeLessThanOrEqual(512);
  expect(box.height).toBeLessThan(240);
  expect(box.y - area.y).toBeGreaterThan(area.height * 0.4);
  expect(await card.evaluate(el => el.scrollHeight <= el.clientHeight + 1)).toBe(true);

  // Todo cristal interactivo es una ficha ahumada o un botón mate; no queda cristal con brillos en un botón.
  for (const path of ['/gallery', '/', '/events', '/celulas']) {
    if (path !== '/gallery') await page.goto(path);
    if (path === '/') await expect(page.locator('footer.s-pie')).toBeVisible();
    else await expect(page.locator('footer a.liquid-glass').first()).toBeVisible();
    expect(await page.locator(':is(a, button).liquid-glass:not(.liquid-glass--photo):not(.liquid-glass--button)').count(), path).toBe(0);
  }
});

test('the contact form shows its options as text, with no system select or disclosure marker', async ({ page }) => {
  let sent;
  await isolate(page, (path, request) => {
    if (path === '/connect-cards' && request.method() === 'POST') { sent = request.postDataJSON(); return { status: 201, body: { id: 7 } }; }
  });
  await page.goto('/conectate');
  const form = page.getByRole('form', { name: 'Formulario de conexión' });
  await expect(form.locator('select')).toHaveCount(0);
  const reason = form.getByRole('group', { name: '¿Qué te trae por aquí? *' });
  await expect(reason.getByRole('radio')).toHaveCount(3);
  // Sin elegir motivo, el formulario lo pide con su propio mensaje.
  await form.getByLabel('Nombre *', { exact: true }).fill('Visitante controlado');
  await form.getByLabel('Teléfono *', { exact: true }).fill('00000000');
  await form.getByRole('button', { name: 'Enviar', exact: true }).click();
  await expect(form.getByRole('alert')).toContainText('elige qué te trae por aquí');
  await reason.getByText('Busco una célula', { exact: true }).click();
  await expect(reason.getByRole('radio', { name: 'Busco una célula', exact: true })).toBeChecked();
  // El desplegable se anuncia con texto, no con el triángulo del navegador.
  const summary = form.locator('summary');
  expect(await summary.evaluate(el => getComputedStyle(el).listStyleType)).toBe('none');
  await expect(summary).toContainText('Mostrar');
  await summary.click();
  await expect(summary).toContainText('Ocultar');
  await form.getByRole('group', { name: '¿Cómo nos conociste?' }).getByText('Redes sociales', { exact: true }).click();
  await form.getByRole('button', { name: 'Enviar', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Ya recibimos tus datos.', exact: true })).toBeVisible();
  expect(sent).toMatchObject({ name: 'Visitante controlado', phone: '00000000', category: 'busco_celula', how_found: 'redes' });
});

test('prayer and receipt forms show their options as text, with no system select', async ({ page }) => {
  let petition;
  await isolate(page, (path, request) => {
    if (path === '/contact/petition' && request.method() === 'POST') { petition = request.postDataJSON(); return { status: 201, body: { id: 9 } }; }
    if (path === '/settings') return { body: { bank_account: 'CONTROLLED-ACCOUNT', bank_name: 'Banco configurado', bank_holder: 'Casa del Rey', bank_account_type: 'Tipo configurado' } };
    if (path.startsWith('/donation-purposes')) return { body: [{ value: 'community', title: 'Comunidad', description: 'Destino administrado' }, { value: 'missions', title: 'Misiones', description: 'Otro destino' }] };
  });
  await page.goto('/prayer');
  const prayer = page.getByRole('form', { name: 'Petición de oración' });
  await expect(prayer.locator('select')).toHaveCount(0);
  const summary = prayer.locator('summary');
  expect(await summary.evaluate(el => getComputedStyle(el).listStyleType)).toBe('none');
  await expect(summary).toContainText('Mostrar');
  await summary.click();
  const category = prayer.getByRole('group', { name: 'Categoría' });
  await expect(category.getByRole('radio', { name: 'Prefiero no indicar', exact: true })).toBeChecked();
  await category.getByText('Familia', { exact: true }).click();
  await expect(category.getByRole('radio', { name: 'Familia', exact: true })).toBeChecked();
  await prayer.getByLabel('Nombre *', { exact: true }).fill('Visitante controlado');
  await prayer.getByLabel('Asunto *', { exact: true }).fill('Una petición');
  await prayer.getByLabel('Petición *', { exact: true }).fill('Una petición privada de prueba.');
  await prayer.getByRole('button', { name: 'Enviar petición', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Petición recibida.');
  expect(petition).toMatchObject({ name: 'Visitante controlado', category: 'familia' });

  // Comprobante de donación: los destinos publicados a la vista; el primero viene elegido.
  await page.goto('/comprobante');
  const destination = page.getByRole('group', { name: 'Destino de la donación *' });
  await expect(destination.getByRole('radio')).toHaveCount(2);
  await expect(page.locator('main select')).toHaveCount(0);
  await expect(destination.getByRole('radio', { name: 'Comunidad', exact: true })).toBeChecked();
  await destination.getByText('Misiones', { exact: true }).click();
  await expect(destination.getByRole('radio', { name: 'Misiones', exact: true })).toBeChecked();
});

// ── Páginas de cuenta: la misma composición que los correos ─────────────────
// Foto a color sin nada encima de las caras y una ficha breve abajo a la
// izquierda, clara por defecto y ahumada cuando el dispositivo está en modo
// oscuro (backend/email/email.templates.go hace lo mismo en los correos).

for (const scheme of ['light', 'dark']) {
  test(`account pages follow the device in ${scheme} mode: one brief card, bottom-left, over the mail photo`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await isolate(page, path => path === '/site-photos' ? { body: { about_comunidad: image } } : undefined);
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto('/login');
    const card = page.locator('main [data-auth-card]');
    await expect(card).toHaveAttribute('data-auth-card', scheme);
    await expect(card).toHaveClass(scheme === 'dark' ? /liquid-glass--photo/ : /glass-light/);

    // La foto es la que llevan los correos, y se carga de verdad.
    const photo = page.locator('main img').first();
    await expect.poll(() => photo.evaluate(el => el.naturalWidth > 0 && el.currentSrc)).toContain('congregacion');
    expect(await photo.evaluate(el => getComputedStyle(el).opacity)).toBe('1');

    // Abajo a la izquierda, bajo la navegación: la mitad derecha de la foto queda libre.
    const box = await card.boundingBox();
    const nav = await page.getByRole('navigation', { name: 'Navegación principal' }).boundingBox();
    expect(box.y).toBeGreaterThan(nav.y + nav.height);
    expect(box.x + box.width).toBeLessThan(1440 / 2);
    expect(900 - (box.y + box.height)).toBeLessThanOrEqual(64);

    // La acción: navy sobre la ficha clara, blanca sobre la ahumada.
    const action = card.getByRole('button', { name: 'Ingresar', exact: true });
    expect(await action.evaluate(el => getComputedStyle(el).backgroundColor)).toBe(scheme === 'dark' ? 'rgb(255, 255, 255)' : 'rgb(10, 21, 38)');
    const title = card.getByRole('heading', { level: 1 });
    expect(await title.evaluate(el => getComputedStyle(el).color)).toBe(scheme === 'dark' ? 'rgb(255, 255, 255)' : 'rgb(10, 21, 38)');

    // Las demás pantallas de cuenta y los avisos de una acción usan la misma ficha.
    for (const path of ['/forgot-password', '/reset-password/controlled', '/verify-email', '/payment-success', '/no-existe']) {
      await page.goto(path);
      await expect(page.locator('main [data-auth-card]'), path).toHaveAttribute('data-auth-card', scheme);
      await expect(page.locator('main h1'), path).toHaveCount(1);
    }
  });
}

test('account pages fit a small phone and never use the black-and-white fallback photo', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await isolate(page);
  await page.goto('/login');
  const card = page.locator('main [data-auth-card]');
  await expect(card).toBeVisible();
  const nav = await page.getByRole('navigation', { name: 'Navegación principal' }).boundingBox();
  expect((await card.boundingBox()).y).toBeGreaterThan(nav.y + nav.height);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const source = readFileSync(fileURLToPath(new URL('../src/components/ui/AuthCard.jsx', import.meta.url)), 'utf8');
  expect(source).not.toContain('comunidad-templo');
});
