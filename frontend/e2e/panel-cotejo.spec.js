// ============================================================
//  E2E — defectos del panel que salieron al cotejar el manual de
//  usuario con el código (diciembre de 2026). Cada prueba reproduce
//  uno desde la pantalla, con la API simulada: no toca ningún servidor.
//  La mitad de servidor de estos mismos defectos está en
//  backend/handlers/panel_cotejo_test.go.
// ============================================================
import { test, expect } from '@playwright/test';

const photo = '/images/backgrounds/congregacion.webp';
const tokenFor = claims => ['eyJhbGciOiJIUzI1NiJ9', Buffer.from(JSON.stringify({ exp: 2000000000, ...claims })).toString('base64url'), 'fixture'].join('.');
const ADMIN = tokenFor({ user_id: 99, name: 'Administrador', role: 'admin' });
const LEADER = tokenFor({ user_id: 7, name: 'Lidia Líder', role: 'leader' });
const VOLUNTEER = tokenFor({ user_id: 31, name: 'Vera Voluntaria', role: 'volunteer' });

async function isolate(page, token, handler = () => undefined) {
  if (token) await page.addInitScript(value => localStorage.setItem('token', value), token);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route('**/*', async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.pathname.includes('/api/v1')) {
      const path = url.pathname.split('/api/v1')[1].replace(/\/$/, '');
      const result = await handler(path, request, url) || {};
      const fallback = ['/settings', '/site-photos', '/admin/notifications/counts', '/leader/notifications/counts'].includes(path) ? {} : path === '/hero/active' ? null : [];
      return route.fulfill({ status: result.status || 200, contentType: 'application/json', body: JSON.stringify(result.body ?? fallback) });
    }
    if (!['localhost', '127.0.0.1'].includes(url.hostname)) return route.abort();
    return route.continue();
  });
}

// Igual que el servidor (backend/handlers/pagination.go): 20 por página.
function paged(rows, url, fallbackLimit = 20) {
  const page = Number(url.searchParams.get('page')) || 1;
  const limit = Number(url.searchParams.get('limit')) || fallbackLimit;
  return { data: rows.slice((page - 1) * limit, page * limit), meta: { total: rows.length, page, limit, pages: Math.max(1, Math.ceil(rows.length / limit)) } };
}
// 45 registros, el más reciente primero (ID 45 … 1), como los ordena el servidor.
const newestFirst = make => Array.from({ length: 45 }, (_, index) => make(45 - index));
const pager = page => page.getByRole('navigation', { name: 'Paginación' });

// ── 1. Listas que solo mostraban los 20 registros más recientes ──────────────

test('peticiones: una antigua sin responder se alcanza con el paginador, el filtro y la búsqueda', async ({ page }) => {
  const petitions = newestFirst(n => ({ ID: n, name: n === 1 ? 'Marta Antigua' : `Persona ${n}`, subject: 'Salud', message: `Mensaje ${n}`, is_answered: n !== 1, CreatedAt: '2026-11-01T12:00:00Z' }));
  const seen = [];
  await isolate(page, ADMIN, (path, request, url) => {
    if (path === '/admin/petitions' && request.method() === 'GET') {
      seen.push(url.searchParams);
      let rows = petitions;
      const answered = url.searchParams.get('answered');
      if (answered) rows = rows.filter(item => String(item.is_answered) === answered);
      const q = (url.searchParams.get('q') || '').toLowerCase();
      if (q) rows = rows.filter(item => `${item.name} ${item.subject} ${item.message}`.toLowerCase().includes(q));
      return { body: paged(rows, url) };
    }
    const mark = path.match(/^\/admin\/petitions\/(\d+)\/read$/);
    if (mark && request.method() === 'PUT') { petitions.find(item => item.ID === Number(mark[1])).is_answered = true; return { body: {} }; }
  });
  await page.goto('/admin/petitions');
  await expect(page.getByText('Persona 45', { exact: true })).toBeVisible();
  await expect(page.getByText('Marta Antigua')).toHaveCount(0);

  // Paginador: la petición más antigua está en la última página.
  await expect(pager(page)).toContainText('45 registros');
  await pager(page).getByRole('button', { name: 'Página 3' }).click();
  await expect(page.getByText('Marta Antigua')).toBeVisible();

  // Filtro: deja solo lo que falta por responder y vuelve a la página 1.
  await page.getByRole('button', { name: 'Sin responder', exact: true }).click();
  await expect(page.getByText('Marta Antigua')).toBeVisible();
  await expect(page.getByText('Persona 45', { exact: true })).toHaveCount(0);
  expect(seen.at(-1).get('answered')).toBe('false');
  expect(seen.at(-1).get('page')).toBe('1');

  // Búsqueda por nombre, asunto o mensaje.
  await page.getByRole('button', { name: 'Todas', exact: true }).click();
  await expect(page.getByText('Persona 45', { exact: true })).toBeVisible();
  await page.getByLabel('Buscar peticiones').fill('antigua');
  await expect(page.getByText('Marta Antigua')).toBeVisible();
  await expect(page.getByText('Persona 45', { exact: true })).toHaveCount(0);
  expect(seen.at(-1).get('q')).toBe('antigua');

  await page.getByRole('button', { name: 'Marcar como respondida' }).click();
  await expect(page.getByRole('button', { name: 'Marcar como respondida' })).toHaveCount(0);
});

