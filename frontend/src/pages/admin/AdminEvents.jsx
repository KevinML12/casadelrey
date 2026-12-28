import { useCallback, useEffect, useState } from 'react';
import apiClient from '../../lib/apiClient';
import toast from 'react-hot-toast';
import Input, { Textarea } from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import Chip from '../../components/ui/Chip';
import Paginator from '../../components/ui/Paginator';
import { compressImageIfNeeded } from '../../lib/compressImage';

const EMPTY = {
  title: '', date: '', time: '', location: '', description: '', cover_image: '',
  requires_payment: false, price_gtq: '', payment_deadline: '', capacity: '',
  reservation_hours: 24,
};

function EventForm({ initial, onSave, onCancel, loading }) {
  const [form, setForm] = useState({ ...EMPTY, ...initial });
  const [uploading, setUploading] = useState(false);
  const set = (k) => (e) => setForm(p => ({ ...p, [k]: e.target.value }));

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast.error('Solo se aceptan imágenes'); return; }
    setUploading(true);
    try {
      const compressed = await compressImageIfNeeded(file);
      if (compressed.size > 8 * 1024 * 1024) { toast.error('Imagen demasiado grande incluso comprimida (máx 8 MB)'); return; }
      const fd = new FormData();
      fd.append('file', compressed);
      const res = await apiClient.post('/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setForm(p => ({ ...p, cover_image: res.data.url }));
      toast.success('Imagen subida');
    } catch { toast.error('Error al subir'); }
    finally { setUploading(false); }
  };

  const handleSubmit = () => {
    // Solo viaja lo que este formulario edita. Antes iba el evento completo
    // tal como estaba al abrirlo, con su «is_active»: guardar volvía a
    // publicar un evento que se había ocultado con el formulario abierto.
    const fields = Object.fromEntries(Object.keys(EMPTY).map(key => [key, form[key]]));
    onSave({
      ...fields,
      price_gtq: form.requires_payment ? Number(form.price_gtq) || 0 : 0,
      payment_deadline: form.requires_payment ? form.payment_deadline : '',
      capacity: Number(form.capacity) || 0,
      reservation_hours: Number(form.reservation_hours),
    });
  };

  return (
    <div className="glass-light rounded-[24px] card-spring p-6 mb-6 animate-fade-in">
      <div className="flex items-center justify-between mb-5">
        <p className="text-label-l text-bg/45 font-semibold uppercase tracking-widest">{initial?.ID ? 'Editar evento' : 'Nuevo evento'}</p>
        <button onClick={onCancel} className="text-20 leading-none text-bg/50 hover:text-bg transition-colors" aria-label="Cerrar">
          ×
        </button>
      </div>
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input label="Título *" value={form.title} onChange={set('title')} required />
          <Input label="Fecha *" type="date" value={form.date} onChange={set('date')} required />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input label="Hora" type="time" value={form.time} onChange={set('time')} />
          <Input label="Ubicación" value={form.location} onChange={set('location')} placeholder="Ej: Salón Principal" />
        </div>
        <Input label="Cupo máximo" type="number" min="0" value={form.capacity} onChange={set('capacity')}
          placeholder="Sin límite" helperText="Déjalo vacío o en 0 para no limitar los cupos." />

        <Textarea label="Descripción" rows={3} value={form.description} onChange={set('description')} />

        <div>
          <label className="block text-label-l text-bg/50 mb-1.5">Foto de portada</label>
          <div className="flex gap-2">
            <div className="flex-1 min-w-0">
              <Input type="text" placeholder="https://..." value={form.cover_image} onChange={set('cover_image')} />
            </div>
            <label className={`flex items-center gap-1.5 px-3 py-2 rounded-lg border border-bg/10 text-label-m font-medium cursor-pointer transition-colors ${uploading ? 'opacity-50' : 'hover:border-acento/40 hover:text-bg'} text-bg/50`}>
              {uploading ? 'Subiendo…' : 'Subir'}
              <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} disabled={uploading} />
            </label>
          </div>
          {form.cover_image && (
            <div className="mt-2 relative">
              <img src={form.cover_image} alt="Portada" className="w-full max-h-40 object-cover rounded-lg border border-bg/10" />
              <button type="button" onClick={() => setForm(p => ({ ...p, cover_image: '' }))}
                className="absolute top-2 right-2 w-6 h-6 rounded-full bg-bg/40 text-ink flex items-center justify-center text-14 leading-none hover:bg-black/70" aria-label="Quitar imagen">
                ×
              </button>
            </div>
          )}
        </div>

        <label className="flex items-center gap-2.5 cursor-pointer w-fit">
          <input type="checkbox" checked={form.requires_payment}
            onChange={e => setForm(p => ({ ...p, requires_payment: e.target.checked }))}
            className="w-4 h-4 accent-acento" />
          <span className="text-body-s text-bg">Este evento requiere pago</span>
        </label>

        {form.requires_payment && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pl-1 border-l-2 border-acento/30 pl-4">
            <Input label="Precio (Q)" type="number" min="0" step="0.01" value={form.price_gtq} onChange={set('price_gtq')} />
            <Input label="Fecha límite de pago" type="date" value={form.payment_deadline} onChange={set('payment_deadline')} />
            <Input label="Reserva de cupo (horas)" type="number" min="1" max="168" value={form.reservation_hours} onChange={set('reservation_hours')} helperText="Un pago pendiente reserva el lugar durante este plazo. Al rechazarlo se libera; una corrección necesita cupo disponible." />
          </div>
        )}

        <div className="flex gap-3 pt-2 border-t border-bg/10">
          <Button variant="filled" onClick={handleSubmit} disabled={loading || !form.title || uploading}>
            {loading ? 'Guardando…' : initial?.ID ? 'Guardar cambios' : 'Guardar evento'}
          </Button>
          <Button variant="text" onClick={onCancel}>Cancelar</Button>
        </div>
      </div>
    </div>
  );
}

