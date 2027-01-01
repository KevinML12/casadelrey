// ============================================================
//  Voluntariado — cada departamento en la página, con sus dos fotos.
//
//  La foto abre la página. Debajo, dos preguntas para quien no sabe cuál
//  elegir; luego la escena general («¿Dónde quieres servir?») junto al
//  índice de departamentos, y cada departamento con su texto y sus DOS
//  fotos a la vista: nada se esconde detrás de una ventana. Al final, la
//  solicitud, en la página misma.
//
//  Todas las fotos salen de «Fotos del sitio»: hero_voluntariado,
//  voluntariado_seccion y, por departamento, voluntariado_<valor> y
//  voluntariado_<valor>_2. Los archivos locales solo respaldan al espacio
//  que el equipo aún no llenó.
// ============================================================
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Apertura from '../../components/ui/Apertura';
import PhotoImage from '../../components/ui/PhotoImage';
import { Humo } from '../../components/ui/Foto';
import { useMarco } from '../../lib/formas';
import Brote, { BroteLista, BroteItem, Pieza, Palabras, Iman, Crece, Deriva } from '../../components/ui/Brote';
import { Campo, Opciones, Plegable, Aviso } from '../../components/ui/Campo';
import CollectionStatus from '../../components/ui/CollectionStatus';
import apiClient from '../../lib/apiClient';
import { useApi } from '../../lib/feed';
import { useVolunteerAreasResource } from '../../lib/volunteerAreas';
import { VOLUNTEER_BACKGROUNDS } from '../../lib/volunteerBackgrounds';
import { useVida, repartir } from '../../lib/vida';
import '../../styles/sitio-voluntariado.css';

// Tomas amplias reales; el administrador las reemplaza en Fotos del sitio.
const RESPALDO_APERTURA = '/images/backgrounds/comunidad-templo.webp';
const RESPALDO_GENERAL = '/images/backgrounds/congregacion.webp';

// "Elige por mí" pero con un nombre que se lee bien en un formulario --
// no es que no importe el departamento, es que el POSTULANTE no tiene
// preferencia y delega la decision en el equipo. Valor real que llega
// al backend en vez de un department vacio/ambiguo.
const NO_PREFERENCE = 'sin_preferencia';
const NO_PREFERENCE_LABEL = 'Sin preferencia — que me recomienden';
const NO_PREFERENCE_WHY = 'Nuestro equipo va a revisar tus talentos e intereses para recomendarte el área donde más puedas servir y crecer.';

// Todos los departamentos de la API participan, en su orden de
// publicación; los nuevos no requieren una clasificación local.

// Cada entrada tenía además un campo `icon` ('mic', 'heart', 'book'…)
// que NADIE leía: el sitio público no dibuja pictogramas por decisión
// del dueño, así que eran nombres de glifos guardados por si acaso. Se
// borran para que nadie los "reconecte" pensando que faltaba renderizar
// algo.
const QUIZ_QUESTIONS = [
  {
    q: '¿Qué te describe mejor?',
    options: [
      { label: 'Me encanta la música y el arte', tags: ['musica'] },
      { label: 'Disfruto servir y atender personas', tags: ['personas'] },
      { label: 'Amo trabajar con niños', tags: ['ninos'] },
      { label: 'Se me da la tecnología', tags: ['tecnologia'] },
      { label: 'Prefiero orar y organizar', tags: ['oracion', 'organizacion'] },
    ],
  },
  {
    q: '¿Prefieres estar al frente o dar soporte detrás de cámara?',
    options: [
      { label: 'Al frente, visible', tags: ['frente'] },
      { label: 'Detrás, dando soporte', tags: ['apoyo'] },
      { label: 'Cualquiera de los dos', tags: [] },
    ],
  },
];