for (const sample of [
  { name: 'reportes de célula', route: '/admin/cell-reports', api: '/admin/cell-reports', label: n => `Célula ${n}`, row: n => ({ ID: n, cell_code: 'H1', cell_name: `Célula ${n}`, status: n % 2 ? 'pendiente' : 'aprobado', meeting_date: '2026-11-01', total_attendees: 5 }) },
  { name: 'comprobantes', route: '/admin/receipts', api: '/admin/receipts', label: n => `Pagador ${n}`, row: n => ({ ID: n, payer_name: `Pagador ${n}`, amount: 100, status: n % 2 ? 'pendiente' : 'verificado', CreatedAt: '2026-11-01T12:00:00Z' }) },
]) {
  test(`${sample.name}: el paginador llega a los registros que no caben en los 20 más recientes`, async ({ page }) => {
    const rows = newestFirst(sample.row);
    const seen = [];
    await isolate(page, ADMIN, (path, request, url) => {
      if (path === `${sample.api}/stats`) return { body: { total_reports: rows.length } };
      if (path !== sample.api || request.method() !== 'GET') return;
      seen.push(url.searchParams);
      const status = url.searchParams.get('status');
      return { body: paged(status ? rows.filter(item => item.status === status) : rows, url) };
    });
    await page.goto(sample.route);
    await expect(page.getByText(sample.label(45), { exact: true })).toBeVisible();
    await expect(page.getByText(sample.label(25), { exact: true })).toHaveCount(0);
    await expect(pager(page)).toContainText('45 registros');
    await expect(page.getByRole('heading', { level: 1 }).locator('..')).toContainText('45 registros');

    await pager(page).getByRole('button', { name: 'Siguiente' }).click();
    await expect(page.getByText(sample.label(25), { exact: true })).toBeVisible();
    expect(seen.at(-1).get('page')).toBe('2');

    // Cambiar de filtro vuelve a la primera página de ese filtro.
    await page.getByRole('button', { name: 'Pendientes', exact: true }).click();
    await expect(page.getByText(sample.label(45), { exact: true })).toBeVisible();
    expect(seen.at(-1).get('status')).toBe('pendiente');
    expect(seen.at(-1).get('page')).toBe('1');
    await expect(pager(page)).toContainText('23 registros');
  });
}

for (const sample of [
  { who: 'líder', token: LEADER, route: '/leader/events', list: '/events', rsvps: '/leader/events/5/rsvps' },
  { who: 'administrador', token: ADMIN, route: '/admin/events', list: '/admin/events', rsvps: '/admin/events/5/rsvps' },
]) {
  test(`inscripciones de un evento (${sample.who}): se ven todas, no solo las 20 más recientes`, async ({ page }) => {
    const people = newestFirst(n => ({ ID: n, name: `Inscrito ${n}`, email: `inscrito${n}@example.invalid`, attendee_count: 2, payment_status: 'no_requerido', CreatedAt: '2026-11-01T12:00:00Z' }));
    await isolate(page, sample.token, (path, request, url) => {
      if (path === sample.list && request.method() === 'GET') return { body: [{ ID: 5, title: 'Retiro anual', date: '2027-03-01', is_active: true }] };
      if (path === sample.rsvps) return { body: { ...paged(people, url), total_attendees: 90 } };
    });
    await page.goto(sample.route);
    await page.getByText('Retiro anual', { exact: true }).click();
    await expect(page.getByText('45 confirmaciones · 90 asistentes estimados')).toBeVisible();
    await expect(page.getByText('Inscrito 45', { exact: true })).toBeVisible();
    await expect(page.getByText('Inscrito 25', { exact: true })).toHaveCount(0);
    await pager(page).getByRole('button', { name: 'Siguiente' }).click();
    await expect(page.getByText('Inscrito 25', { exact: true })).toBeVisible();
  });
}

