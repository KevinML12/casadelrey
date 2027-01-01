// ¿Toda foto del sitio se puede cambiar desde el panel?
//
// El panel «Fotos del sitio» pinta lo que el backend declara en knownSlots
// más las categorías de células. Esta prueba lee esa lista del código del
// backend (no una copia) y comprueba que cada renglón tiene su «Cambiar
// foto» y que guarda en el espacio que dice: sube el archivo y escribe la
// dirección devuelta en ese espacio y en ningún otro.
import { test, expect } from '@playwright/test';
import fs from 'fs';

const go = fs.readFileSync(new URL('../../backend/handlers/site_photo.handler.go', import.meta.url), 'utf8');
const ESPACIOS = [...go.matchAll(/\{"([a-z_0-9]+)", "((?:[^"\\]|\\.)*)"\}/g)].map(([, key, label]) => ({ key, label: label.replace(/\\"/g, '"') }));
const CATEGORIAS = [{ ID: 10, name: 'Varones', age_group: 'Adultos', image_url: '' }, { ID: 11, name: 'Jóvenes', age_group: '18 a 30', image_url: '/images/backgrounds/congregacion.webp' }];
const token = ['eyJhbGciOiJIUzI1NiJ9', Buffer.from(JSON.stringify({ user_id: 99, name: 'Administrador', role: 'admin', exp: 2000000000 })).toString('base64url'), 'fixture'].join('.');

test('el backend declara los espacios de foto que el panel ofrece', () => {
  expect(ESPACIOS.length).toBeGreaterThanOrEqual(47);
  expect(new Set(ESPACIOS.map(item => item.key)).size).toBe(ESPACIOS.length);
  // Toda etiqueta es «Página — Foto»: con eso el panel agrupa por página.
  for (const item of ESPACIOS) expect(item.label, item.key).toContain(' — ');
});

test('cada foto del panel tiene su «Cambiar foto» y guarda en su propio espacio', async ({ page }) => {
  test.setTimeout(120000);
  const escritos = []; let subidas = 0;
  await page.addInitScript(value => localStorage.setItem('token', value), token);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (!url.pathname.includes('/api/v1')) return ['localhost', '127.0.0.1'].includes(url.hostname) ? route.continue() : route.abort();
    const path = url.pathname.split('/api/v1')[1]; const method = route.request().method();
    const responder = body => route.fulfill({ contentType: 'application/json', body: JSON.stringify(body) });
    if (path === '/admin/site-photos') return responder(ESPACIOS.map(item => ({ ...item, image_url: '' })));
    if (path === '/admin/cell-categories') return responder(CATEGORIAS);
    if (path === '/upload') { subidas += 1; return responder({ url: `https://media.example.org/${url.searchParams.get('folder')}/foto-${subidas}.jpg` }); }
    if (method === 'PUT') { escritos.push({ path, ...route.request().postDataJSON() }); return responder({}); }
    return responder(path === '/settings' || path === '/site-photos' || path === '/admin/notifications/counts' ? {} : []);
  });
  await page.goto('/admin/site-photos');
  await expect(page.getByRole('heading', { name: 'Fotos del sitio' })).toBeVisible();
  // Los grupos vienen plegados por página; se abren todos.
  await page.locator('details').evaluateAll(grupos => grupos.forEach(grupo => { grupo.open = true; }));
  const archivos = page.locator('input[type="file"]');
  await expect(archivos).toHaveCount(ESPACIOS.length + CATEGORIAS.length);
  await expect(page.getByText('Cambiar foto')).toHaveCount(ESPACIOS.length + CATEGORIAS.length);
  for (let i = 0; i < ESPACIOS.length + CATEGORIAS.length; i++) {
    await archivos.nth(i).setInputFiles({ name: `foto-${i}.jpg`, mimeType: 'image/jpeg', buffer: Buffer.from('fixture-image') });
    await expect.poll(() => escritos.length, { message: `renglón ${i}` }).toBe(i + 1);
  }
  // Cada espacio conocido recibió exactamente una escritura, con la
  // dirección que devolvió la subida a su carpeta.
  const deEspacios = escritos.filter(item => item.path.startsWith('/admin/site-photos/'));
  expect(deEspacios.map(item => item.path.split('/').at(-1)).sort()).toEqual(ESPACIOS.map(item => item.key).sort());
  for (const item of deEspacios) expect(item.image_url, item.path).toMatch(/^https:\/\/media\.example\.org\/site-photos\/foto-\d+\.jpg$/);
  const deCategorias = escritos.filter(item => item.path.startsWith('/admin/cell-categories/'));
  expect(deCategorias.map(item => item.path.split('/').at(-1)).sort()).toEqual(CATEGORIAS.map(item => String(item.ID)).sort());
  for (const item of deCategorias) expect(item.image_url, item.path).toMatch(/^https:\/\/media\.example\.org\/celulas\/foto-\d+\.jpg$/);
  expect(new Set(escritos.map(item => item.image_url)).size).toBe(escritos.length);
  // Y el panel lo refleja: ya ninguna queda como «Foto de respaldo».
  await expect(page.getByText('Foto de respaldo')).toHaveCount(0);
});

