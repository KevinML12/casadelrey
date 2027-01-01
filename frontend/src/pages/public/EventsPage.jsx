import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import apiClient from '../../lib/apiClient';
import { useBankInfo } from '../../lib/useBankInfo';
import { useSitePhoto, useApi } from '../../lib/feed';
import { useVida } from '../../lib/vida';
import { socialProfiles } from '../../lib/socialProfiles';
import { submissionKey, clearSubmissionKey } from '../../lib/submissionKey';
import Apertura from '../../components/ui/Apertura';
import Foto, { Humo } from '../../components/ui/Foto';
import PhotoImage from '../../components/ui/PhotoImage';
import Brote, { BroteLista, BroteItem, Pieza, Telon, Palabras, Crece, Deriva, Iman } from '../../components/ui/Brote';
import { Campo, Plegable } from '../../components/ui/Campo';
import WindowStack from '../../components/ui/WindowStack';
import CollectionStatus from '../../components/ui/CollectionStatus';
import EmptyInvite from '../../components/ui/EmptyInvite';
import ReceiptUploadForm from '../../components/sections/ReceiptUploadForm';
import '../../styles/sitio-eventos.css';

// ════════════════════════════════════════════════════════════════════
//  EVENTOS
//
//  Una agenda, no un carrusel. La foto abre la página; debajo, el evento
//  más cercano va como una escena grande con su portada (el título y la
//  inscripción sobre el humo) junto a su fecha en letra grande. Los que
//  siguen son renglones con su fecha y su portada pequeña, que cambia de
//  lado en cada renglón. Los pasados van aparte y callados.
//
//  El detalle se abre en la ventana compartida. La inscripción y la
//  cancelación se abren en otra hoja propia: al cerrarla se vuelve a la
//  agenda, no a una ventana que quedó debajo.
// ════════════════════════════════════════════════════════════════════

const RESPALDO = '/images/backgrounds/congregacion.webp';
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];

const fechaDe = iso => (/^\d{4}-\d{2}-\d{2}$/.test(iso || '') ? new Date(`${iso}T12:00:00`) : null);
const precioDe = ev => (ev.requires_payment ? `Q${Number(ev.price_gtq).toFixed(2)} por persona` : 'Gratis');
const cuposDe = ev => (ev.spots_remaining == null ? '' : ev.is_full ? 'Cupo lleno' : ev.spots_remaining === 1 ? '1 cupo disponible' : `${ev.spots_remaining} cupos disponibles`);
const accionDe = ev => (ev.is_full ? 'Cupo lleno' : ev.requires_payment ? 'Registrarme' : 'Confirmar');
const whatsappDe = numero => `https://wa.me/${numero.replace(/\D/g, '')}`;