const Spinner = () => (
  <div className="flex items-center justify-center py-16">
    <div className="w-6 h-6 rounded-full border-2 border-bg/10 border-t-acento animate-spin" />
  </div>
);

const MONTH_SHORT = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];

function EventDate({ dateStr }) {
  if (!dateStr) return null;
  const d = new Date(dateStr + 'T12:00:00');
  return (
    <div className="w-12 h-12 rounded-xl bg-bg flex flex-col items-center justify-center shrink-0">
      <span className="text-label-s text-white font-bold uppercase leading-none">{MONTH_SHORT[d.getMonth()]}</span>
      <span className="text-headline-s text-white font-black leading-tight">{d.getDate()}</span>
    </div>
  );
}

// ─── RSVPs inline per event ──────────────────────────────────────────────────

function EventRSVPs({ eventId, onChanged }) {
  const [rsvps,    setRsvps]    = useState(null);
  const [loading,  setLoading]  = useState(true);
  const [totAtts,  setTotAtts]  = useState(0);
  const [removing, setRemoving] = useState(null);
  const [error,setError]=useState('');
  const [retry,setRetry]=useState(0);
  // El servidor entrega 20 inscripciones por página: sin paginador solo se
  // veían las 20 más recientes de cada evento.
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState(null);

  useEffect(() => {
    setLoading(true);setError('');
    apiClient.get(`/admin/events/${eventId}/rsvps`, { params: { page } })
      .then(r => {
        const data = r.data?.data || [];
        setRsvps(data);
        setMeta(r.data?.meta || null);
        setTotAtts(r.data?.total_attendees || data.reduce((s, x) => s + (x.attendee_count || 1), 0));
        if (r.data?.meta?.pages && page > r.data.meta.pages) setPage(r.data.meta.pages);
      })
      .catch(() => setError('No se pudieron cargar los registros.'))
      .finally(() => setLoading(false));
  }, [eventId,retry,page]);

  const handleCancel = async (rsvp) => {
    if (!confirm(`¿Cancelar el registro de ${rsvp.name}?`)) return;
    setRemoving(rsvp.ID);
    try {
      await apiClient.delete(`/admin/rsvps/${rsvp.ID}`);
      toast.success('Registro cancelado');
      setRetry(value => value + 1); // vuelve a pedir la página: totales y siguiente registro
      onChanged?.(); // refresca el cupo mostrado en la fila del evento
    } catch {
      toast.error('Error al cancelar el registro');
    } finally { setRemoving(null); }
  };

  if (loading) return (
    <div className="px-5 pb-4 flex items-center gap-2 text-body-s text-bg/50">
      <div className="w-4 h-4 rounded-full border-2 border-bg/10 border-t-acento animate-spin" />
      Cargando confirmaciones…
    </div>
  );

  if(error) return <div role="alert" className="px-5 pb-4 text-rose">{error}<button className="min-h-11 ml-3 underline focus-ring" onClick={()=>setRetry(value=>value+1)}>Reintentar</button></div>;
  if (!rsvps?.length) return (
    <p className="px-5 pb-4 text-body-s text-bg/50">Sin confirmaciones aún.</p>
  );

  return (
    <div className="px-5 pb-4">
      <div className="flex items-center gap-2 mb-3">
        <span className="text-label-s text-bg/50 uppercase tracking-widest">
          {meta?.total ?? rsvps.length} confirmaciones · {totAtts} asistentes estimados
        </span>
      </div>
      <div className="bg-bg/4 border border-bg/10 rounded-xl overflow-hidden divide-y divide-bg/8">
        {rsvps.map(r => (
          <div key={r.ID} className="flex items-center gap-3 px-4 py-3">
            <div className="flex-1 min-w-0">
              <p className="text-body-s text-bg font-medium">{r.name}</p>
              <p className="text-label-s text-bg/50 [overflow-wrap:anywhere]">{r.email}{r.phone ? ` · ${r.phone}` : ''}</p>
              <p className="text-12 text-bg/70 mt-1">{r.payment_status === 'pendiente' ? ((r.reservation_expires_at ? new Date(r.reservation_expires_at).getTime() : new Date(r.CreatedAt).getTime()+86400000) > Date.now() ? 'Pago pendiente · reserva temporal' : 'Reserva vencida · sin cupo retenido') : r.payment_status === 'rechazado' ? 'Pago rechazado · cupo liberado' : r.payment_status === 'verificado' ? 'Pago verificado' : 'Registro confirmado'}</p>
            </div>
            <Chip color="secondary">{r.attendee_count || 1} {r.attendee_count === 1 ? 'pers.' : 'pers.'}</Chip>
            <button
              onClick={() => handleCancel(r)}
              disabled={removing === r.ID}
              className="shrink-0 text-13 font-semibold text-bg/55 hover:text-rose transition-colors disabled:opacity-40 disabled:pointer-events-none"
            >
              Cancelar
            </button>
          </div>
        ))}
      </div>
      <Paginator meta={meta} onPage={setPage} />
    </div>
  );
}