// ── El otro lado: lo que el sitio público pinta ─────────────────────
// Se responde la API con contenido de prueba en el que cada imagen
// administrable lleva una marca propia (de dónde sale). Se recorren todas
// las páginas públicas y se comprueba que:
//   · nada de lo que se pinta es un archivo fijo del proyecto (salvo el
//     logo): si todo tiene foto en el panel, todo lo que se ve sale de él;
//   · cada espacio de «Fotos del sitio» se ve en alguna página, sin abrir
//     ventanas, salvo los que no son del sitio (ver SIN_LUGAR).
const MARCA = 'https://fotos.marca.test/';
const marca = origen => `${MARCA}${origen}.webp`;
const AREAS = ESPACIOS.map(item => item.key).filter(key => key.startsWith('voluntariado_') && key !== 'voluntariado_seccion' && !key.endsWith('_2')).map(key => key.replace('voluntariado_', ''));
// El fondo de los correos no se pinta en el sitio mientras «Ingreso» tenga
// la suya; home_celulas solo respalda a la categoría sin foto (se prueba
// aparte, abajo).
const SIN_LUGAR = new Set(['email_fondo', 'home_celulas']);
const enDias = dias => new Date(Date.now() + dias * 864e5).toISOString().slice(0, 10);
const TEXTO = 'Texto de prueba para comprobar de dónde sale cada fotografía del sitio.';
const PUBLICO = {
  '/settings': { about_title: 'Somos una iglesia', about_intro: TEXTO, about_founders_names: 'Fundadores de prueba', about_founders_description: TEXTO, about_pastors_names: 'Pastores de prueba', about_pastors_description: TEXTO, about_mission: TEXTO, about_vision: TEXTO, about_address: 'Dirección de prueba', about_map_url: 'https://maps.example.org/casa', about_podcast_title: 'Podcast de prueba', about_podcast_schedule: 'Viernes', about_podcast_url: 'https://podcast.example.org/escuchar' },
  '/site-photos': Object.fromEntries(ESPACIOS.map(item => [item.key, marca(`espacio.${item.key}`)])),
  '/hero/active': [{ ID: 1, title_line_1: 'Somos', title_line_2: 'una iglesia', subtitle: TEXTO, background_image_url: marca('portada.1'), is_active: true }],
  '/cell-categories': [1, 2, 3].map(id => ({ ID: id, name: `Categoría ${id}`, age_group: 'Todas las edades', description: TEXTO, image_url: marca(`categoria.${id}`), type_key: `tipo_${id}`, sort_order: id, is_active: true })),
  '/cells': [1, 2, 3].map(id => ({ id, code: `C${id}`, name: `Célula ${id}`, type: `tipo_${id}`, description: TEXTO, leader: 'Líder de prueba', leader_photo: marca(`celula.${id}`), zone: 'Zona 1', address: 'Dirección', map_url: '', day: 'Miércoles', time: '7 PM', what_to_expect: TEXTO })),
  '/events': [1, 2, 3].map(id => ({ ID: id, title: `Evento ${id}`, date: enDias(10 * id), time: '19:00', location: 'Templo', description: TEXTO, cover_image: marca(`evento.${id}`), is_active: true, requires_payment: false, price_gtq: 0, payment_deadline: '', capacity: 0, reservation_hours: 24, attendee_count: 0, spots_remaining: null, is_full: false })),
  '/blog': [1, 2, 3, 4].map(id => ({ ID: id, title: `Mensaje ${id}`, slug: `mensaje-${id}`, content: `<p>${TEXTO}</p>`, excerpt: TEXTO, cover_image: marca(`blog.${id}`), redirect_url: '', status: 'published', CreatedAt: '2026-11-03T10:00:00Z' })),
  '/gallery': { data: [1, 2, 3, 4, 5, 6].map(id => ({ ID: id, album: id % 2 ? 'Álbum uno' : 'Álbum dos', title: `Foto ${id}`, description: '', url: marca(`galeria.${id}`), thumbnail_url: marca(`galeria.${id}`), is_active: true, sort_order: id })), meta: { total: 6, page: 1, limit: 200, pages: 1 } },
  '/volunteer-areas': AREAS.map((value, index) => ({ ID: index + 1, value, title: `Departamento ${value}`, description: TEXTO, why: TEXTO, testimonial: '', testimonial_author: '', interests: [], visibility: [], sort_order: index, is_active: true })),
  '/donation-purposes': [{ ID: 1, value: 'general', title: 'Fondo General', description: TEXTO, sort_order: 1, is_active: true }],
};
const RUTAS = ['/', '/about', '/celulas', '/volunteering', '/events', '/blog', '/blog/mensaje-1', '/gallery', '/donate', '/comprobante', '/conectate', '/prayer', '/login', '/register', '/forgot-password', '/reset-password/x', '/verify-email?token=x', '/payment-success', '/no-existe', '/profile'];
const miembro = ['eyJhbGciOiJIUzI1NiJ9', Buffer.from(JSON.stringify({ user_id: 7, name: 'Prueba', email: 'prueba@example.org', role: 'member', exp: 2000000000 })).toString('base64url'), 'fixture'].join('.');
const piedra = fs.readFileSync(new URL('../public/images/backgrounds/congregacion.webp', import.meta.url));