// ── 2. «Eliminar» un evento solo lo ocultaba, sin decirlo ni poder deshacerlo ─

test('eventos: ocultar lo dice, el evento oculto se distingue y se puede volver a mostrar', async ({ page }) => {
  const events = [
    { ID: 1, title: 'Retiro de jóvenes', date: '2027-03-01', is_active: true },
    { ID: 2, title: 'Vigilia de oración', date: '2027-04-01', is_active: false },
  ];
  const writes = [];
  await isolate(page, ADMIN, (path, request) => {
    if (path === '/admin/events' && request.method() === 'GET') return { body: events };
    const id = Number(path.match(/^\/admin\/events\/(\d+)$/)?.[1]);
    if (!id) return;
    if (request.method() === 'DELETE') { writes.push(['DELETE', id]); events.find(item => item.ID === id).is_active = false; return { body: { message: 'Evento ocultado del sitio.' } }; }
    if (request.method() === 'PUT') { const body = request.postDataJSON(); writes.push(['PUT', id, body]); Object.assign(events.find(item => item.ID === id), body); return { body: {} }; }
  });
  await page.goto('/admin/events');
  const retiro = page.getByRole('article', { name: 'Retiro de jóvenes' });
  const vigilia = page.getByRole('article', { name: 'Vigilia de oración' });
  await expect(retiro).toContainText('Publicado');
  await expect(vigilia).toContainText('Oculto');
  await expect(page.getByText('2 eventos · 1 oculto')).toBeVisible();
  // El botón ya no promete un borrado que no ocurre.
  await expect(page.getByRole('button', { name: 'Eliminar' })).toHaveCount(0);

  await retiro.getByRole('button', { name: 'Ocultar', exact: true }).click();
  await expect(retiro).toContainText('Oculto');
  expect(writes).toEqual([['DELETE', 1]]);

  // Al recargar sigue en la lista, y se nota que está oculto.
  await page.reload();
  await expect(page.getByRole('article', { name: 'Retiro de jóvenes' })).toContainText('Oculto');
  await expect(page.getByText('2 eventos · 2 ocultos')).toBeVisible();

  await page.getByRole('article', { name: 'Vigilia de oración' }).getByRole('button', { name: 'Mostrar', exact: true }).click();
  await expect(page.getByRole('article', { name: 'Vigilia de oración' })).toContainText('Publicado');
  expect(writes.at(-1)).toEqual(['PUT', 2, { is_active: true }]);
});

// ── 5 y 6. Reporte de célula: confirmación visible y la célula del líder ─────

const ownCell = { id: 7, name: 'Lidia Líder', email: 'lidia@example.invalid', cell_id: 4, cell_code: 'J3', cell_name: 'Jóvenes del centro', cell_type: 'adolescentes', member_count: 6 };

test('reporte de célula (líder): trae su célula y confirma el envío sin cerrarse', async ({ page }) => {
  const sent = [];
  await isolate(page, LEADER, (path, request, url) => {
    if (path === '/leader/cell-directory') return { body: [ownCell] };
    if (path === '/admin/cell-reports/stats') return { body: { total_reports: sent.length } };
    if (path !== '/admin/cell-reports') return;
    if (request.method() === 'POST') { sent.push(request.postDataJSON()); return { status: 201, body: { id: sent.length } }; }
    return { body: paged(sent.map((item, index) => ({ ID: index + 1, ...item, status: 'pendiente' })), url) };
  });
  await page.goto('/leader/reports');
  await page.getByRole('button', { name: 'Nuevo reporte' }).click();
  const form = page.locator('form');

  // 6. «Tipo y código de célula» sale lleno con su célula (y bloqueado: no es suyo cambiarlo).
  await expect(form.getByRole('combobox')).toHaveValue('adolescentes');
  await expect(form.getByRole('combobox')).toBeDisabled();
  await expect(form.getByPlaceholder('Nº')).toHaveValue('3');
  await expect(form.getByLabel('Nombre de la célula *')).toHaveValue('Jóvenes del centro');

  await form.getByLabel('Fecha de la reunión *').fill('2026-12-20');
  await form.getByRole('button', { name: 'Enviar Reporte' }).click();

  // 5. La confirmación se queda a la vista mientras la lista de abajo se actualiza.
  await expect(page.getByRole('heading', { name: '¡Reporte enviado!' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Jóvenes del centro/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: '¡Reporte enviado!' })).toBeVisible();
  expect(sent).toHaveLength(1);
  expect(sent[0]).toMatchObject({ cell_id: 4, cell_code: 'J3', cell_type: 'adolescentes', cell_name: 'Jóvenes del centro', meeting_date: '2026-12-20' });

  // «Enviar otro» no pierde la célula.
  await page.getByRole('button', { name: 'Enviar otro' }).click();
  await expect(page.locator('form').getByPlaceholder('Nº')).toHaveValue('3');
  await expect(page.locator('form').getByLabel('Nombre de la célula *')).toHaveValue('Jóvenes del centro');
});