// Datos bancarios administrables (nunca un número inventado). Dentro de la
// inscripción nada navega a otra página: el respaldo compartido de Donar
// manda a /conectate, y eso aquí destruiría el registro a medio llenar. Si
// hay WhatsApp se abre en otra pestaña; si no, es solo texto.
function DatosDeDeposito() {
  const { hasAccount, rows, whatsapp } = useBankInfo();
  if (hasAccount) return (
    <dl className="s-datos">
      {rows.map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
  );
  if (whatsapp) return (
    <a href={whatsappDe(whatsapp)} target="_blank" rel="noopener noreferrer" className="s-elige s-elige--renglon focus-ring">
      <b>Escríbenos para coordinar tu depósito</b>
      <span>Te compartimos los datos bancarios por WhatsApp</span>
    </a>
  );
  return (
    <div className="s-aviso s-aviso--nota">
      <p className="s-ev-fuerte">Coordinando los datos de depósito</p>
      <p>El equipo te los compartirá pronto. Puedes subir tu comprobante aquí en cuanto tengas el depósito hecho.</p>
    </div>
  );
}

// El precio por persona lo define el equipo; el total sigue a la cantidad
// de asistentes que se escribe en el formulario.
function Pago({ event, attendeeCount = 1 }) {
  const perPerson = Number(event.price_gtq) || 0;
  const count = attendeeCount || 1;
  return (
    <div className="s-ev-pago">
      <div>
        <p className="s-nota">Evento con costo · Q{perPerson.toFixed(2)} por persona</p>
        <p className="s-cifra">Q{(perPerson * count).toFixed(2)}{count > 1 && <span>({count} asistentes)</span>}</p>
      </div>
      <p className="s-texto">
        Este evento requiere pago previo. Realiza el depósito y sube tu comprobante. El cupo se reserva durante {event.reservation_hours || 24} horas mientras se revisa el pago; un rechazo libera los lugares.
      </p>
      <DatosDeDeposito />
      {event.payment_deadline && (
        <p className="s-aviso s-aviso--nota">
          Fecha límite: {new Date(event.payment_deadline + 'T12:00').toLocaleDateString('es-ES', { day: '2-digit', month: 'long' })}
        </p>
      )}
    </div>
  );
}

function Inscripcion({ event, onClose }) {
  const [form, setForm]         = useState({ name: '', email: '', phone: '', attendee_count: 1, notes: '' });
  const [loading, setLoading]   = useState(false);
  const [step, setStep]         = useState('form'); // form | success | need_payment | pending_payment
  const [successMsg, setSuccessMsg] = useState('');

  // Si el evento cobra pero el equipo todavía no cargó una cuenta bancaria
  // real (Configuración), no se ofrece «sube tu comprobante»: no hay a
  // dónde depositar.
  const { hasAccount, whatsapp } = useBankInfo();
  const paymentNotReady = event.requires_payment && !hasAccount;

  const set = k => e => setForm(p => ({
    ...p,
    [k]: e.target.type === 'number' ? parseInt(e.target.value) : e.target.value,
  }));

  // Intenta registrar. Se llama desde el formulario y otra vez, sola,
  // apenas se sube el comprobante: así la boleta nunca queda huérfana.
  const attemptRSVP = async (receipt = null) => {
    setLoading(true);
    try {
      const data = receipt ? { ...form, receipt: { amount: receipt.amount, bank_name: receipt.bank_name, reference_number: receipt.reference_number, receipt_image_url: receipt.receipt_image_url } } : form;
      const key = await submissionKey(`rsvp:${event.ID}`, data);
      const res = await apiClient.post(`/events/${event.ID}/rsvp`, data, { headers: { 'Idempotency-Key': key } });
      clearSubmissionKey(`rsvp:${event.ID}`);
      setSuccessMsg(res.data?.message || '¡Registro confirmado!');
      setStep(res.data?.registration?.payment_status === 'pendiente' ? 'pending_payment' : 'success');
      return true;
    } catch (err) {
      // 402: falta la boleta; el formulario del comprobante se muestra aquí
      // mismo. 409 puede ser correo duplicado o cupo lleno: el servidor ya
      // manda el mensaje exacto.
      if (err.response?.status === 402) setStep('need_payment');
      else toast.error(err.response?.data?.error || 'Error al registrar');
      return false;
    } finally { setLoading(false); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.email) { toast.error('Nombre y correo son obligatorios'); return; }
    await attemptRSVP();
  };

  // El comprobante ya quedó creado: se reintenta el registro de inmediato.
  // Si falla, el error se lanza para que ReceiptUploadForm lo muestre ahí
  // mismo y conserve los datos: se reintenta con el mismo botón.
  const handleReceiptUploaded = async data => {
    const ok = await attemptRSVP(data);
    if (!ok) throw new Error('No se pudo completar la inscripción. Conservamos el archivo para reintentar.');
  };

  if (paymentNotReady) return (
    <div className="s-ev-paso">
      <h3 className="s-h3">Registro no disponible aún</h3>
      <p className="s-texto">Este evento requiere pago, pero el equipo todavía no carga los datos de depósito.</p>
      <p className="s-texto">
        {whatsapp ? 'Escríbenos por WhatsApp para coordinar tu registro mientras tanto.' : 'Vuelve a intentarlo más tarde o contáctanos por redes sociales.'}
      </p>
      {whatsapp && <div className="s-botones"><a href={whatsappDe(whatsapp)} target="_blank" rel="noopener noreferrer" className="s-cap focus-ring">Escríbenos por WhatsApp</a></div>}
    </div>
  );

  if (step === 'success') return (
    <div className="s-ev-paso">
      <h3 className="s-h3">¡Registro confirmado!</h3>
      {successMsg && successMsg !== '¡Registro confirmado!' && <p className="s-texto">{successMsg}</p>}
      <div className="s-botones"><button type="button" onClick={onClose} className="s-cap focus-ring">Listo</button></div>
    </div>
  );

  if (step === 'pending_payment') return (
    <div className="s-ev-paso">
      <h3 className="s-h3">Registro recibido</h3>
      <p className="s-texto">Tu comprobante está pendiente de verificación. Recibirás confirmación cuando sea aprobado.</p>
      <div className="s-botones"><button type="button" onClick={onClose} className="s-cap focus-ring">Entendido</button></div>
    </div>
  );

  // Falta la boleta: el formulario del comprobante vive aquí mismo; al
  // terminar de subir, handleReceiptUploaded reintenta el registro solo.
  if (step === 'need_payment') return (
    <div className="s-ev-paso">
      <div>
        <h3 className="s-h3">Comprobante requerido</h3>
        <p className="s-texto">Debes pagar antes de registrarte.</p>
      </div>
      <Pago event={event} attendeeCount={form.attendee_count} />
      <ReceiptUploadForm
        eventId={event.ID}
        purpose="evento"
        defaultAmount={((Number(event.price_gtq) || 0) * (form.attendee_count || 1)).toFixed(2)}
        defaultName={form.name}
        defaultEmail={form.email}
        defaultPhone={form.phone}
        onSubmitReceipt={handleReceiptUploaded}
        lockIdentity
      />
      <div><button type="button" onClick={() => setStep('form')} className="s-texto-boton s-texto-boton--tinta focus-ring">Volver</button></div>
    </div>
  );

  const cupos = event.spots_remaining;
  return (
    <form onSubmit={handleSubmit} className="s-form">
      {event.requires_payment && <Pago event={event} attendeeCount={form.attendee_count} />}
      <Campo id="rsvp-name" label="Nombre *" autoComplete="name" value={form.name} onChange={set('name')} placeholder="Tu nombre completo" required />
      <Campo id="rsvp-email" label="Correo *" type="email" autoComplete="email" value={form.email} onChange={set('email')} placeholder="El mismo correo del comprobante" required />
      <div className="s-form__par">
        <Campo id="rsvp-phone" label="Teléfono" type="tel" autoComplete="tel" value={form.phone} onChange={set('phone')} placeholder="+502 …" />
        <Campo id="rsvp-count" label="Asistentes" type="number" inputMode="numeric" min={1} max={cupos ?? 20} value={Number.isNaN(form.attendee_count) ? '' : form.attendee_count} onChange={set('attendee_count')}
          helperText={cupos != null ? `${cupos} cupo${cupos === 1 ? '' : 's'} disponible${cupos === 1 ? '' : 's'}` : undefined} />
      </div>
      <Campo id="rsvp-notes" as="textarea" rows={2} className="s-ev-corta" label="Notas" value={form.notes} onChange={set('notes')} placeholder="¿Algo que debamos saber?" />
      <div className="s-ev-pie">
        <button type="submit" disabled={loading} className="s-cap s-cap--grande focus-ring">
          {loading ? 'Verificando…' : event.requires_payment ? 'Verificar y registrar' : 'Confirmar asistencia'}
        </button>
        <button type="button" onClick={onClose} className="s-texto-boton s-texto-boton--tinta focus-ring">Cancelar</button>
      </div>
    </form>
  );
}

// La cancelación exige un código de un solo uso enviado al correo registrado.
function Cancelacion({ event, onClose, onCancelled }) {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [codeRequested, setCodeRequested] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleCancel = async (e) => {
    e.preventDefault();
    if (!email) return;
    setLoading(true);
    try {
      if (!codeRequested) {
        const res = await apiClient.post(`/events/${event.ID}/rsvp/cancellation`, { email });
        toast.success(res.data.message);
        setCodeRequested(true);
        return;
      }
      await apiClient.delete(`/events/${event.ID}/rsvp`, { data: { email, token: code } });
      toast.success('Tu registro fue cancelado.');
      onCancelled?.();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.error || 'No pudimos cancelar tu registro.');
    } finally { setLoading(false); }
  };

  return (
    <form onSubmit={handleCancel} className="s-form">
      <Campo id="cancel-rsvp-email" label="Correo con el que te registraste" type="email" autoComplete="email" value={email} onChange={e => { setEmail(e.target.value); setCodeRequested(false); setCode(''); }} placeholder="tu@correo.com" required />
      {codeRequested && <Campo id="cancel-rsvp-code" label="Código enviado a tu correo" value={code} onChange={e => setCode(e.target.value)} autoComplete="one-time-code" inputMode="numeric" helperText="Caduca en 15 minutos. Revisa también tu carpeta de spam." required />}
      <div className="s-ev-pie">
        <button type="submit" disabled={loading} className="s-cap s-cap--grande focus-ring">
          {loading ? 'Procesando…' : codeRequested ? 'Cancelar mi registro' : 'Enviar código'}
        </button>
        <button type="button" onClick={onClose} className="s-texto-boton s-texto-boton--tinta focus-ring">Volver</button>
      </div>
    </form>
  );
}

