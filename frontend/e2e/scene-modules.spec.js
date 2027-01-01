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
  test(`gallery discovers all pages, shows every album in the mosaic and keeps compact photo controls at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const requests = [];
    await isolate(page, (path, req, url) => {
      if (!path.startsWith('/gallery/')) return;
      const next = Number(url.searchParams.get('page')); requests.push(next);
      return { body: { data: next === 1 ? Array.from({ length: 5 }, (_, i) => ({ ID: i + 1, title: `Encuentro nuevo - Foto ${i}`, url: image })) : [{ ID: 20, title: 'Álbum agregado - Foto', url: image }], meta: { pages: 2 } } };
    });
    await page.goto('/gallery');
    const scene = page.getByRole('region', { name: 'Álbumes', exact: true });
    // Los dos álbumes (uno por página de la API) están a la vista a la vez,
    // cada uno con su foto y su nombre sobre el humo: ya no hay carrusel.
    await expect(scene.getByRole('heading', { name: 'Encuentro nuevo' })).toBeVisible();
    await expect(scene.getByRole('heading', { name: 'Álbum agregado' })).toBeVisible();
    expect([...new Set(requests)]).toEqual([1, 2]);
    await expect(scene.getByText('2 álbumes · 6 fotografías', { exact: true })).toBeVisible();
    await expect(scene.getByRole('button')).toHaveCount(2);
    await expect(scene.locator('.liquid-glass, .glass-light')).toHaveCount(0);
    await expect(scene.getByRole('button', { name: /^(Siguiente|Anterior)/ })).toHaveCount(0);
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
  // Células: los tipos son pestañas con foto y sus células van en renglones, en la página.
  await expect(page.getByRole('tablist', { name: 'Tipos de células', exact: true }).getByRole('tab', { name: /^Comunidad nueva/ })).toHaveAttribute('aria-selected', 'true');
  const panel = page.getByRole('tabpanel');
  await expect(panel.getByRole('heading', { name: 'Comunidad nueva', exact: true })).toBeVisible();
  await expect(panel.getByText('Descripción administrada')).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  // El renglón abre la ficha en la ventana, y la solicitud se llena ahí mismo.
  await panel.getByRole('button', { name: 'Ver la célula Célula nueva' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading', { name: 'Célula nueva' })).toBeVisible();
  await expect(dialog.getByText('Líder de prueba', { exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: 'Quiero unirme a Célula nueva' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(1);
  await expect(dialog.getByRole('textbox').first()).toBeVisible();
});
test('blog filters use real categories and an event deep link still opens registration', async ({ page }) => {
  await isolate(page, path => {
    if (path === '/blog/') return { body: [{ ID: 1, title: 'Mensaje nuevo', slug: 'nuevo', category: 'Nueva categoría', cover_image: image }, { ID: 2, title: 'Otro mensaje', slug: 'otro', category: 'Otra categoría', cover_image: image }] };
    if (path === '/events/') return { body: [{ ID: 1, title: 'Evento uno', date: '2099-11-01', is_active: true }, { ID: 2, title: 'Evento elegido', date: '2099-11-02', is_active: true, requires_payment: false }] };
  });
  // Las categorías van a la vista, como cápsulas: ya no hay un <select>.
  await page.goto('/blog');
  const filtro = page.getByRole('group', { name: 'Categoría', exact: true });
  await expect(filtro.getByRole('button')).toHaveText(['Todas', 'Nueva categoría', 'Otra categoría']);
  await filtro.getByRole('button', { name: 'Otra categoría', exact: true }).click();
  await expect(filtro.getByRole('button', { name: 'Otra categoría', exact: true })).toHaveAttribute('aria-pressed', 'true');
  const scene = page.getByRole('region', { name: 'Mensajes', exact: true });
  await expect(scene.getByRole('heading', { name: 'Otro mensaje' })).toBeVisible();
  await expect(scene.getByRole('heading', { name: 'Mensaje nuevo' })).toHaveCount(0);
  await expect(scene.getByRole('link', { name: /Leer mensaje/ })).toHaveAttribute('href', '/blog/otro');
  await page.goto('/events?id=2'); await expect(page.getByRole('heading', { name: 'Evento elegido' })).toBeVisible();
  await page.getByRole('button', { name: 'Confirmar', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByRole('dialog').getByRole('textbox').first()).toBeVisible();
});
test('normal motion keeps the cell reading column still and focus on the chosen type when types share a photo', async ({ page }) => {
  await isolate(page, path => {
    if (path === '/cell-categories') return { body: [{ ID: 1, name: 'Primer grupo', image_url: image, type_key: 'uno' }, { ID: 2, name: 'Segundo grupo', image_url: image, type_key: 'dos' }] };
    if (path === '/cells') return { body: [{ ID: 11, name: 'Célula uno', type: 'uno', zone: 'Zona 1' }, { ID: 12, name: 'Célula dos', type: 'dos', zone: 'Zona 2' }] };
  });
  await page.emulateMedia({ reducedMotion: 'no-preference' }); await page.goto('/celulas');
  // Los tipos son un mosaico de fotos que funciona como pestañas: sin cristal y sin carrusel.
  const types = page.getByRole('tablist', { name: 'Tipos de células', exact: true });
  const first = types.getByRole('tab', { name: /^Primer grupo/ }); const second = types.getByRole('tab', { name: /^Segundo grupo/ });
  await expect(types.getByRole('tab')).toHaveCount(2);
  await expect(first).toHaveAttribute('aria-selected', 'true'); await expect(second).toHaveAttribute('tabindex', '-1');
  await expect(page.locator('main .liquid-glass, main [data-scene-photo]')).toHaveCount(0);
  const panel = page.getByRole('tabpanel');
  await expect(panel.getByRole('button', { name: 'Ver la célula Célula uno' })).toBeVisible();
  // La columna de lectura se mide respecto de la sección: el foco puede mover la página, no la columna.
  const place = () => page.evaluate(() => {
    const column = document.querySelector('[role="tabpanel"]').getBoundingClientRect();
    const section = document.querySelector('section[aria-label="Encuentra tu célula"]').getBoundingClientRect();
    return { x: column.x, width: column.width, top: Math.round(column.y - section.y) };
  });
  await first.focus(); const before = await place();
  // Las flechas pasan al tipo siguiente, lo eligen y dejan ahí el foco.
  await page.keyboard.press('ArrowRight');
  await expect(second).toHaveAttribute('aria-selected', 'true'); await expect(second).toBeFocused();
  await expect(panel.getByRole('heading', { name: 'Segundo grupo', exact: true })).toBeVisible();
  await expect(panel.getByRole('button', { name: 'Ver la célula Célula dos' })).toBeVisible();
  await expect(panel.getByRole('button', { name: 'Ver la célula Célula uno' })).toHaveCount(0);
  expect(await place()).toEqual(before);
  // La foto elegida lleva su aro; ninguna se inclina.
  await expect.poll(() => second.evaluate(el => getComputedStyle(el).boxShadow)).not.toBe('none');
  await expect.poll(() => first.evaluate(el => getComputedStyle(el).boxShadow)).toBe('none');
  expect(await types.locator('*').evaluateAll(nodes => nodes.some(el => getComputedStyle(el).transform.startsWith('matrix3d')))).toBe(false);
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


// ── Fotos: una vez por página, y en un marco de su forma ────────────
const ancha = fileURLToPath(new URL('../public/images/backgrounds/congregacion.webp', import.meta.url));
const alta = fileURLToPath(new URL('../public/images/bg-hero.jpg', import.meta.url));
const foto = name => `/e2e/fotos/${name}.webp`;
// Las fotos de prueba: las que llevan «alta» en el nombre son verticales.
const conFotos = page => page.route('**/e2e/fotos/**', route => route.fulfill(route.request().url().includes('alta')
  ? { path: alta, contentType: 'image/jpeg' }
  : { path: ancha, contentType: 'image/webp' }));
const enDias = dias => new Date(Date.now() + dias * 864e5).toISOString().slice(0, 10);
const sueltas = Object.fromEntries(['hero_blog', 'hero_galeria', 'hero_celulas', 'hero_eventos', 'hero_donar', 'hero_conectate', 'hero_comprobante', 'about_podcast', 'voluntariado_alabanza', 'voluntariado_alabanza_2', 'voluntariado_oracion', 'voluntariado_multimedia', 'voluntariado_protocolo', 'donar_seccion']
  .map(key => [key, foto(`suelta-${key}`)]));

test('una foto sale una sola vez por página aunque el panel la tenga en varios espacios', async ({ page }) => {
  test.setTimeout(90000);
  // Como en el panel real: la misma foto puesta en tres espacios, un
  // espacio vacío cuyo respaldo ya salió, y álbumes de una sola foto que
  // además es la portada de un mensaje, de un evento o de un tipo de célula.
  const areas = ['servidores', 'logistica', 'danza', 'pancartas', 'alabanza'];
  const respuestas = {
    '/settings': { about_intro: 'Una familia.', about_vision: 'Una visión.', about_mission: 'Una misión.', about_address: 'Calle 1', about_podcast_schedule: 'Viernes', about_pastors_names: 'Pastores', about_pastors_description: 'Sirven juntos.', social_instagram_url: 'https://instagram.com/casadelrey' },
    '/site-photos': {
      ...sueltas,
      hero_nosotros: foto('nosotros'), about_pastores: foto('pastores'), hero_oracion: foto('vision'),
      about_servidores: foto('mision'), about_comunidad: foto('comunidad'),
      about_visitanos: foto('casa'), home_ubicacion: foto('casa'), voluntariado_logistica: foto('casa'), voluntariado_logistica_2: foto('logistica-2'),
      hero_voluntariado: foto('servir'), voluntariado_seccion: foto('servir'), voluntariado_servidores: foto('servir'), voluntariado_servidores_2: foto('servidores-2'),
      voluntariado_danza: foto('danza'), voluntariado_pancartas: foto('pancartas'), voluntariado_pancartas_2: foto('danza'),
    },
    '/volunteer-areas': areas.map((value, index) => ({ ID: index + 1, value, title: `Departamento ${value}`, description: 'Sirve.', why: 'Porque sí.', interests: [], visibility: [], sort_order: index, is_active: true })),
    '/cell-categories': [1, 2, 3].map(id => ({ ID: id, name: `Tipo ${id}`, age_group: 'Todas las edades', image_url: foto(`galeria-${id}`), type_key: `tipo_${id}`, is_active: true })),
    '/events/': [{ ID: 1, title: 'Encuentro', date: enDias(9), cover_image: foto('galeria-4'), is_active: true }],
    '/blog/': [{ ID: 1, title: 'Un mensaje', slug: 'un-mensaje', excerpt: 'Resumen.', content: '<p>Texto.</p>', cover_image: foto('galeria-5'), CreatedAt: '2026-11-03T12:00:00Z' }],
    '/blog/un-mensaje': { ID: 1, title: 'Un mensaje', slug: 'un-mensaje', excerpt: 'Resumen.', content: '<p>Texto.</p>', cover_image: foto('galeria-5'), CreatedAt: '2026-11-03T12:00:00Z' },
    '/gallery/': { data: [1, 2, 3, 4, 5, 6, 7, 8, 9].map(id => ({ ID: id, album: `Álbum ${id}`, title: `Foto ${id}`, url: foto(`galeria-${id}`), thumbnail_url: foto(`galeria-${id}`), is_active: true })), meta: { pages: 1 } },
  };
  await isolate(page, path => (path in respuestas ? { body: respuestas[path] } : undefined));
  await conFotos(page);
  for (const ruta of ['/', '/about', '/volunteering', '/blog/un-mensaje']) {
    await page.goto(ruta);
    await expect(page.locator('h1')).toHaveCount(1);
    await page.waitForLoadState('networkidle');
    // Lo que se ve de cada foto: sin el eco desenfocado que hace de humo, y
    // sin la portada del Inicio, que anuncia el próximo evento con su misma
    // portada a propósito.
    const pintadas = await page.locator('main img:not(.s-humo__eco)').evaluateAll(imgs => imgs.filter(img => !img.closest('.s-portada, .s-apertura__eco')).map(img => img.getAttribute('src')));
    expect(pintadas.length, ruta).toBeGreaterThanOrEqual(3);
    const repetidas = pintadas.filter((src, index) => pintadas.indexOf(src) !== index);
    expect(repetidas, `fotos repetidas en ${ruta}`).toEqual([]);
  }
  // El Inicio no deja fuera la galería por eso: muestra los álbumes que
  // traen una foto que todavía no salió.
  await page.goto('/');
  const albumes = page.getByRole('region', { name: 'Álbumes de la comunidad' });
  await expect(albumes.getByRole('heading', { level: 3 })).toHaveText(['Álbum 6', 'Álbum 7', 'Álbum 8', 'Álbum 9']);
});

test('el marco sigue a la foto: ancho para una horizontal, alto para una vertical', async ({ page }) => {
  const forma = marco => marco.evaluate(node => { const caja = node.getBoundingClientRect(); return caja.width / caja.height; });
  for (const tipo of ['ancha', 'alta']) {
    const fotos = Object.fromEntries(Object.keys(sueltas).map(key => [key, foto(`${tipo}-${key}`)]));
    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await isolate(page, path => path === '/site-photos' ? { body: fotos }
      : path === '/cell-categories' ? { body: [1, 2, 3].map(id => ({ ID: id, name: `Tipo ${id}`, image_url: foto(`${tipo}-tipo-${id}`), is_active: true })) }
        : undefined);
    await conFotos(page);
    // Junto a un formulario: el marco grande se acuesta o se para con su foto.
    await page.goto('/conectate');
    const grande = page.locator('.s-junto__fotos .s-foto').first();
    await expect(grande).toHaveAttribute('data-forma', tipo);
    await expect.poll(() => forma(grande)).toBeCloseTo(tipo === 'ancha' ? 5 / 4 : 4 / 5, 1);
    // En el mosaico del Inicio, ningún marco queda del lado contrario.
    await page.goto('/');
    const marcos = page.getByRole('region', { name: 'Células de la comunidad' }).locator('.s-foto');
    await expect(marcos).toHaveCount(3);
    for (const marco of await marcos.all()) {
      await marco.scrollIntoViewIfNeeded();
      await expect(marco).toHaveAttribute('data-forma', tipo);
      if (tipo === 'ancha') await expect.poll(() => forma(marco)).toBeGreaterThanOrEqual(0.94);
      else await expect.poll(() => forma(marco)).toBeLessThanOrEqual(1.06);
    }
  }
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
    // La foto del apartado abre la página y la petición va en la página, sin tarjeta.
    await expect(page.locator('main .glass-light, main .liquid-glass')).toHaveCount(0);
    await expect(page.getByRole('form', { name: 'Petición de oración', exact: true })).toHaveCount(1);
    await expect(page.locator('.s-apertura__foto > div > img')).toHaveAttribute('src', photo);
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
    // La foto del apartado abre la página; el mensaje más reciente va en la
    // foto grande y el otro a la vista, sin carrusel ni «siguiente».
    await expect(page.locator('.s-apertura__foto > div > img')).toHaveAttribute('src', photo);
    await expect(scene.locator('.liquid-glass, .glass-light')).toHaveCount(0);
    await expect(scene.locator('.s-blog__destacado img.s-foto__img')).toHaveAttribute('src', posts[0].cover_image);
    await expect(scene.getByRole('heading', { name: posts[1].title })).toBeVisible();
    await expect(scene.getByRole('button', { name: /^Siguiente/ })).toHaveCount(0);
    await expect(scene.getByRole('link', { name: `Leer mensaje: ${posts[1].title}`, exact: true })).toHaveAttribute('href', `/blog/${posts[1].slug}`);
    const filtro = page.getByRole('group', { name: 'Categoría', exact: true });
    await filtro.getByRole('button', { name: 'Comunidad', exact: true }).click();
    await expect(scene.getByRole('heading', { name: posts[0].title })).toBeVisible();
    await expect(scene.getByRole('heading', { name: posts[1].title })).toHaveCount(0);
    await expect(scene.getByRole('link', { name: /Leer mensaje/ })).toHaveAttribute('href', `/blog/${posts[0].slug}`);
    await filtro.getByRole('button', { name: 'Todas', exact: true }).click();
    await expect(scene.getByRole('heading', { name: posts[1].title })).toBeVisible();
    await expect(scene.locator('.collection-navigation')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });

  test(`article shows its complete photograph once, inside the reader, and opens with the blog photo at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await isolate(page, path => path === '/site-photos' ? { body: { hero_blog: nextPhoto } } : undefined);
    await page.goto(`/blog/${posts[0].slug}`);
    const article = page.getByRole('article');
    await expect(article.getByRole('heading', { level: 1, name: posts[0].title })).toBeVisible();
    await expect(article).toContainText('Contenido administrado');
    const cover = page.getByRole('figure', { name: 'Portada del mensaje' }).getByRole('img');
    await expect(cover).toHaveAttribute('src', photo);
    expect(await cover.evaluate(el => getComputedStyle(el).objectFit)).toBe('contain');
    // La portada va una sola vez, entera dentro del texto; la página la abre
    // la foto del blog, no la misma portada recortada.
    await expect(page.locator('.s-apertura__foto > div > img')).toHaveAttribute('src', nextPhoto);
    await expect(page.locator(`main img[src="${photo}"]`)).toHaveCount(1);
    await expect(article.locator('.liquid-glass, .glass-light')).toHaveCount(0);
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
  // Sin portada propia, abre la página la foto del apartado (hero_blog).
  await expect(page.locator('.s-apertura__foto > div > img')).toHaveAttribute('src', photo);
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
  // Voluntariado: el cristal va solo sobre foto. La cápsula de la apertura
  // es el único cristal de la página; fuera de una foto no hay desenfoque
  // de fondo ni quedan superficies del sistema anterior.
  await page.goto('/volunteering');
  const capsule = page.locator('.s-apertura .s-cap--vidrio');
  await expect(capsule).toBeVisible();
  const look = await material(capsule);
  expect(look.blur).toBe('blur(20px) saturate(1.7)');
  expect(look.inline).not.toContain('--glass');
  await expect(page.getByRole('heading', { name: 'Alabanza', exact: true })).toBeVisible();
  const loose = await page.locator('main *').evaluateAll(nodes => nodes.filter(el => {
    const blur = getComputedStyle(el).backdropFilter;
    return blur && blur !== 'none' && !el.closest('.s-apertura, .s-foto');
  }).length);
  expect(loose).toBe(0);
  await expect(page.locator('main :is(.liquid-glass, .glass-light, .glass-light-nested)')).toHaveCount(0);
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
test('las cápsulas sobre la foto son blancas o de cristal ahumado, sin brillos, y el pie no lleva cristal', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await isolate(page, path => {
    if (path === '/settings') return { body: { contact_whatsapp: '50200000000', social_instagram_url: 'https://instagram.com/ig.casadelrey/' } };
    if (path.startsWith('/gallery/')) return { body: { data: [1, 2, 3].map(n => ({ ID: n, title: `Álbum ${n} - Foto`, url: image })), meta: { pages: 1 } } };
  });
  const finish = el => {
    const style = getComputedStyle(el);
    return { shadow: style.boxShadow, fill: style.backgroundImage, color: style.backgroundColor, edge: getComputedStyle(el, '::before').content, shine: getComputedStyle(el, '::after').content, blur: style.backdropFilter, border: style.borderTopWidth };
  };
  // Sobre la foto: la acción principal es blanca y la segunda es de cristal
  // ahumado. Ninguna lleva filo brillante, reflejo, degradado ni sombra.
  await page.goto('/payment-success');
  const primary = page.locator('.s-apertura .s-cap--blanca');
  const glass = page.locator('.s-apertura .s-cap--vidrio');
  await expect(primary).toHaveText('Volver al inicio');
  await expect(glass).toHaveText('Donar de nuevo');
  expect(await primary.evaluate(finish)).toMatchObject({ shadow: 'none', fill: 'none', color: 'rgb(255, 255, 255)', edge: 'none', shine: 'none', blur: 'none' });
  expect(await glass.evaluate(finish)).toMatchObject({ shadow: 'none', fill: 'none', edge: 'none', shine: 'none', blur: 'blur(20px) saturate(1.7)' });

  // Pie: enlaces de texto sobre la página. Sin cristal, relleno, borde ni sombra.
  await page.goto('/gallery');
  const channel = page.locator('footer.s-pie').getByRole('link', { name: 'Instagram', exact: true });
  await expect(channel).toHaveAttribute('href', 'https://instagram.com/ig.casadelrey/');
  expect(await channel.evaluate(finish)).toMatchObject({ shadow: 'none', fill: 'none', color: 'rgba(0, 0, 0, 0)', edge: 'none', blur: 'none', border: '0px' });

  // Los álbumes son fotos con su nombre sobre el humo: ni ficha de cristal ni controles de carrusel.
  const scene = page.getByRole('region', { name: 'Álbumes', exact: true });
  await expect(scene.getByRole('button')).toHaveCount(3);
  await expect(scene.locator('.collection-navigation, .liquid-glass--photo')).toHaveCount(0);
  const album = scene.getByRole('button').first();
  await expect(album.locator('.s-humo')).toBeVisible();
  expect(await album.evaluate(el => getComputedStyle(el).backdropFilter)).toBe('none');

  // En ninguna página pública queda un botón o enlace del cristal anterior,
  // ni desenfoque de fondo fuera de una foto o de la barra.
  for (const path of ['/gallery', '/', '/events', '/celulas', '/about', '/blog', '/donate', '/login']) {
    if (path !== '/gallery') await page.goto(path);
    await expect(page.locator('footer.s-pie'), path).toBeVisible();
    expect(await page.locator(':is(a, button):is(.liquid-glass, .glass-light)').count(), path).toBe(0);
    const loose = await page.locator('main *, footer *').evaluateAll(nodes => nodes.filter(el => {
      const blur = getComputedStyle(el).backdropFilter;
      return blur && blur !== 'none' && !el.closest('.s-apertura, .s-foto, .s-escena, figure');
    }).map(el => el.className));
    expect(loose, path).toEqual([]);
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
  test(`las pantallas de cuenta siguen al dispositivo en modo ${scheme}: la foto de los correos abre la página y el formulario va sin tarjeta`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await isolate(page, path => path === '/site-photos' ? { body: { about_comunidad: image } } : undefined);
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto('/login');
    await expect(page.locator('main[data-cuenta="formulario"]')).toBeVisible();
    // Ya no hay ficha: ni de cristal ni clara.
    await expect(page.locator('main [data-auth-card], main .liquid-glass, main .glass-light')).toHaveCount(0);

    // La foto es la que llevan los correos, y se carga de verdad.
    const photo = page.locator('.s-apertura__foto > div > img');
    await expect.poll(() => photo.evaluate(el => el.naturalWidth > 0 && el.currentSrc)).toContain('congregacion');
    expect(await photo.evaluate(el => getComputedStyle(el).opacity)).toBe('1');

    // El título va sobre la foto, en blanco; el formulario va debajo, en la
    // página, a la izquierda: la mitad derecha es de las fotos.
    const title = page.locator('main h1');
    await expect(title).toHaveCount(1);
    expect(await title.evaluate(el => getComputedStyle(el).color)).toBe('rgb(255, 255, 255)');
    const opening = await page.locator('.s-apertura').boundingBox();
    const form = page.locator('main form');
    const box = await form.boundingBox();
    expect(opening.height).toBeLessThan(900 / 2);
    expect(box.y).toBeGreaterThanOrEqual(opening.y + opening.height);
    expect(box.x + box.width).toBeLessThan(1440 / 2);
    await expect(page.locator('.s-junto__fotos img.s-foto__img')).toHaveCount(2);

    // La página y la acción siguen al dispositivo: tinta sobre blanco, clara sobre casi negro. Nunca azul.
    expect(await page.locator('.sitio').evaluate(el => getComputedStyle(el).backgroundColor)).toBe(scheme === 'dark' ? 'rgb(13, 15, 20)' : 'rgb(255, 255, 255)');
    const action = form.getByRole('button', { name: 'Ingresar', exact: true });
    expect(await action.evaluate(el => getComputedStyle(el).backgroundColor)).toBe(scheme === 'dark' ? 'rgb(236, 238, 242)' : 'rgb(23, 26, 34)');

    // Las otras pantallas con formulario usan la misma composición; los
    // avisos de una sola acción van enteros sobre la foto, con la acción en blanco.
    for (const [path, kind] of [['/forgot-password', 'formulario'], ['/reset-password/controlled', 'formulario'], ['/verify-email', 'aviso'], ['/payment-success', 'aviso'], ['/no-existe', 'aviso']]) {
      await page.goto(path);
      await expect(page.locator('main'), path).toHaveAttribute('data-cuenta', kind);
      await expect(page.locator('main h1'), path).toHaveCount(1);
      await expect(page.locator('main [data-auth-card], main .liquid-glass, main .glass-light'), path).toHaveCount(0);
      if (kind === 'aviso') {
        expect((await page.locator('.s-apertura').boundingBox()).height, path).toBeGreaterThanOrEqual(900);
        expect(await page.locator('.s-apertura .s-cap').first().evaluate(el => getComputedStyle(el).backgroundColor), path).toBe('rgb(255, 255, 255)');
      } else await expect(page.locator('main form'), path).toBeVisible();
    }
  });
}

test('las pantallas de cuenta caben en un teléfono chico y nunca usan la foto de respaldo en blanco y negro', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await isolate(page);
  for (const path of ['/login', '/forgot-password', '/reset-password/controlled']) {
    await page.goto(path);
    const form = page.locator('main form');
    await expect(form, path).toBeVisible();
    // Bajo la barra, con margen a los dos lados: el formulario no toca el borde.
    const nav = await page.getByRole('navigation', { name: 'Navegación principal' }).boundingBox();
    const box = await form.boundingBox();
    expect(box.y, path).toBeGreaterThan(nav.y + nav.height);
    expect(box.x, path).toBeGreaterThanOrEqual(16);
    expect(box.x + box.width, path).toBeLessThanOrEqual(320 - 16);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path).toBe(true);
  }
  for (const path of ['/verify-email', '/payment-success', '/no-existe']) {
    await page.goto(path);
    await expect(page.locator('main[data-cuenta="aviso"] h1'), path).toBeVisible();
    await expect(page.locator('.s-apertura .s-cap').first(), path).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path).toBe(true);
  }
  const source = readFileSync(fileURLToPath(new URL('../src/components/ui/AuthCard.jsx', import.meta.url)), 'utf8');
  expect(source).not.toContain('comunidad-templo');
});