test('reporte de célula (líder sin célula): lo explica en vez de mostrar un selector vacío', async ({ page }) => {
  await isolate(page, LEADER, path => {
    if (path === '/admin/cell-reports') return { body: { data: [], meta: { total: 0, page: 1, limit: 20, pages: 1 } } };
    if (path === '/admin/cell-reports/stats') return { body: { total_reports: 0 } };
  });
  await page.goto('/leader/reports');
  await page.getByRole('button', { name: 'Nuevo reporte' }).click();
  await expect(page.locator('form')).toContainText('Todavía no tienes una célula asignada');
  await expect(page.locator('form').getByRole('combobox')).toHaveCount(0);
});

test('reporte de servicio (voluntario): la confirmación se ve antes de cerrar la ventana', async ({ page }) => {
  const sent = [];
  await isolate(page, VOLUNTEER, (path, request, url) => {
    if (path === '/volunteer/me') return { body: { ID: 3, name: 'Vera Voluntaria', department: 'alabanza', status: 'usuario_creado' } };
    if (path !== '/volunteer/reports') return;
    if (request.method() === 'POST') { sent.push(request.postDataJSON()); return { status: 201, body: { id: sent.length } }; }
    return { body: paged(sent.map((item, index) => ({ ID: index + 1, ...item, status: 'pendiente' })), url, 10) };
  });
  await page.goto('/volunteer/dashboard');
  await page.getByRole('button', { name: 'Nuevo Reporte' }).click();
  const dialog = page.getByRole('dialog', { name: 'Reporte de servicio' });
  await dialog.getByLabel('Área de Servicio *').fill('Alabanza');
  await dialog.getByLabel('Fecha del Servicio *').fill('2026-12-20');
  await dialog.getByRole('button', { name: 'Enviar Reporte' }).click();
  await expect(dialog.getByRole('heading', { name: '¡Reporte enviado!' })).toBeVisible();
  expect(sent).toHaveLength(1);
  await dialog.getByRole('button', { name: 'Cerrar', exact: true }).click();
  await expect(dialog).toHaveCount(0);
});

// ── 7. El «Directorio» del líder muestra la célula asignada en «Células» ─────

test('directorio del líder: muestra su célula con nombre, código y tipo', async ({ page }) => {
  await isolate(page, LEADER, path => {
    if (path === '/leader/cell-directory') return { body: [ownCell] };
  });
  await page.goto('/leader/cell-directory');
  const main = page.getByRole('main');
  await expect(main.getByText('Jóvenes del centro')).toBeVisible();
  await expect(main.getByText('J3', { exact: true })).toBeVisible();
  await expect(main.getByText('Adolescentes', { exact: true })).toBeVisible();
  await expect(main.getByText('6 miembros')).toBeVisible();
});

// ── 8. Textos de pantalla que ya no eran ciertos ─────────────────────────────

test('directorio de líderes (administrador): dice que la ficha la ven los voluntarios, no «Células»', async ({ page }) => {
  await isolate(page, ADMIN, path => {
    if (path === '/admin/leader-directory') return { body: [{ ID: 1, name: 'Lidia Líder', area: 'Alabanza', is_active: true }] };
  });
  await page.goto('/admin/leaders');
  const main = page.getByRole('main');
  await expect(main.getByRole('heading', { name: 'Directorio de líderes' })).toBeVisible();
  await expect(main).toContainText('Tu líder');
  await expect(main).not.toContainText('Células (público)');
  await main.getByRole('button', { name: 'Nuevo líder' }).click();
  await expect(main.getByText('Visible para los voluntarios')).toBeVisible();
  await expect(main).not.toContainText('células y voluntarios');
});

test('mi ficha (líder): dice que la ven los voluntarios, no «Células»', async ({ page }) => {
  await isolate(page, LEADER, path => {
    if (path === '/leader/my-directory-entry') return { body: { ID: 1, name: 'Lidia Líder', is_active: true } };
  });
  await page.goto('/leader/my-directory');
  const main = page.getByRole('main');
  await expect(main.getByRole('heading', { name: 'Mi ficha de directorio' })).toBeVisible();
  await expect(main).toContainText('Tu líder');
  await expect(main).not.toContainText('en Células');
  await expect(main.getByText('Visible para los voluntarios')).toBeVisible();
});