// Puntúa cada departamento contra lo que respondió el visitante y
// devuelve TODOS los que empatan en el puntaje más alto (un array, no
// uno solo).
//
// Por qué así, tras encontrar tres defectos en la versión anterior:
//
// 1. El interés pesa el doble que la visibilidad. La pregunta 1 es de
//    vocación ("me encanta la música", "amo trabajar con niños") y la 2
//    es una preferencia de estilo. Cuando pesaban igual, "amo trabajar
//    con niños" + "detrás, dando soporte" empataba a Maestros de Niños
//    con Servidores y ganaba Servidores por ir antes en el array: la
//    página le respondía al visitante lo contrario de lo que dijo.
// 2. Devuelve el empate completo en vez del primero del array. Un quiz
//    de dos preguntas NO puede distinguir Alabanza de Danza (misma
//    música, ambos al frente); fingir que sí volvía inalcanzables a
//    Danza, Pancartas, Multimedia y Logística -- 4 de 10 departamentos
//    que ningún camino podía recomendar. Mostrar los dos es más honesto
//    que inventar una precisión que las preguntas no dan.
// 3. Puntaje 0 devuelve lista vacía. Antes `score > bestScore` con
//    bestScore = -1 hacía que el PRIMER departamento ganara aunque no
//    coincidiera en nada (p.ej. si todas las áreas son nuevas y no
//    tienen tags). Vacío deja que el resultado caiga en la salida "sin
//    preferencia" que la página ya tenía escrita.
const PESO_INTERES = 2;
const PESO_VISIBILIDAD = 1;

function bestMatches(areas, selectedTags) {
  let bestScore = 0;
  let best = [];
  for (const a of areas) {
    const interes = a.interests || []; const visibilidad = a.visibility || [];
    const score =
      interes.filter(t => selectedTags.includes(t)).length * PESO_INTERES +
      visibilidad.filter(t => selectedTags.includes(t)).length * PESO_VISIBILIDAD;
    if (score === 0) continue;
    if (score > bestScore) { bestScore = score; best = [a]; }
    else if (score === bestScore) best.push(a);
  }
  return best;
}

// Lleva a un punto de la página y deja ahí el foco, para que el teclado y
// el lector de pantalla sigan desde donde se llegó. `foco` es el elemento
// que recibe el foco (un título con tabIndex -1); si no se da, el destino.
function irA(destinoId, focoId = destinoId) {
  const destino = document.getElementById(destinoId);
  if (!destino) return;
  const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  destino.scrollIntoView({ behavior: quieto ? 'auto' : 'smooth', block: 'start' });
  document.getElementById(focoId)?.focus({ preventScroll: true });
}

// Una foto de departamento. Es el marco de ui/Foto.jsx, pero con el
// respaldo propio del departamento: si la foto del panel falla, queda la
// escena local de ESE departamento y no una genérica. La imagen se funde
// al llegar (misma marca `data-foto-lista` que el resto del sitio).
function FotoArea({ src, respaldo = RESPALDO_GENERAL, alt = '', sizes, rotulo }) {
  const { marco, lista, forma } = useMarco(src || respaldo);
  return <figure ref={marco} className="s-foto" data-foto-lista={lista || undefined} data-forma={forma}>
    <PhotoImage src={src || respaldo} fallbackSrc={respaldo} alt={alt} sizes={sizes} className="s-foto__img" />
    {rotulo && <Humo src={src || respaldo} className="s-humo--destacado">{rotulo}</Humo>}
  </figure>;
}

