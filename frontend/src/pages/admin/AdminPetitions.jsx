import { useCallback, useEffect, useState } from 'react';
import apiClient from '../../lib/apiClient';
import useLatestRequest from '../../hooks/useLatestRequest';
import toast from 'react-hot-toast';
import Chip, { FilterChip } from '../../components/ui/Chip';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Paginator from '../../components/ui/Paginator';

const Spinner = () => (
  <div className="flex items-center justify-center py-16">
    <div className="w-6 h-6 rounded-full border-2 border-bg/10 border-t-pri animate-spin" />
  </div>
);

function EmptyState({ filtered }) {
  return (
    <div className="flex flex-col items-center py-20 gap-4 text-bg/50">
      <div className="text-center">
        <p className="text-body-l text-bg font-medium">Sin peticiones</p>
        <p className="text-body-s text-bg/50 mt-1">
          {filtered ? 'Ninguna petición coincide con el filtro o la búsqueda.' : 'Las peticiones de oración aparecerán aquí.'}
        </p>
      </div>
    </div>
  );
}

// El servidor entrega 20 por página. Sin paginador, filtro ni búsqueda solo
// se veían las 20 más recientes y una petición antigua sin responder quedaba
// inalcanzable.
const FILTERS = [
  { value: '', label: 'Todas' },
  { value: 'false', label: 'Sin responder' },
  { value: 'true', label: 'Respondidas' },
];