// Lo que se lee al abrir un evento. El título ya va en la cabecera de la
// ventana: aquí siguen cuándo, dónde, de qué se trata y cómo inscribirse.
function Detalle({ ev, past, onRsvp, onCancelRsvp }) {
  const date = fechaDe(ev.date);
  const cuando = [date && date.toLocaleDateString('es-GT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), ev.time, ev.location].filter(Boolean).join(' · ');
  return (
    <div className="s-ev-det">
      {cuando && <p className="s-ev-det__cuando">{cuando}</p>}
      {ev.description && <p className="s-texto">{ev.description}</p>}
      {!past && <>
        <p className="s-ev-fuerte">{[precioDe(ev), cuposDe(ev)].filter(Boolean).join(' · ')}</p>
        <div className="s-botones"><button type="button" disabled={ev.is_full} onClick={() => onRsvp(ev)} className="s-cap s-cap--grande focus-ring">{accionDe(ev)}</button></div>
        <div><button type="button" onClick={() => onCancelRsvp(ev)} className="s-texto-boton focus-ring">¿Ya te registraste? Cancelar mi registro</button></div>
      </>}
    </div>
  );
}

// Sin eventos: la invitación a un lado y, al otro, dos fotos de la iglesia.
function Vacio({ fotos, ...props }) {
  return (
    <div className="s-ancho s-malla s-ev-vacio">
      <Brote className="s-ev-vacio__texto"><EmptyInvite {...props} /></Brote>
      <div className="s-ev-vacio__fotos">
        <Pieza fuerza={14} desde="abajo"><Foto src={fotos[0]} sizes="(max-width: 720px) 70vw, 400px" /></Pieza>
        <Pieza fuerza={34} delay={0.25} desde="izquierda" className="s-montada s-ev-vacio__chica"><Foto src={fotos[1]} sizes="(max-width: 720px) 40vw, 210px" /></Pieza>
      </div>
    </div>
  );
}

// El evento más cercano (o el que pidió el enlace): su fecha en grande a la
// izquierda, al pie, y a la derecha la escena con su portada saliéndose del
// margen. Una foto chica de la iglesia cruza de la apertura a la escena.
function Destacado({ ev, foto, chica, onRsvp, onDetails }) {
  const date = fechaDe(ev.date);
  const esteAnio = date && date.getFullYear() === new Date().getFullYear();
  const mes = date && date.toLocaleDateString('es-GT', esteAnio ? { month: 'long' } : { month: 'long', year: 'numeric' });
  const dia = date && [date.toLocaleDateString('es-GT', { weekday: 'long' }), ev.time].filter(Boolean).join(' · ');
  const datos = [precioDe(ev), cuposDe(ev)].filter(Boolean).join(' · ');
  return (
    <div className="s-ancho s-malla" id={`event-${ev.ID}`}>
      <Brote className="s-ev-cab">
        <Palabras as="h2" className="s-h2" texto="Próximos eventos" />
        <div className="s-ev-cuando">
          {date && <time dateTime={ev.date} className="s-ev-dia"><b>{date.getDate()}</b><span>{mes}</span><span>{dia}</span></time>}
          {!date && ev.time && <p className="s-ev-dia"><span>{ev.time}</span></p>}
          {ev.location && <p className="s-ev-lugar">{ev.location}</p>}
        </div>
      </Brote>
      <div className="s-ev-escena">
        <Pieza fuerza={30} delay={0.3} desde="arriba" className="s-montada s-ev-chica"><Foto src={chica} sizes="200px" /></Pieza>
        <Crece as="figure" origen="right center" className="s-foto s-escena s-sangra-der">
          <Deriva><PhotoImage src={foto} fallbackSrc={RESPALDO} alt="" sizes="(max-width: 720px) 100vw, 860px" className="s-foto__img" /></Deriva>
          <Humo src={foto}>
            <h3 className="s-ev-titulo">{ev.title}</h3>
            <p className="s-ev-datos">{datos}</p>
            <div className="s-botones">
              <Iman><button type="button" disabled={ev.is_full} onClick={() => onRsvp(ev)} className="s-cap s-cap--blanca focus-ring">{accionDe(ev)}</button></Iman>
              <button type="button" onClick={() => onDetails(ev)} className="s-cap s-cap--vidrio focus-ring">Ver detalles</button>
            </div>
          </Humo>
        </Crece>
      </div>
    </div>
  );
}

// Los que siguen: renglones con su fecha; la portada pequeña cambia de lado
// en cada renglón. Los botones llevan el nombre del evento para quien no ve
// el renglón («Confirmar: Noche de alabanza»).
function Siguientes({ events, onRsvp, onDetails }) {
  let conFoto = 0;
  return (
    <div className="s-ancho">
      <BroteLista className="s-ev-filas">
        {events.map(ev => {
          const date = fechaDe(ev.date);
          const lado = ev.cover_image ? (conFoto++ % 2 ? 's-ev-fila--izq' : '') : 's-ev-fila--sin';
          return (
            <BroteItem key={ev.ID} id={`event-${ev.ID}`} className={`s-ev-fila ${lado}`}>
              <p className="s-filas__fecha">{date && <time dateTime={ev.date}>{date.getDate()} {MESES[date.getMonth()]}<span>{DIAS[date.getDay()]}</span></time>}</p>
              <div className="s-ev-fila__texto">
                <h3 className="s-filas__nombre">{ev.title}</h3>
                {(ev.time || ev.location) && <p className="s-filas__dato">{[ev.time, ev.location].filter(Boolean).join(' · ')}</p>}
                <p className="s-filas__dato">{[precioDe(ev), cuposDe(ev)].filter(Boolean).join(' · ')}</p>
              </div>
              <div className="s-ev-fila__acc">
                <button type="button" disabled={ev.is_full} onClick={() => onRsvp(ev)} aria-label={`${accionDe(ev)}: ${ev.title}`} className="s-cap s-cap--linea s-cap--chica focus-ring">{accionDe(ev)}</button>
                <button type="button" onClick={() => onDetails(ev)} aria-label={`Ver detalles: ${ev.title}`} className="s-texto-boton focus-ring">Ver detalles</button>
              </div>
              {ev.cover_image && <Telon desde={lado ? 'izquierda' : 'derecha'} className="s-ev-fila__foto"><Foto src={ev.cover_image} sizes="200px" /></Telon>}
            </BroteItem>
          );
        })}
      </BroteLista>
    </div>
  );
}

const PASADOS_A_LA_VISTA = 6;
const HOJA_INSCRIPCION = 'Confirmar asistencia';
const HOJA_CANCELACION = 'Cancelar registro';

export default function EventsPage() {
  const settings = useApi('/settings') || {};
  const socialProfile = socialProfiles(settings)[0];
  const heroImg = useSitePhoto('hero_eventos', RESPALDO);
  const vida = useVida(4, [heroImg]);
  const [searchParams] = useSearchParams();
  const highlightId = searchParams.get('id');
  const [events, setEvents] = useState([]);
  const [faqs, setFaqs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedError, setFeedError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const [detailsEvent, setDetailsEvent] = useState(null);
  const [rsvpEvent, setRsvpEvent] = useState(null);
  const [cancelEvent, setCancelEvent] = useState(null);
  const [todosLosPasados, setTodosLosPasados] = useState(false);

  // Fecha local (no UTC: toISOString() se adelanta un día cerca de
  // medianoche en Guatemala, UTC-6) para separar próximos de pasados. El
  // servidor ya ordena por fecha; los pasados se invierten (el más
  // reciente primero).
  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const upcomingEvents = events.filter(ev => !ev.date || ev.date >= todayStr);
  const pastEvents = events.filter(ev => ev.date && ev.date < todayStr).slice().reverse();

  // El enlace profundo (?id=) pone ese evento en la escena grande; si ya
  // pasó, lo señala en su renglón.
  const destacado = upcomingEvents.find(ev => String(ev.ID) === highlightId) || upcomingEvents[0];
  const siguientes = upcomingEvents.filter(ev => ev !== destacado);
  const pasadoElegido = pastEvents.findIndex(ev => String(ev.ID) === highlightId);
  const pasadosVisibles = todosLosPasados || pasadoElegido >= PASADOS_A_LA_VISTA ? pastEvents : pastEvents.slice(0, PASADOS_A_LA_VISTA);

  // /events/ se guarda 20 s en caché (ver AdminEvents.jsx): tras cancelar
  // un registro se pide con _t para ver el cupo real de inmediato.
  const reloadEvents = () =>
    apiClient.get(`/events/?_t=${Date.now()}`)
      .then(r => setEvents(r.data || []))
      .catch(() => {});

  useEffect(() => {
    let active = true;
    setLoading(true);
    setFeedError(false);
    Promise.all([
      apiClient.get(highlightId ? `/events/?id=${encodeURIComponent(highlightId)}` : '/events/'),
      apiClient.get('/faqs/').catch(() => ({ data: [] }))
    ])
      .then(([eventsRes, faqsRes]) => {
        if (!active) return;
        setEvents(eventsRes.data || []);
        setFaqs(faqsRes.data || []);
      })
      .catch(() => { if (active) setFeedError(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [attempt, highlightId]);

  // Un evento pasado pedido por enlace: que se vea al llegar.
  const idElegido = pasadoElegido >= 0 ? pastEvents[pasadoElegido].ID : null;
  useEffect(() => {
    if (idElegido == null) return;
    document.getElementById(`event-${idElegido}`)?.scrollIntoView({ block: 'center' });
  }, [idElegido]);

  const abrirDetalle = ev => setDetailsEvent(ev.ID);
  const fotoDe = ev => ev.cover_image || heroImg;
  // Fotos sueltas de la iglesia para acompañar: nunca la misma de la
  // apertura, que ya está arriba.
  const sueltas = [0, 1, 2, 3].map(vida).filter((url, index, all) => url && url !== heroImg && all.indexOf(url) === index);

  // La hoja de inscripción o cancelación: una sola a la vez. Se llama como
  // lo que se hace en ella; el evento va en la línea chica, sobre su foto
  // (un nombre largo ahí se recorta a un renglón, ver sitio-eventos.css).
  const enHoja = rsvpEvent || cancelEvent;
  const hoja = enHoja ? [{ key: `${rsvpEvent ? 'rsvp' : 'cancelar'}-${enHoja.ID}`, title: rsvpEvent ? HOJA_INSCRIPCION : HOJA_CANCELACION, badge: enHoja.title, image: fotoDe(enHoja) }] : [];
  const cerrarHoja = () => { setRsvpEvent(null); setCancelEvent(null); };

  return (
    <main>
      <Apertura foto={heroImg} respaldo={RESPALDO} titulo="Eventos" bajada="Conéctate con nuestra comunidad en persona. Encuentra tu lugar, adora y crece con nosotros." />

      <div className="s-ev">
        {loading || feedError ? (
          <div className="s-ancho s-ev-estado"><CollectionStatus loading={loading} label="los eventos" onRetry={() => setAttempt(v => v + 1)} /></div>
        ) : events.length === 0 ? (
          /* Sin promesas de frecuencia: solo lo verificable (cuando se
             publique uno, aparece aquí) y la salida real que el sitio ya
             tiene: la misma red del pie. */
          <Vacio fotos={sueltas} title="Sin eventos publicados aún" body="Cuando se publique el próximo, aparece en esta página. Mientras tanto, te esperamos." secondary={socialProfile && { href: socialProfile.href, label: `Síguenos en ${socialProfile.label}` }} />
        ) : upcomingEvents.length === 0 ? (
          <Vacio fotos={sueltas} title="No hay próximos eventos por ahora" body="Revisa los eventos pasados más abajo, o ven a conocernos." />
        ) : (
          <section aria-label="Próximos eventos" className="s-ev-prox">
            <Destacado key={destacado.ID} ev={destacado} foto={destacado.cover_image || sueltas[1] || heroImg} chica={sueltas[0]} onRsvp={setRsvpEvent} onDetails={abrirDetalle} />
            {siguientes.length > 0 && <Siguientes events={siguientes} onRsvp={setRsvpEvent} onDetails={abrirDetalle} />}
          </section>
        )}

        {/* Pasados: compactos, sin inscripción, el más reciente primero. */}
        {pastEvents.length > 0 && (
          <section aria-label="Eventos pasados" className="s-sec">
            <div className="s-ancho s-malla">
              <Brote className="s-ev-lado"><Palabras as="h2" className="s-h2" texto="Eventos pasados" /></Brote>
              <div className="s-ev-cuerpo">
                <BroteLista className="s-filas s-ev-pasados">
                  {pasadosVisibles.map(ev => {
                    const date = fechaDe(ev.date);
                    return (
                      <BroteItem key={ev.ID} id={`event-${ev.ID}`} aria-current={String(ev.ID) === highlightId ? 'true' : undefined}>
                        <p className="s-filas__fecha">{date && <time dateTime={ev.date}>{date.getDate()} {MESES[date.getMonth()]}<span>{date.getFullYear()}</span></time>}</p>
                        <div><h3 className="s-filas__nombre">{ev.title}</h3>{ev.location && <p className="s-filas__dato">{ev.location}</p>}</div>
                        <button type="button" onClick={() => abrirDetalle(ev)} aria-label={`Ver detalles: ${ev.title}`} className="s-texto-boton focus-ring">Ver detalles</button>
                      </BroteItem>
                    );
                  })}
                </BroteLista>
                {pasadosVisibles.length < pastEvents.length && <button type="button" onClick={() => setTodosLosPasados(true)} className="s-texto-boton s-mas focus-ring">Ver los {pastEvents.length} eventos pasados</button>}
              </div>
            </div>
          </section>
        )}

        {/* Preguntas: la sección entera existe solo si hay alguna. */}
        {faqs.length > 0 && (
          <section aria-label="Preguntas frecuentes" className="s-sec">
            <div className="s-ancho s-malla">
              <Brote className="s-ev-lado">
                <Palabras as="h2" className="s-h2" texto="Preguntas frecuentes" />
                <p className="s-nota">Todo lo que necesitas saber antes de asistir a nuestros eventos.</p>
              </Brote>
              <Brote className="s-ev-cuerpo s-ev-preguntas">
                {faqs.map(faq => <Plegable key={faq.ID} titulo={faq.question}><p className="s-texto">{faq.answer}</p></Plegable>)}
              </Brote>
            </div>
          </section>
        )}
      </div>

      <WindowStack
        items={[...upcomingEvents, ...pastEvents].map(event => ({ ...event, key: event.ID, image: fotoDe(event) }))}
        openKey={detailsEvent} onChange={setDetailsEvent} height="min(80svh, 640px)" photoBackdrop animated neighborTitles
        renderContent={event => <Detalle ev={event} past={Boolean(event.date && event.date < todayStr)}
          onRsvp={event => { setDetailsEvent(null); setRsvpEvent(event); }}
          onCancelRsvp={event => { setDetailsEvent(null); setCancelEvent(event); }} />}
      />

      <WindowStack
        items={hoja} openKey={hoja[0]?.key ?? null} onChange={cerrarHoja} height="auto"
        renderContent={() => rsvpEvent
          ? <Inscripcion key={rsvpEvent.ID} event={rsvpEvent} onClose={cerrarHoja} />
          : cancelEvent ? <Cancelacion key={cancelEvent.ID} event={cancelEvent} onClose={cerrarHoja} onCancelled={reloadEvents} /> : null}
      />
    </main>
  );
}