// ── Dos preguntas ───────────────────────────────────────────────────
// Para quien no sabe cuál departamento elegir: dos preguntas y la página
// dice cuál (o cuáles) le quedan. Vive en la página, no en una ventana.
function DosPreguntas({ areas, onVer, onAplicar }) {
  const [step, setStep] = useState(0); // 0,1 = preguntas; 'result' = resultado
  // Una entrada POR PREGUNTA, no un array plano acumulado. Con el
  // acumulado, «Pregunta anterior» dejaba pegados los tags de la
  // respuesta vieja: volver y contestar distinto puntuaba por las dos
  // cosas a la vez, incluida la que el visitante acababa de descartar.
  const [answers, setAnswers] = useState([]);
  const cuerpo = useRef(null);
  // El resultado se calcula al pintar, no se guarda: si los departamentos
  // llegan después de contestar, la recomendación los toma en cuenta.
  const results = step === 'result' ? bestMatches(areas, answers.flat()) : [];

  const answer = (optionTags) => {
    const next = answers.slice(0, step);
    next[step] = optionTags;
    setAnswers(next);
    setStep(step < QUIZ_QUESTIONS.length - 1 ? step + 1 : 'result');
    // El botón tocado desaparece con su pregunta: el foco pasa al bloque.
    cuerpo.current?.focus({ preventScroll: true });
  };

  const restart = () => { setStep(0); setAnswers([]); cuerpo.current?.focus({ preventScroll: true }); };

  let contenido;
  if (step === 'result') {
    // Empate real: dos preguntas no distinguen Alabanza de Danza, ni
    // Técnicos de Multimedia. Se muestran los dos (o tres) en vez de
    // elegir uno al azar disfrazado de recomendación.
    if (results.length > 1) {
      const titulos = results.map(r => r.title);
      const juntos = `${titulos.slice(0, -1).join(', ')} o ${titulos[titulos.length - 1]}`;
      contenido = <>
        <p className="s-nota">Según tus respuestas</p>
        <h3 className="s-vol-quiz__pregunta">{juntos}</h3>
        <p className="s-texto">Con dos preguntas no hay cómo separarlos: encajas igual de bien en cualquiera. Mira lo que hace cada uno y elige.</p>
        <ul className="s-filas s-filas--sin-fecha s-vol-quiz__empate">
          {results.map(r => (
            <li key={r.value}>
              <div>
                <p className="s-filas__nombre">{r.title}</p>
                {r.why && <p className="s-filas__dato">{r.why}</p>}
              </div>
              <div className="s-botones">
                <button type="button" onClick={() => onAplicar(r.value)} aria-label={`Aplicar a ${r.title}`} className="s-cap s-cap--chica focus-ring">Aplicar</button>
                <button type="button" onClick={() => onVer(r.value)} aria-label={`Ver detalle de ${r.title}`} className="s-texto-boton focus-ring">Ver detalle</button>
              </div>
            </li>
          ))}
        </ul>
        <button type="button" onClick={restart} className="s-texto-boton s-texto-boton--tinta focus-ring">Volver a intentar</button>
      </>;
    } else {
      // results vacío = ninguna coincidencia (p.ej. departamentos nuevos
      // que todavía no tienen tags). Cae en la misma salida "sin
      // preferencia" que ya usa la apertura, en vez de recomendar el
      // primero de la lista como si fuera un resultado.
      const result = results[0] || null;
      contenido = <>
        {/* "Según tus respuestas" en vez de "Tu lugar ideal es": nombra de
            dónde sale el resultado. */}
        <p className="s-nota">Según tus respuestas</p>
        <h3 className="s-vol-quiz__pregunta">{result ? result.title : 'Cualquier departamento'}</h3>
        <p className="s-texto">{result ? result.why : NO_PREFERENCE_WHY}</p>
        <div className="s-botones s-vol-quiz__acciones">
          <button type="button" onClick={() => onAplicar(result?.value || '')} className="s-cap focus-ring">Aplicar a {result ? result.title : 'este departamento'}</button>
          {result && <button type="button" onClick={() => onVer(result.value)} className="s-texto-boton focus-ring">Ver detalle primero</button>}
          <button type="button" onClick={restart} className="s-texto-boton s-texto-boton--tinta focus-ring">Volver a intentar</button>
        </div>
      </>;
    }
  } else {
    const question = QUIZ_QUESTIONS[step];
    contenido = <>
      <p className="s-nota">Pregunta {step + 1} de {QUIZ_QUESTIONS.length}</p>
      <h3 className="s-vol-quiz__pregunta">{question.q}</h3>
      <div className="s-opciones__lista">
        {question.options.map(opt => (
          <button key={opt.label} type="button" onClick={() => answer(opt.tags)} className="s-elige focus-ring">{opt.label}</button>
        ))}
      </div>
      {step > 0 && <button type="button" onClick={() => { setStep(step - 1); cuerpo.current?.focus({ preventScroll: true }); }} className="s-texto-boton s-texto-boton--tinta focus-ring s-vol-quiz__atras">Pregunta anterior</button>}
    </>;
  }

  return <section id="dos-preguntas" aria-labelledby="dos-preguntas-titulo" className="s-ancho">
    <div className="s-malla s-vol-quiz">
      <Brote className="s-vol-quiz__titulo">
        <h2 id="dos-preguntas-titulo" tabIndex={-1} className="s-h3">Dos preguntas y te decimos dónde</h2>
        <p className="s-nota">Para quien todavía no sabe cuál elegir.</p>
      </Brote>
      <Brote delay={0.08} className="s-vol-quiz__cuerpo">
        <div ref={cuerpo} tabIndex={-1} role="group" aria-labelledby="dos-preguntas-titulo" aria-live="polite" className="s-vol-quiz__paso">{contenido}</div>
      </Brote>
    </div>
  </section>;
}