async function pintadas(page, ruta, respuestas = PUBLICO) {
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.href.startsWith(MARCA)) return route.fulfill({ contentType: 'image/webp', body: piedra });
    if (url.pathname.includes('/api/v1')) {
      const path = url.pathname.split('/api/v1')[1].replace(/\/$/, '') || '/';
      if (/^\/blog\/[^/]+$/.test(path)) return route.fulfill({ contentType: 'application/json', body: JSON.stringify(PUBLICO['/blog'][0]) });
      if (path === '/auth/verify-email') return route.fulfill({ status: 400, contentType: 'application/json', body: '{"error":"El enlace ya no es válido."}' });
      return route.fulfill({ contentType: 'application/json', body: JSON.stringify(respuestas[path] ?? []) });
    }
    return ['localhost', '127.0.0.1'].includes(url.hostname) ? route.continue() : route.abort();
  });
  await page.goto(ruta);
  await expect(page.locator('h1')).toHaveCount(1);
  const alto = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < alto; y += 600) { await page.evaluate(value => window.scrollTo(0, value), y); await page.waitForTimeout(60); }
  await page.waitForTimeout(250);
  return page.evaluate(() => {
    const todas = new Set();
    for (const img of document.images) todas.add(img.currentSrc || img.src);
    for (const nodo of document.querySelectorAll('*')) {
      const fondo = getComputedStyle(nodo).backgroundImage;
      if (fondo && fondo.includes('url(')) for (const hit of fondo.matchAll(/url\(["']?([^"')]+)/g)) todas.add(hit[1]);
    }
    return [...todas].filter(url => url && !url.startsWith('data:'));
  });
}

test('toda foto que pinta el sitio público sale del panel, y cada espacio del panel tiene dónde verse', async ({ browser }) => {
  test.setTimeout(300000);
  const vistos = new Set(); const fijas = [];
  for (const ruta of RUTAS) {
    const contexto = await browser.newContext({ viewport: { width: 1296, height: 800 }, reducedMotion: 'reduce' });
    if (ruta === '/profile') await contexto.addInitScript(value => localStorage.setItem('token', value), miembro);
    const page = await contexto.newPage();
    for (const url of await pintadas(page, ruta)) {
      if (url.startsWith(MARCA)) vistos.add(url.slice(MARCA.length).replace(/\.webp$/, ''));
      else if (!new URL(url).pathname.startsWith('/logo')) fijas.push(`${ruta} → ${new URL(url).pathname}`);
    }
    await contexto.close();
  }
  // Con todo lleno en el panel, ningún archivo fijo del proyecto se pinta.
  expect(fijas, 'archivos fijos que el panel no puede cambiar').toEqual([]);
  const sinVerse = ESPACIOS.map(item => item.key).filter(key => !SIN_LUGAR.has(key) && !vistos.has(`espacio.${key}`));
  expect(sinVerse, 'espacios de «Fotos del sitio» que no se ven en ninguna página').toEqual([]);
  // Y los otros orígenes administrables también llegan a la página.
  for (const origen of ['portada.1', 'categoria.1', 'evento.1', 'blog.1', 'galeria.1']) expect([...vistos], origen).toContain(origen);
});

test('la categoría sin foto toma la de respaldo del panel (home_celulas)', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const sinFoto = { ...PUBLICO, '/cell-categories': PUBLICO['/cell-categories'].map((item, index) => (index === 0 ? { ...item, image_url: '' } : item)) };
  const urls = await pintadas(page, '/', sinFoto);
  expect(urls).toContain(marca('espacio.home_celulas'));
});