export default function AdminEvents() {
  const [events,   setEvents]   = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [saving,   setSaving]   = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editing,  setEditing]  = useState(null);
  const [expanded, setExpanded] = useState(null);
  const [error,setError]=useState('');

  // Admin reads include unpublished events and bypass the public cache.
  const load = useCallback(() => {
    setError('');
    return apiClient.get('/admin/events')
      .then(r => setEvents(r.data || []))
      .catch(()=>setError('No se pudieron cargar los eventos. Vuelve a intentarlo.'))
      .finally(() => setLoading(false));
  },[]);

  useEffect(() => { load(); }, [load]);

  const handleSave = async (form) => {
    setSaving(true);
    try {
      if (editing) {
        await apiClient.put(`/admin/events/${editing.ID}`, form);
        toast.success('Evento actualizado');
      } else {
        await apiClient.post('/admin/events/', form);
        toast.success('Evento creado');
      }
      setShowForm(false);
      setEditing(null);
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error al guardar');
    } finally { setSaving(false); }
  };

  // Un evento no se borra: se oculta del sitio (sus inscripciones y
  // comprobantes siguen ligados a él) y se puede volver a mostrar. Antes el
  // botón decía «Eliminar», quitaba la fila de la pantalla y al recargar el
  // evento reaparecía igual que los demás, sin forma de publicarlo otra vez.
  const [toggling, setToggling] = useState(null);
  const toggleVisible = async (ev) => {
    setToggling(ev.ID);
    try {
      if (ev.is_active) await apiClient.delete(`/admin/events/${ev.ID}`);
      else await apiClient.put(`/admin/events/${ev.ID}`, { is_active: true });
      toast.success(ev.is_active ? 'Ocultado del sitio' : 'Visible en el sitio');
      setEvents(prev => prev.map(e => e.ID === ev.ID ? { ...e, is_active: !ev.is_active } : e));
    } catch (err) {
      toast.error(err.response?.data?.error || (ev.is_active ? 'No se pudo ocultar' : 'No se pudo mostrar'));
    } finally { setToggling(null); }
  };

  const hidden = events.filter(e => !e.is_active).length;

  return (
    <div className="p-6 max-w-4xl mx-auto">

      {error && <div role="alert" className="border border-rose/30 p-4 mb-5 rounded-xl">{error}<button className="min-h-11 ml-3 underline focus-ring" onClick={load}>Reintentar</button></div>}
      {/* Page header */}
      <div className="flex items-center justify-between mb-8 gap-4 flex-wrap">
        <div>
          <h1 className="text-headline-s text-bg font-black leading-tight">Eventos</h1>
          <p className="text-body-s text-bg/50 mt-0.5">{events.length} evento{events.length !== 1 ? 's' : ''}{hidden > 0 ? ` · ${hidden} oculto${hidden !== 1 ? 's' : ''}` : ''}</p>
        </div>
        {!showForm && (
          <Button variant="filled" onClick={() => { setEditing(null); setShowForm(true); }}>
            Nuevo evento
          </Button>
        )}
      </div>

      {showForm && (
        // La «key» reinicia el formulario al pasar a otro evento: sin ella
        // seguía mostrando el primero y lo guardaba encima del segundo.
        <EventForm key={editing?.ID ?? 'nuevo'} initial={editing} onSave={handleSave}
          onCancel={() => { setShowForm(false); setEditing(null); }} loading={saving} />
      )}

      {loading ? <Spinner /> : events.length === 0 ? (
        <div className="glass-light rounded-[24px] card-spring flex flex-col items-center py-20 gap-4 text-bg/50">
          <div className="text-center">
            <p className="text-body-l text-bg font-medium">Sin eventos</p>
            <p className="text-body-s text-bg/50 mt-1">Crea el primero con el botón de arriba.</p>
          </div>
        </div>
      ) : (
        <div className="glass-light rounded-[24px] card-spring overflow-hidden divide-y divide-bg/8">
          {events.map(ev => (
            <article key={ev.ID} aria-label={ev.title} className="group">
              <div
                className="flex items-start gap-4 p-5 hover:bg-bg/8 transition-colors cursor-pointer"
                onClick={() => setExpanded(p => p === ev.ID ? null : ev.ID)}
              >

                {/* Leading: date badge */}
                <div className={ev.is_active ? '' : 'opacity-50'}><EventDate dateStr={ev.date} /></div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <p className={`text-body-l font-medium ${ev.is_active ? 'text-bg' : 'text-bg/60'}`}>{ev.title}</p>
                    <span className={`rounded-md px-2 py-1 text-11 font-semibold ${ev.is_active ? 'bg-bg text-white' : 'bg-bg/5 text-bg/60'}`}>{ev.is_active ? 'Publicado' : 'Oculto'}</span>
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-body-s text-bg/50">
                    {ev.date && (
                      <span>
                        {new Date(ev.date + 'T12:00:00').toLocaleDateString('es-ES', {
                          weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
                        })}
                      </span>
                    )}
                    {ev.location && (
                      <span>{ev.location}</span>
                    )}
                  </div>
                  {ev.description && (
                    <p className="text-body-s text-bg/50 mt-2 line-clamp-2 leading-relaxed">{ev.description}</p>
                  )}
                  {ev.capacity > 0 && (
                    <Chip color={ev.is_full ? 'error' : 'default'} icon="groups" className="mt-2 w-fit">
                      {ev.attendee_count || 0}/{ev.capacity} cupos{ev.is_full ? ' · lleno' : ''}
                    </Chip>
                  )}
                </div>

                {/* Trailing */}
                <div className="flex items-center gap-3 text-13 font-semibold shrink-0 opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:group-focus-within:opacity-100 transition-opacity">
                  <button
                    onClick={(e) => { e.stopPropagation(); setEditing(ev); setShowForm(true); }}
                    className="text-bg/55 hover:text-bg transition-colors"
                  >
                    Editar
                  </button>
                  <span className="text-bg/20">·</span>
                  <button
                    onClick={(e) => { e.stopPropagation(); toggleVisible(ev); }}
                    disabled={toggling === ev.ID}
                    className="text-bg/55 hover:text-bg transition-colors disabled:opacity-40"
                  >
                    {toggling === ev.ID ? 'Guardando…' : ev.is_active ? 'Ocultar' : 'Mostrar'}
                  </button>
                </div>
              </div>

              {/* RSVPs expandido */}
              {expanded === ev.ID && <EventRSVPs eventId={ev.ID} onChanged={load} />}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