// ── Un departamento ─────────────────────────────────────────────────
// Sus dos fotos (la segunda montada sobre la primera) y su texto al lado.
// Cuatro composiciones que se alternan: ningún departamento repite la del
// anterior. Si falta la segunda foto, el departamento se compone con una.
const FORMAS = ['a', 'b', 'c', 'd'];
const LLEGA = { a: ['izquierda', 'abajo'], b: ['derecha', 'izquierda'], c: ['abajo', 'arriba'], d: ['derecha', 'abajo'] };

function Departamento({ area, index, onAplicar }) {
  const forma = FORMAS[index % FORMAS.length];
  const [principal, segunda] = LLEGA[forma];
  return <li id={`departamento-${area.value}`} className={`s-malla s-vol-depto s-vol-depto--${forma}`}>
    <div className={`s-vol-depto__fotos ${area.second ? 's-vol-depto__fotos--dos' : ''}`}>
      <Pieza fuerza={12} desde={principal}>
        <FotoArea src={area.photo} respaldo={area.respaldo} alt={area.title} sizes="(max-width: 720px) 90vw, 640px" />
      </Pieza>
      {area.second && <Pieza fuerza={34} delay={0.25} desde={segunda} className="s-montada s-vol-depto__segunda">
        <FotoArea src={area.second} respaldo={area.respaldo} alt="" sizes="(max-width: 720px) 42vw, 260px" />
      </Pieza>}
    </div>
    <Brote className="s-vol-depto__texto">
      <Palabras as="h3" id={`departamento-${area.value}-titulo`} tabIndex={-1} className="s-h2" texto={area.title} />
      {area.desc && <p className="s-vol-depto__desc">{area.desc}</p>}
      {area.why && <p className="s-texto">{area.why}</p>}
      {area.testimonial && <blockquote className="s-cita">
        <p>«{area.testimonial}»</p>
        {area.testimonialAuthor && <footer className="s-nota">{area.testimonialAuthor}</footer>}
      </blockquote>}
      <div className="s-botones">
        <button type="button" onClick={() => onAplicar(area.value)} className="s-cap s-cap--linea focus-ring">Aplicar a {area.title}</button>
      </div>
    </Brote>
  </li>;
}