// Escapa HTML — las peticiones vienen de un formulario PÚBLICO sin
// autenticación (POST /contact/petition): sin esto, un nombre o mensaje
// con <script> se ejecuta en la ventana de impresión del admin (XSS
// almacenado). Todo campo con datos del usuario pasa por aquí antes de
// interpolarse en el HTML.
function esc(str) {
  return String(str ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

function printWeeklyPetitions(data) {
  const { petitions, week_start, week_end } = data;
  if (!petitions?.length) { toast('No hay peticiones esta semana'); return; }

  const fmtDate = (d) => d ? new Date(d + 'T12:00').toLocaleDateString('es-ES', { day: '2-digit', month: 'long', year: 'numeric' }) : '';

  const pages = petitions.map((p, i) => `
    <div class="page">
      <div class="header">
        <h1>Casa del Rey</h1>
        <p class="sub">Petición de oración — Semana ${esc(fmtDate(week_start))} al ${esc(fmtDate(week_end))}</p>
        <p class="num">${i + 1} / ${petitions.length}</p>
      </div>
      <div class="body">
        <div class="field"><span class="lbl">Nombre</span><span class="val">${esc(p.name) || '—'}</span></div>
        ${p.email    ? `<div class="field"><span class="lbl">Correo</span><span class="val">${esc(p.email)}</span></div>` : ''}
        ${p.phone    ? `<div class="field"><span class="lbl">Teléfono</span><span class="val">${esc(p.phone)}</span></div>` : ''}
        ${p.category ? `<div class="field"><span class="lbl">Categoría</span><span class="val">${esc(p.category)}</span></div>` : ''}
        ${p.subject  ? `<div class="field"><span class="lbl">Asunto</span><span class="val">${esc(p.subject)}</span></div>` : ''}
        <div class="msg-label">Mensaje de oración</div>
        <div class="msg">${esc(p.message) || '—'}</div>
        <div class="date">Recibida el ${p.CreatedAt ? esc(new Date(p.CreatedAt).toLocaleDateString('es-ES', { day: '2-digit', month: 'long', year: 'numeric' })) : '—'}</div>
      </div>
    </div>
  `).join('');

  const html = `<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8">
    <title>Peticiones Semana ${esc(week_start)}</title>
    <style>
      * { box-sizing: border-box; margin: 0; padding: 0; }
      body { font-family: Georgia, serif; color: #0a0a0a; background: white; }
      .page { page-break-after: always; min-height: 100vh; padding: 48px; display: flex; flex-direction: column; gap: 32px; }
      .page:last-child { page-break-after: auto; }
      .header { border-bottom: 2px solid #060D24; padding-bottom: 16px; }
      .header h1 { font-size: 24px; color: #060D24; font-weight: 900; letter-spacing: -0.5px; }
      .header .sub { font-size: 13px; color: #555; margin-top: 4px; }
      .header .num { font-size: 12px; color: #999; margin-top: 2px; }
      .body { flex: 1; display: flex; flex-direction: column; gap: 12px; }
      .field { display: flex; gap: 8px; align-items: baseline; }
      .lbl { font-size: 12px; font-weight: 700; color: #060D24; text-transform: uppercase; letter-spacing: 0.05em; width: 90px; flex-shrink: 0; }
      .val { font-size: 15px; color: #0a0a0a; }
      .msg-label { font-size: 12px; font-weight: 700; color: #060D24; text-transform: uppercase; letter-spacing: 0.05em; margin-top: 8px; }
      .msg { font-size: 16px; line-height: 1.7; color: #0a0a0a; background: #f4f6fb; border-left: 3px solid #060D24; padding: 16px 20px; border-radius: 4px; margin-top: 8px; white-space: pre-wrap; }
      .date { font-size: 12px; color: #999; margin-top: auto; padding-top: 24px; }
      @media print { .page { padding: 32px; } }
    </style>
  </head><body>${pages}</body></html>`;

  const win = window.open('', '_blank');
  win.document.write(html);
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 500);
}

export default function AdminPetitions() {
  const [petitions,   setPetitions]   = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [error,       setError]       = useState('');
  const [pdfLoading,  setPdfLoading]  = useState(false);
  const [mailLoading, setMailLoading] = useState(false);
  const [page,        setPage]        = useState(1);
  const [meta,        setMeta]        = useState(null);
  const [answered,    setAnswered]    = useState('');
  const [search,      setSearch]      = useState('');
  const [query,       setQuery]       = useState('');

  // La búsqueda espera a que se deje de escribir antes de consultar.
  useEffect(() => {
    const next = search.trim();
    if (next === query) return undefined;
    const id = setTimeout(() => { setQuery(next); setPage(1); }, 300);
    return () => clearTimeout(id);
  }, [search, query]);

  const latest = useLatestRequest();
  const load = useCallback(() => {
    // Solo la última consulta pedida toca la pantalla: la respuesta atrasada
    // de un filtro, una búsqueda o una página anterior se descarta.
    const current = latest();
    setError('');
    const params = { page };
    if (answered) params.answered = answered;
    if (query) params.q = query;
    return apiClient.get('/admin/petitions', { params })
      .then(r => {
        if (!current()) return;
        setPetitions(r.data?.data || []);
        setMeta(r.data?.meta || null);
        if (r.data?.meta?.pages && page > r.data.meta.pages) setPage(r.data.meta.pages);
      })
      .catch(() => { if (current()) setError('No se pudieron cargar las peticiones. Vuelve a intentarlo.'); })
      .finally(() => { if (current()) setLoading(false); });
  }, [page, answered, query, latest]);

  useEffect(() => { load(); }, [load]);

  const markRead = async (id) => {
    try {
      await apiClient.put(`/admin/petitions/${id}/read`);
      toast.success('Marcada como respondida');
      // Se vuelve a consultar: con el filtro «Sin responder» la petición
      // sale de la lista y el total cambia.
      load();
    } catch { toast.error('Error al actualizar'); }
  };

  const handleWeeklyPdf = async () => {
    setPdfLoading(true);
    try {
      const r = await apiClient.get('/admin/petitions/weekly');
      printWeeklyPetitions(r.data);
    } catch { toast.error('Error al obtener peticiones de la semana'); }
    finally { setPdfLoading(false); }
  };

  // El envío automático corre solo cada lunes (ver scheduleWeeklyPetitionsDigest
  // en routes.go); este botón dispara la misma lógica de inmediato, útil para
  // reenviar o para probar que el correo está configurado.
  // previous=true repone el envio automatico de los lunes (semana anterior).
  const handleSendWeeklyEmail = async (previous = false) => {
    setMailLoading(true);
    try {
      const r = await apiClient.post('/admin/petitions/weekly/send', null, previous ? { params: { semana: 'anterior' } } : undefined);
      const { recipients, count } = r.data || {};
      toast.success(`Correo enviado a ${recipients ?? 0} intercesor${recipients === 1 ? '' : 'es'} (${count ?? 0} petición${count === 1 ? '' : 'es'})`);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error al enviar el correo semanal');
    } finally { setMailLoading(false); }
  };

  const unread = petitions.filter(p => !p.is_answered).length;
  const total = meta?.total ?? petitions.length;
  const filtered = Boolean(answered || query);

  return (
    <div className="p-6 max-w-3xl mx-auto">

      {error && <div role="alert" className="border border-rose/30 p-4 mb-5 rounded-xl">{error}<button type="button" className="min-h-11 ml-3 underline focus-ring" onClick={load}>Reintentar</button></div>}
      {/* Page header */}
      <div className="flex items-center justify-between mb-6 gap-4 flex-wrap">
        <div>
          <h1 className="text-headline-s text-bg font-black leading-tight">Peticiones</h1>
          <p className="text-body-s text-bg/50 mt-0.5">
            {answered === 'false'
              ? <><span className="text-bg font-semibold">{total}</span> sin responder</>
              : <>{total} registros · En esta página: <span className="text-bg font-semibold">{unread}</span> sin responder</>}
          </p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <Button variant="outlined" onClick={handleWeeklyPdf} disabled={pdfLoading}>
            {pdfLoading ? 'Cargando…' : 'PDF semanal'}
          </Button>
          <Button variant="outlined" onClick={() => handleSendWeeklyEmail(false)} disabled={mailLoading}>
            {mailLoading ? 'Enviando…' : 'Enviar por correo'}
          </Button>
          <Button variant="outlined" onClick={() => handleSendWeeklyEmail(true)} disabled={mailLoading}>
            Enviar semana anterior
          </Button>
        </div>
      </div>

      {/* Filtro y búsqueda: lo que hace alcanzable una petición antigua */}
      <div className="flex flex-col gap-4 mb-6">
        <div className="flex gap-2 flex-wrap">
          {FILTERS.map(({ value, label }) => (
            <FilterChip key={value} selected={answered === value} onClick={() => { setPage(1); setAnswered(value); }}>
              {label}
            </FilterChip>
          ))}
        </div>
        <Input label="Buscar peticiones" type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Nombre, asunto o mensaje" />
      </div>

      {loading ? <Spinner /> : petitions.length === 0 ? (
        <div className="glass-light rounded-[24px] card-spring overflow-hidden">
          <EmptyState filtered={filtered} />
        </div>
      ) : (
        <div className="glass-light rounded-[24px] card-spring overflow-hidden divide-y divide-bg/8">
          {petitions.map(p => (
            <div key={p.ID}
              className={`flex items-start gap-4 p-5 transition-colors ${
                p.is_answered ? 'opacity-60' : 'hover:bg-bg/8'
              }`}
            >
              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <span className="text-body-l text-bg font-medium">{p.name}</span>
                  {p.subject && (
                    <span className="text-body-s text-bg/50">· {p.subject}</span>
                  )}
                  {!p.is_answered && (
                    <Chip color="primary">Nueva</Chip>
                  )}
                </div>
                {p.email && (
                  <p className="text-body-s text-bg/50 mb-2">{p.email}</p>
                )}
                {p.message && (
                  <p className="text-body-s text-bg/50 leading-relaxed bg-bg/4 border border-bg/10 rounded-xl px-4 py-3">
                    {p.message}
                  </p>
                )}
                <p className="text-label-s text-bg/50 mt-2">
                  {p.CreatedAt ? new Date(p.CreatedAt).toLocaleDateString('es-ES', {
                    day: '2-digit', month: 'long', year: 'numeric'
                  }) : '—'}
                </p>
              </div>

              {/* Trailing action */}
              {!p.is_answered && (
                <button
                  onClick={() => markRead(p.ID)}
                  className="shrink-0 mt-0.5 text-13 font-semibold text-bg/55 hover:text-bg transition-colors"
                >
                  Marcar como respondida
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {!loading && <Paginator meta={meta} onPage={setPage} />}
    </div>
  );
}