test('galería: la ayuda nombra los botones que cambian de foto, no los que cambian de álbum', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await isolate(page, null, path => {
    if (path !== '/gallery') return;
    return { body: { data: [
      ...[1, 2, 3].map(n => ({ ID: n, title: `Encuentro - Foto ${n}`, url: photo })),
      { ID: 9, title: 'Bautizos - Foto', url: photo },
    ], meta: { pages: 1 } } };
  });
  await page.goto('/gallery');
  await page.getByRole('region', { name: 'Álbumes', exact: true }).getByRole('button', { name: /^Encuentro/ }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('tab', { name: 'Fotos', exact: true }).click();
  const hint = dialog.getByText(/Recorre las fotografías/);
  await expect(hint).toContainText('Foto anterior');
  await expect(hint).toContainText('Foto siguiente');

  // Lo que la ayuda dice es lo que pasa: «Foto siguiente» cambia la foto…
  await dialog.getByRole('button', { name: 'Foto siguiente' }).click();
  await expect(dialog.getByRole('status').first()).toHaveText('2 de 3');
  await expect(dialog).toHaveAccessibleName('Encuentro');
  // …y «Siguiente» cambia de álbum. Con una sola foto no hay nada que recorrer.
  await dialog.getByRole('button', { name: /^Siguiente/ }).click();
  await expect(page.getByRole('dialog')).toHaveAccessibleName('Bautizos');
  await expect(page.getByRole('dialog').getByText(/Recorre las fotografías/)).toHaveCount(0);
});

// ── 9. Evento con pago: lo que pasa de verdad si el registro falla tras subir la boleta ──
// La pantalla «Comprobante guardado» (retry_failed) nunca se mostraba: ningún
// camino llegaba a ella. El fallo se avisa en el mismo formulario del
// comprobante, que conserva los datos y reintenta ahí.

test('evento con pago: si el registro falla tras subir la boleta, se avisa y se reintenta en el mismo formulario', async ({ page }) => {
  const image = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=', 'base64');
  let withReceipt = 0;
  await isolate(page, null, (path, request) => {
    if (path === '/settings') return { body: { bank_account: 'CONTROLLED-ACCOUNT', bank_name: 'Banco configurado', bank_holder: 'Casa del Rey', bank_account_type: 'Tipo configurado' } };
    if (path === '/events') return { body: [{ ID: 71, title: 'Encuentro de la comunidad', date: '2027-02-15', time: '18:00', location: 'Casa del Rey', description: 'Encuentro.', cover_image: photo, requires_payment: true, price_gtq: 50, is_active: true, capacity: 20, spots_remaining: 20, is_full: false }] };
    if (path === '/receipts/upload') return { body: { url: 'receipt-private:01234567-89ab-4cde-8012-3456789abcde.png' } };
    if (path === '/events/71/rsvp' && request.method() === 'POST') {
      if (!request.postDataJSON().receipt) return { status: 402, body: { error: 'Sube tu comprobante', requires_payment: true } };
      withReceipt++;
      return withReceipt === 1
        ? { status: 503, body: { error: 'El servicio no respondió.' } }
        : { status: 201, body: { message: 'Registro recibido.', registration: { ID: 9, payment_status: 'pendiente' } } };
    }
  });
  await page.goto('/events');
  await page.getByRole('button', { name: 'Registrarme', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Nombre', { exact: false }).fill('Visitante controlado');
  await dialog.getByLabel('Correo', { exact: false }).fill('controlled@example.invalid');
  await dialog.getByRole('button', { name: 'Verificar y registrar', exact: true }).click();
  await page.locator('input[type=file]').setInputFiles({ name: 'controlled.png', mimeType: 'image/png', buffer: image });
  await expect(page.getByRole('img', { name: 'Vista previa del comprobante' })).toHaveAttribute('src', /^blob:/);
  const submit = dialog.getByRole('button', { name: 'Enviar comprobante y registrar', exact: true });
  await submit.click();
  await expect(dialog.getByRole('alert')).toContainText('No se pudo completar la inscripción');
  await expect(dialog.getByRole('heading', { name: 'Comprobante guardado' })).toHaveCount(0);
  await submit.click();
  await expect(dialog.getByRole('heading', { name: 'Registro recibido', exact: true })).toBeVisible();
  expect(withReceipt).toBe(2);
});