// ── La solicitud ────────────────────────────────────────────────────
// En la página, sin ventana. A un lado, la foto del departamento elegido
// con su porqué sobre el humo; al otro, los datos. Enviar no dispara el
// POST directo: primero se confirma con el departamento y su porqué a la
// vista (la «doble verificación» que se pidió).
function Solicitud({ areas, department, onDepartment, fotoGeneral }) {
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [paso, setPaso] = useState('datos'); // 'datos' | 'confirmar' | 'hecho'
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const titulo = useRef(null);
  const area = areas.find(a => a.value === department);
  const elegido = area ? area.value : NO_PREFERENCE;
  const nombre = area ? area.title : NO_PREFERENCE_LABEL;
  const porque = area ? (area.why || area.desc) : NO_PREFERENCE_WHY;

  const set = (k) => (e) => setForm(p => ({ ...p, [k]: e.target.value }));
  // Al cambiar de paso el botón que se tocó desaparece: el foco pasa al
  // título del paso nuevo (o al de la sección, al volver a los datos).
  // Se compara con el paso anterior (y no con «ya montado») para que al
  // abrir la página el foco no se mueva: ni siquiera cuando React repite
  // el efecto en desarrollo.
  const previo = useRef(paso);
  useEffect(() => {
    if (previo.current === paso) return;
    previo.current = paso;
    (titulo.current || document.getElementById('volunteer-form-title'))?.focus({ preventScroll: true });
  }, [paso]);

  const reviewSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) {
      setError('Nombre y correo son requeridos');
      return;
    }
    setError('');
    setPaso('confirmar');
  };

  const confirmSubmit = async () => {
    setSubmitting(true);
    setError('');
    try {
      await apiClient.post('/volunteer/register', { ...form, department: elegido });
      setPaso('hecho');
    } catch (err) {
      setError(err.response?.data?.error || 'Error al enviar. Intenta de nuevo.');
      setPaso('datos');
    } finally { setSubmitting(false); }
  };

  const otra = () => { setForm({ name: '', email: '', phone: '', message: '' }); setError(''); setPaso('datos'); };

  return <section id="servir" aria-labelledby="volunteer-form-title" className="s-sec s-sec--fin">
    <div className="s-ancho s-malla s-vol-servir">
      <Brote className="s-vol-servir__titulo">
        <h2 id="volunteer-form-title" tabIndex={-1} className="s-h2">Solicitud para servir</h2>
        <p className="s-texto">Déjanos tus datos y el equipo se pondrá en contacto contigo.</p>
      </Brote>
      <div className="s-vol-servir__escena">
        <Pieza fuerza={14} desde="izquierda">
          <FotoArea
            key={elegido}
            src={area ? area.photo : fotoGeneral}
            respaldo={area ? area.respaldo : RESPALDO_GENERAL}
            sizes="(max-width: 720px) 100vw, 460px"
            rotulo={<>
              <h3>{area ? area.title : 'Sin preferencia'}</h3>
              <p>{porque}</p>
            </>}
          />
        </Pieza>
      </div>
      <Brote delay={0.08} className="s-vol-servir__form">
        {paso === 'hecho' ? (
          <div role="status" className="s-junto__hecho">
            <h3 ref={titulo} tabIndex={-1} className="s-h3">¡Inscripción recibida!</h3>
            <p className="s-texto">Nuestro equipo se pondrá en contacto contigo.</p>
            <div className="s-botones"><button type="button" onClick={otra} className="s-cap s-cap--linea focus-ring">Enviar otra solicitud</button></div>
          </div>
        ) : paso === 'confirmar' ? (
          // ── Confirmar antes de enviar, con el porqué a la vista
          <div role="group" aria-labelledby="volunteer-confirm-title" className="s-form">
            <h3 ref={titulo} id="volunteer-confirm-title" tabIndex={-1} className="s-h3">Confirmar aplicación</h3>
            <dl className="s-datos">
              <div><dt>Departamento</dt><dd>{nombre}</dd></div>
              <div><dt>Nombre</dt><dd>{form.name.trim()}</dd></div>
              <div><dt>Correo</dt><dd>{form.email.trim()}</dd></div>
              {form.phone.trim() && <div><dt>Teléfono</dt><dd>{form.phone.trim()}</dd></div>}
            </dl>
            <Aviso tono="nota">{porque}</Aviso>
            <button type="button" onClick={confirmSubmit} disabled={submitting} className="s-cap s-cap--ancha s-cap--grande focus-ring">{submitting ? 'Enviando…' : 'Confirmar y Enviar'}</button>
            <button type="button" onClick={() => setPaso('datos')} disabled={submitting} className="s-texto-boton s-texto-boton--tinta focus-ring">Volver a editar</button>
          </div>
        ) : (
          <form onSubmit={reviewSubmit} aria-label="Solicitud de voluntariado" className="s-form">
            <div className="s-form__par">
              <Campo label="Nombre completo *" name="name" autoComplete="name" value={form.name} onChange={set('name')} placeholder="Ej. Ana Pérez" required />
              <Campo label="Correo electrónico *" name="email" type="email" autoComplete="email" value={form.email} onChange={set('email')} placeholder="ana@ejemplo.com" required />
            </div>
            <Campo label="Teléfono / WhatsApp" name="phone" type="tel" autoComplete="tel" inputMode="tel" value={form.phone} onChange={set('phone')} placeholder="Ej. 5555 1234" />
            {/* Todos los departamentos a la vista y en texto: el que está
                elegido se ve elegido, y cambiarlo es un toque deliberado. */}
            <Opciones
              name="department"
              label="Departamento"
              value={elegido}
              onChange={event => onDepartment(event.target.value)}
              options={[{ value: NO_PREFERENCE, label: NO_PREFERENCE_LABEL }, ...areas.map(a => ({ value: a.value, label: a.title }))]}
            />
            <Plegable titulo="Mensaje (opcional)">
              <Campo as="textarea" rows={3} label="Mensaje" name="message" value={form.message} onChange={set('message')} placeholder="Cuéntanos por qué quieres servir..." />
            </Plegable>
            {error && <Aviso>{error}</Aviso>}
            <button type="submit" className="s-cap s-cap--ancha s-cap--grande focus-ring">Continuar</button>
          </form>
        )}
      </Brote>
    </div>
  </section>;
}

export default function VolunteeringPage() {
  // Departamentos reales desde /volunteer-areas (admin-editable). Una sola
  // llamada a /site-photos; la resolución de foto por departamento es JS
  // plano (no un hook por item) -- 10 useSitePhoto en un .map violaría las
  // reglas de hooks.
  const { areas: liveAreas, loading, error, retry } = useVolunteerAreasResource();
  const [params] = useSearchParams();
  const [department, setDepartment] = useState(NO_PREFERENCE);
  const sitePhotos = useApi('/site-photos') || {};
  // Cada foto sale una sola vez en la página (ver `repartir`). El equipo
  // puede tener la misma foto en varios espacios: la apertura se queda con
  // la suya, después cada departamento con su primera foto, y el que pida
  // una que ya salió recibe su segunda o, si no tiene, otra de la iglesia.
  const vida = useVida(7, [
    'hero_voluntariado', 'voluntariado_seccion',
    ...liveAreas.flatMap(area => [`voluntariado_${area.value}`, `voluntariado_${area.value}_2`]),
  ]);
  const reparto = repartir(vida);
  reparto.aparta(sitePhotos.hero_voluntariado);
  const sectionPhoto = reparto.toma(sitePhotos.voluntariado_seccion) || RESPALDO_GENERAL;
  const primeras = liveAreas.map(area => {
    const respaldo = VOLUNTEER_BACKGROUNDS[area.value] || RESPALDO_GENERAL;
    // La foto local del departamento solo cuando el equipo no le ha subido ninguna.
    const propias = [sitePhotos[`voluntariado_${area.value}`], sitePhotos[`voluntariado_${area.value}_2`]];
    return { ...area, respaldo, photo: (propias.some(Boolean) ? reparto.toma(...propias) : reparto.toma(VOLUNTEER_BACKGROUNDS[area.value])) || respaldo };
  });
  // La segunda foto es opcional: si la que hay ya salió en la página, el
  // departamento va con una sola en vez de llevar una que no es suya.
  const areas = primeras.map(area => {
    const second = sitePhotos[`voluntariado_${area.value}_2`];
    return { ...area, second: reparto.libre(second) ? reparto.toma(second) : '' };
  });
  // Junto a la solicitud, mientras no se elige departamento.
  const fotoSolicitud = reparto.otra() || sectionPhoto;

  // ?departamento=alabanza (desde Nosotros) deja ese departamento elegido
  // y lleva directo a la solicitud.
  const deepLinkArea = liveAreas.find(area => area.value === params.get('departamento'))?.value;
  useEffect(() => {
    if (!deepLinkArea) return;
    setDepartment(deepLinkArea);
    irA('servir', 'volunteer-form-title');
  }, [deepLinkArea]);

  const aplicar = (value) => {
    setDepartment(value || NO_PREFERENCE);
    irA('servir', 'volunteer-form-title');
  };
  const ver = (value) => irA(`departamento-${value}`, `departamento-${value}-titulo`);

  return (
    <main>
      {/* Una sola apertura: dice para qué sirve la página y ofrece los dos
          atajos (las dos preguntas, o aplicar sin elegir). */}
      <Apertura
        foto={sitePhotos.hero_voluntariado}
        respaldo={RESPALDO_APERTURA}
        titulo="Voluntariado"
        bajada="Cada persona tiene algo que aportar. Aquí encuentras el departamento donde lo que sabes hacer sirve a los demás."
      >
        {/* "Dos preguntas y te decimos dónde": son exactamente dos (ver
            QUIZ_QUESTIONS). */}
        <Iman><button type="button" onClick={() => irA('dos-preguntas', 'dos-preguntas-titulo')} className="s-cap s-cap--blanca focus-ring">Dos preguntas y te decimos dónde</button></Iman>
        <Iman><button type="button" onClick={() => aplicar(NO_PREFERENCE)} className="s-cap s-cap--vidrio focus-ring">O aplica sin preferencia</button></Iman>
      </Apertura>

      {/* Las preguntas son fijas, así que la franja está desde el primer
          cuadro: nada empuja la página cuando llegan los departamentos. */}
      <DosPreguntas areas={areas} onVer={ver} onAplicar={aplicar} />

      <section aria-labelledby="volunteer-departments" className="s-vol-donde">
        <div className="s-ancho">
          <div className="s-malla">
            {/* La foto general de voluntariado tiene aquí su lugar propio. */}
            <Crece as="figure" origen="left center" className="s-foto s-escena s-sangra-izq s-vol-donde__escena">
              <Deriva><PhotoImage src={sectionPhoto} fallbackSrc={RESPALDO_GENERAL} alt="" sizes="(max-width: 720px) 100vw, 800px" className="s-foto__img" /></Deriva>
              <Humo src={sectionPhoto}>
                <Palabras as="h2" id="volunteer-departments" className="s-frase" texto="¿Dónde quieres servir?" paso={0.07} />
                <p className="s-vol-donde__nota">Conoce cada departamento y encuentra tu lugar.</p>
              </Humo>
            </Crece>
            {areas.length > 1 && <nav aria-label="Elegir departamento" className="s-vol-donde__indice">
              <BroteLista as="ul" paso={0.05} className="s-vol-indice">
                {areas.map(area => <BroteItem key={area.value}>
                  <a href={`#departamento-${area.value}`} onClick={event => { event.preventDefault(); ver(area.value); }} className="focus-ring">{area.title}</a>
                </BroteItem>)}
              </BroteLista>
            </nav>}
          </div>

          {loading || error
            ? <div className="s-vol-estado"><CollectionStatus loading={loading} label="los departamentos" onRetry={retry} /></div>
            : areas.length === 0
              ? <p className="s-estado s-vol-estado">Sin departamentos publicados aún.</p>
              : <ol aria-label="Departamentos de voluntariado" className="s-vol-lista">
                {areas.map((area, index) => <Departamento key={area.value} area={area} index={index} onAplicar={aplicar} />)}
              </ol>}
        </div>
      </section>

      <Solicitud areas={areas} department={department} onDepartment={setDepartment} fotoGeneral={fotoSolicitud} />
    </main>
  );
}
