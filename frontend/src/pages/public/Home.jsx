import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import { useApi, useApiResource, useSitePhoto, groupAlbums } from '../../lib/feed';
import { bankInfo } from '../../lib/bankInfo';
import { CITA_PASTOR, WILD_YOUTH } from '../../lib/identidad';
import HomeHero from '../../components/sections/HomeHero';
import SocialSection from '../../components/sections/SocialSection';
import Foto, { Humo } from '../../components/ui/Foto';
import PhotoImage from '../../components/ui/PhotoImage';
import SectionStatus from '../../components/ui/SectionStatus';
import Brote, { BroteLista, BroteItem, Tocable, Flota, Pieza, Deriva, Corre } from '../../components/ui/Brote';

// ════════════════════════════════════════════════════════════════════
//  INICIO
//
//  Un collage, no una pila de secciones iguales: texto y fotos comparten
//  la misma malla y ninguna sección repite la forma de la anterior (ver
//  «Distribución» en styles/sitio.css). El cristal ahumado aparece solo
//  donde hay foto detrás.
//
//  Todo lo que se lee aquí lo administra el equipo desde el panel, salvo
//  las frases de lib/identidad.js, que son de sus redes. Las fotos sueltas
//  del collage salen de «Fotos del sitio» y se barajan cada día: la página
//  de mañana no es la de hoy.
// ════════════════════════════════════════════════════════════════════

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const LOCALES = ['comunidad-templo', 'vol-alabanza', 'congregacion', 'vol-servidores', 'vol-danza', 'vol-oracion', 'vol-ninos', 'vol-protocolo', 'vol-multimedia', 'vol-pancartas', 'vol-logistica', 'vol-audiovisuales']
  .map(name => `/images/backgrounds/${name}.webp`);
// Fotos que ya tienen su lugar en esta página (o que no son de la vida de
// la iglesia): no entran a la baraja.
const CON_LUGAR = new Set(['about_pastores', 'about_visitanos', 'home_ubicacion', 'hero_oracion', 'home_agenda', 'home_celulas', 'home_mensajes', 'email_fondo']);

const externo = value => {
  try { const url = new URL(value); return ['http:', 'https:'].includes(url.protocol) ? url.href : null; }
  catch { return null; }
};

// Baraja con semilla: el mismo día da la misma mezcla para todos.
function barajar(list, seed) {
  const out = [...list];
  let state = seed >>> 0;
  const azar = () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Las fotos sueltas del collage. Devuelve una función: vida(n) es la
// enésima foto de la mezcla de hoy.
function useVida() {
  const fotos = useApi('/site-photos');
  const [semilla] = useState(() => { const hoy = new Date(); return hoy.getFullYear() * 372 + hoy.getMonth() * 31 + hoy.getDate(); });
  return useMemo(() => {
    const propias = [...new Set(Object.entries(fotos || {}).filter(([key, url]) => url && !CON_LUGAR.has(key)).map(([, url]) => url))];
    const mezcla = barajar(propias.length >= 11 ? propias : [...propias, ...LOCALES], semilla);
    return n => mezcla[n % mezcla.length];
  }, [fotos, semilla]);
}

function useAngosto() {
  const [angosto, setAngosto] = useState(() => window.matchMedia('(max-width: 720px)').matches);
  useEffect(() => {
    const query = window.matchMedia('(max-width: 720px)');
    const onChange = () => setAngosto(query.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);
  return angosto;
}

// ── Mosaico ─────────────────────────────────────────────────────────
// Columnas que empiezan a distinta altura y flotan cada una a su ritmo. El
// título es una pieza más, y va en la columna con menos fotos. Cada foto
// toma una forma distinta (alta, cuadrada, apaisada) y luego se ajusta un
// poco para que las columnas terminen cerca unas de otras: con tres
// categorías o con ocho, el mosaico queda parejo sin quedar alineado.
const FORMAS = [4 / 5, 3 / 4, 1, 4 / 3, 3 / 4, 5 / 4];
const entre = (value, min, max) => Math.min(max, Math.max(min, value));
function Mosaico({ titulo, piezas, children }) {
  const angosto = useAngosto();
  const cuantas = angosto ? 2 : piezas.length % 3 === 1 ? 4 : 3;
  const arriba = angosto ? [0, 0.3] : [0, 0.3, 0.12, 0.42];
  const fuerza = angosto ? [8, 20] : [10, 30, 18, 38];
  const altoTitulo = angosto ? 1.1 : cuantas === 4 ? 0.7 : 0.5;
  const pilas = Array.from({ length: cuantas }, (_, index) => ({ index, items: [] }));
  // La primera foto va a la segunda columna: la del título se queda con menos.
  piezas.forEach((pieza, index) => pilas[(index + 1) % cuantas].items.push({ pieza, forma: FORMAS[index % FORMAS.length] }));
  const fijo = pila => arriba[pila.index] + (pila.index === 0 ? altoTitulo : 0) + 0.05 * pila.items.length;
  const natural = pila => pila.items.reduce((sum, item) => sum + 1 / item.forma, 0);
  const meta = pilas.reduce((sum, pila) => sum + fijo(pila) + natural(pila), 0) / cuantas;
  pilas.forEach(pila => {
    if (!pila.items.length) return;
    const factor = entre((meta - fijo(pila)) / natural(pila), 0.72, 1.4);
    pila.items.forEach(item => { item.forma = entre(item.forma / factor, 0.62, 1.6); });
  });
  return <div className="s-mosaico">
    {pilas.map(pila => <Flota key={pila.index} fuerza={fuerza[pila.index]} className="s-mosaico__col" style={{ paddingTop: `${(arriba[pila.index] * 100 / cuantas).toFixed(2)}%` }}>
      <div className="s-mosaico__pila">
        {pila.index === 0 && <Brote className="s-mosaico__titulo">{titulo}</Brote>}
        {pila.items.map((item, orden) => <Brote key={item.pieza.key} delay={0.05 * (orden + pila.index)}>{children(item.pieza, item.forma)}</Brote>)}
      </div>
    </Flota>)}
  </div>;
}

// ── 1 · Quiénes somos, con los avisos del momento ───────────────────
// Un aviso se lee, no se toca: va como renglón, sin caja ni destino.
function Entrada({ vida }) {
  const settings = useApi('/settings') || {};
  const data = useApi('/announcements');
  const [now] = useState(() => Date.now());
  const avisos = (Array.isArray(data) ? data : [])
    .filter(aviso => !aviso.expires_at || new Date(aviso.expires_at).getTime() > now)
    .slice(0, 2);
  if (!settings.about_intro && avisos.length === 0) return null;
  return <section aria-label="Quiénes somos" className="s-sec">
    <div className="s-ancho s-malla">
      <div className="s-entra__texto">
        {settings.about_intro && <Brote as="p" className="s-entrada">{settings.about_intro}</Brote>}
        {avisos.length > 0 && <BroteLista aria-label="Avisos" className="s-filas s-filas--sin-fecha">
          {avisos.map(aviso => <BroteItem key={aviso.ID}><div>
            <h2 className="s-filas__nombre">{aviso.title}</h2>
            <p className="s-filas__dato line-clamp-3">{aviso.content}</p>
          </div></BroteItem>)}
        </BroteLista>}
      </div>
      <div className="s-entra__fotos">
        <Pieza fuerza={12}><Foto src={vida(0)} sizes="(max-width: 720px) 70vw, 360px" /></Pieza>
        <Pieza fuerza={38} delay={0.12} className="s-montada s-entra__chica"><Foto src={vida(1)} sizes="(max-width: 720px) 44vw, 220px" /></Pieza>
      </div>
    </div>
  </section>;
}

// ── 2 · Células ─────────────────────────────────────────────────────
// La foto del apartado («Fotos del sitio») respalda a la categoría que
// todavía no tiene la suya.
function Celulas() {
  const resource = useApiResource('/cell-categories');
  const photo = useSitePhoto('home_celulas', '');
  const items = (Array.isArray(resource.data) ? resource.data : [])
    .filter(category => category.is_active !== false)
    .map(category => ({ key: category.ID || category.id, title: category.name, age: category.age_group, image: category.image_url || photo }));
  const titulo = <>
    <h2 className="s-h2">Células</h2>
    <p className="s-nota mt-2.5 text-15">Grupos que se reúnen en casas durante la semana.</p>
    <Link to="/celulas" className="s-enlace focus-ring mt-1">Encuentra tu célula</Link>
  </>;
  return <section id="celulas" aria-label="Células de la comunidad" className="s-sec">
    <div className="s-ancho">
      {resource.loading || resource.error || items.length === 0
        ? <><Brote>{titulo}</Brote>{items.length === 0 && !resource.loading && !resource.error
          ? <p className="s-estado">Sin categorías publicadas aún.</p>
          : <SectionStatus resource={resource} label="las categorías de células" />}</>
        : <Mosaico titulo={titulo} piezas={items}>
          {(category, forma) => <Tocable>
            <Link to={`/celulas?tipo=${encodeURIComponent(category.title)}`} className="s-tarjeta focus-ring">
              <Foto src={category.image} style={{ aspectRatio: forma }} sizes="(max-width: 720px) 50vw, 360px" rotulo={<><h3>{category.title}</h3>{category.age && <span>{category.age}</span>}</>} />
            </Link>
          </Tocable>}
        </Mosaico>}
    </div>
  </section>;
}

// ── 3 · Próximos eventos ────────────────────────────────────────────
// El más cercano va en una foto grande (su portada, o la del apartado);
// los que siguen, en renglones.
function Agenda({ vida }) {
  const resource = useApiResource('/events/');
  const photo = useSitePhoto('home_agenda', '');
  const now = new Date(); now.setHours(0, 0, 0, 0);
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const events = (Array.isArray(resource.data) ? resource.data : [])
    .filter(event => event.is_active !== false && (!event.date || event.date >= today))
    .slice(0, 5)
    .map(event => {
      const date = /^\d{4}-\d{2}-\d{2}$/.test(event.date || '') ? new Date(event.date + 'T12:00:00') : null;
      return {
        key: event.ID || event.id, title: event.title, iso: event.date, image: event.cover_image,
        day: date && `${date.getDate()} ${MESES[date.getMonth()]}`, weekday: date && DIAS[date.getDay()],
        long: date && date.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }),
        where: [event.location, event.time].filter(Boolean).join(' · '),
      };
    });
  const [primero, ...resto] = events;
  const listo = !resource.loading && !resource.error;
  return <section id="agenda" aria-label="Agenda de la comunidad" className="s-sec">
    <div className="s-ancho s-malla">
      <Brote className="s-agenda__cab">
        <h2 className="s-h2">Próximos eventos</h2>
        <Flota fuerza={30}><Foto src={primero?.image && photo ? photo : vida(3)} sizes="(max-width: 720px) 42vw, 220px" /></Flota>
      </Brote>
      <Pieza fuerza={14} className="s-agenda__destacado">
        {primero
          ? <Tocable alza={4}><Link to={`/events?id=${primero.key}`} className="s-tarjeta focus-ring">
            <Foto src={primero.image || photo || vida(2)} sizes="(max-width: 720px) 100vw, 440px" claseRotulo="s-humo--destacado" rotulo={<>
                <h3>{primero.title}</h3>
                {(primero.long || primero.where) && <p>{[primero.long, primero.where].filter(Boolean).join(' · ')}</p>}
                <div className="s-botones"><span className="s-cap s-cap--blanca s-cap--chica">Ver evento</span></div>
              </>} />
          </Link></Tocable>
          : <Foto src={photo || vida(2)} sizes="(max-width: 720px) 100vw, 440px" />}
      </Pieza>
      <div className="s-agenda__lista">
        {!listo
          ? <SectionStatus resource={resource} label="los eventos" />
          : events.length === 0
            ? <p className="s-estado">Sin próximos eventos publicados. Mientras publicamos nuevos, ven a conocernos.</p>
            : resto.length > 0 && <BroteLista className="s-filas">
              {resto.map(event => <BroteItem key={event.key}>
                <p className="s-filas__fecha">{event.day && <time dateTime={event.iso}>{event.day}<span>{event.weekday}</span></time>}</p>
                <div><h3 className="s-filas__nombre">{event.title}</h3>{event.where && <p className="s-filas__dato">{event.where}</p>}</div>
                <Link to={`/events?id=${event.key}`} className="s-enlace focus-ring">Ver evento<span className="sr-only">: {event.title}</span></Link>
              </BroteItem>)}
            </BroteLista>}
        <Link to="/events" className="s-enlace s-mas focus-ring">Ver calendario completo</Link>
      </div>
    </div>
  </section>;
}

// ── 4 · Visión ──────────────────────────────────────────────────────
// La visión va sobre una foto de la iglesia que se sale del margen, con el
// humo naciendo de su borde. No lleva cajón de color.
function Vision() {
  const settings = useApi('/settings') || {};
  const photos = useApi('/site-photos') || {};
  if (!settings.about_vision) return null;
  const foto = photos.hero_oracion || photos.hero_nosotros || LOCALES[2];
  return <section aria-label="Nuestra visión" className="s-sec">
    <div className="s-ancho">
      <Brote as="figure" className="s-foto s-escena s-sangra-der">
        <Deriva><PhotoImage src={foto} fallbackSrc={LOCALES[2]} alt="" sizes="100vw" className="s-foto__img" /></Deriva>
        <Humo src={foto}>
          <blockquote className="s-escena__frase">{settings.about_vision}</blockquote>
          <div className="s-escena__pie">
            <Tocable as="span" alza={2} className="inline-flex"><Link to="/about" className="s-cap s-cap--blanca focus-ring">Conoce la iglesia</Link></Tocable>
            <span>Nuestra visión</span>
          </div>
        </Humo>
      </Brote>
    </div>
  </section>;
}

// ── 5 · Pastores ────────────────────────────────────────────────────
// El retrato cruza hacia arriba y se monta sobre la foto de la visión.
function Pastores() {
  const settings = useApi('/settings') || {};
  const photos = useApi('/site-photos') || {};
  const names = settings.about_pastors_names;
  if (!names) return null;
  return <section aria-label="Pastores" className={`s-sec ${settings.about_vision ? 's-pastor--cruza' : ''}`}>
    <div className="s-ancho s-malla">
      <Brote className="s-pastor__texto">
        <h2 className="s-h2">Pastores</h2>
        <h3 className="s-h3">{names}</h3>
        {settings.about_pastors_description && <p className="s-texto">{settings.about_pastors_description}</p>}
        {/* La cita es del pastor Leonel: si el equipo cambia los nombres, se va con él. */}
        {names.includes('Leonel') && <figure className="s-cita">
          <blockquote><b>«{CITA_PASTOR.texto}»</b></blockquote>
          <figcaption className="s-nota">{CITA_PASTOR.autor}</figcaption>
        </figure>}
      </Brote>
      <Pieza fuerza={26} delay={0.08} className="s-montada s-pastor__foto"><Foto src={photos.about_pastores} alt={names} sizes="(max-width: 720px) 58vw, 360px" /></Pieza>
    </div>
  </section>;
}

// ── 6 · Wild Youth ──────────────────────────────────────────────────
function WildYouth({ vida }) {
  return <section aria-label={WILD_YOUTH.nombre} className="s-sec">
    <div className="s-ancho s-malla s-wy">
      <Brote className="s-wy__frase">
        <h2 className="s-frase">{WILD_YOUTH.frase}</h2>
        <p className="s-nota">{WILD_YOUTH.nota}</p>
      </Brote>
      <Pieza fuerza={34} delay={0.06} className="s-wy__alta"><Foto src={vida(4)} sizes="(max-width: 720px) 78vw, 360px" /></Pieza>
      <div className="s-wy__datos">
        <BroteLista className="s-filas s-filas--sin-fecha">
          {WILD_YOUTH.filas.map(fila => <BroteItem key={fila.nombre}><div>
            <h3 className="s-filas__nombre">{fila.nombre}</h3>
            <p className="s-filas__dato">{fila.dato}</p>
          </div></BroteItem>)}
        </BroteLista>
        <a href={WILD_YOUTH.instagram} target="_blank" rel="noopener noreferrer" className="s-enlace s-mas focus-ring">Instagram {WILD_YOUTH.usuario}</a>
      </div>
      <div className="s-wy__media">
        <Pieza fuerza={10}><Foto src={vida(5)} sizes="(max-width: 720px) 82vw, 360px" /></Pieza>
        <Pieza fuerza={40} delay={0.12} className="s-montada s-wy__chica"><Foto src={vida(6)} sizes="(max-width: 720px) 36vw, 170px" /></Pieza>
      </div>
    </div>
  </section>;
}

// ── 7 · Mensajes ────────────────────────────────────────────────────
// Sin títulos de relleno: si no hay publicaciones, se dice. El más reciente
// va en una foto grande; los demás, en renglones.
function Mensajes({ vida }) {
  const resource = useApiResource('/blog/');
  const photo = useSitePhoto('home_mensajes', '');
  const posts = (Array.isArray(resource.data) ? resource.data : []).slice(0, 4).map(post => ({
    key: post.ID || post.id,
    title: post.title,
    excerpt: post.excerpt,
    image: post.cover_image,
    href: post.redirect_url,
    to: post.slug ? `/blog/${post.slug}` : '/blog',
  }));
  const [primero, ...resto] = posts;
  const listo = !resource.loading && !resource.error;
  const tarjeta = primero && <Foto src={primero.image || photo || vida(7)} sizes="(max-width: 720px) 100vw, 540px" claseRotulo="s-humo--destacado" rotulo={<>
      <h3>{primero.title}</h3>
      {primero.excerpt && <p className="line-clamp-2">{primero.excerpt}</p>}
      <div className="s-botones"><span className="s-cap s-cap--blanca s-cap--chica">Leer mensaje</span></div>
    </>} />;
  return <section id="mensajes" aria-label="Mensajes de la comunidad" className="s-sec">
    <div className="s-ancho s-malla">
      <Brote as="h2" className="s-h2 s-mensajes__titulo">Mensajes</Brote>
      <div className="s-mensajes__destacado">
        <Pieza fuerza={14}>
          {primero
            ? <Tocable alza={4}>{primero.href
              ? <a href={primero.href} target="_blank" rel="noopener noreferrer" className="s-tarjeta focus-ring">{tarjeta}</a>
              : <Link to={primero.to} className="s-tarjeta focus-ring">{tarjeta}</Link>}</Tocable>
            : <Foto src={photo || vida(7)} sizes="(max-width: 720px) 100vw, 540px" />}
        </Pieza>
        <Pieza fuerza={36} delay={0.12} className="s-montada s-mensajes__chica"><Foto src={primero?.image && photo ? photo : vida(8)} sizes="180px" /></Pieza>
      </div>
      <div className="s-mensajes__lista">
        {!listo
          ? <SectionStatus resource={resource} label="los mensajes" />
          : posts.length === 0
            ? <p className="s-estado">Sin mensajes publicados aún.</p>
            : resto.length > 0 && <BroteLista className="s-filas s-filas--sin-fecha">
              {resto.map(post => <BroteItem key={post.key}>
                <div><h3 className="s-filas__nombre">{post.title}</h3>{post.excerpt && <p className="s-filas__dato line-clamp-2">{post.excerpt}</p>}</div>
                {post.href
                  ? <a href={post.href} target="_blank" rel="noopener noreferrer" className="s-enlace focus-ring">Leer mensaje<span className="sr-only">: {post.title}</span></a>
                  : <Link to={post.to} className="s-enlace focus-ring">Leer mensaje<span className="sr-only">: {post.title}</span></Link>}
              </BroteItem>)}
            </BroteLista>}
        <Link to="/blog" className="s-enlace s-mas focus-ring">Ver todas las enseñanzas</Link>
      </div>
    </div>
  </section>;
}

// ── 8 · Galería ─────────────────────────────────────────────────────
function Galeria() {
  // Mismo GET cacheado que usa la página de la galería.
  const resource = useApiResource('/gallery/?limit=200');
  const photos = resource.data?.data || resource.data;
  const albums = Object.entries(Array.isArray(photos) && photos.length > 0 ? groupAlbums(photos) : {}).slice(0, 4);
  return <section id="galeria-preview" aria-label="Álbumes de la comunidad" className="s-sec">
    <div className="s-ancho">
      <Brote className="s-cab">
        <h2 className="s-h2">Galería</h2>
        <Link to="/gallery" className="s-enlace focus-ring">Explorar galería</Link>
      </Brote>
      {resource.loading || resource.error
        ? <SectionStatus resource={resource} label="los álbumes" />
        : albums.length === 0
          ? <p className="s-estado">Sin álbumes publicados aún.</p>
          : <Corre><BroteLista className="s-tira">
            {albums.map(([title, list]) => <BroteItem key={title}><Tocable>
              <Link to={`/gallery?album=${encodeURIComponent(title)}`} className="s-tarjeta focus-ring">
                <Foto src={list[0].thumbnail_url || list[0].url} sizes="(max-width: 720px) 76vw, 400px" rotulo={<><h3>{title}</h3><span>{list.length === 1 ? '1 foto' : `${list.length} fotos`}</span></>} />
              </Link>
            </Tocable></BroteItem>)}
          </BroteLista></Corre>}
    </div>
  </section>;
}

// ── 10 · Visítanos ──────────────────────────────────────────────────
function Visitanos() {
  const resource = useApiResource('/settings');
  const settings = resource.data || {};
  const photos = useApi('/site-photos') || {};
  const { whatsapp } = bankInfo(settings);
  const map = externo(settings.about_map_url);
  const podcast = externo(settings.about_podcast_url);
  const schedule = [settings.about_podcast_title, settings.about_podcast_schedule].filter(Boolean).join(' · ');
  const foto = photos.home_ubicacion || photos.about_visitanos || photos.about_comunidad || LOCALES[0];
  if (!resource.loading && !resource.error && !settings.about_address && !settings.about_podcast_schedule) return null;
  return <section id="ubicacion" aria-label="Visítanos y escucha" className="s-sec s-sec--fin">
    <div className="s-ancho s-malla">
      <Brote className="s-visita__texto s-lado">
        <h2 className="s-h2">Visítanos</h2>
        {settings.about_podcast_schedule && <p className="s-nota">{schedule}</p>}
        {podcast && <p><a href={podcast} target="_blank" rel="noopener noreferrer" className="s-enlace focus-ring">Escuchar podcast</a></p>}
        <p><Link to="/conectate" className="s-enlace focus-ring">¿Primera vez? Conéctate</Link></p>
      </Brote>
      <div className="s-visita__escena">
        {resource.loading || resource.error
          ? <SectionStatus resource={resource} label="la información de visita" />
          : settings.about_address && <Brote as="figure" className="s-foto s-escena s-sangra-izq" delay={0.06}>
            <Deriva><PhotoImage src={foto} fallbackSrc={LOCALES[0]} alt="" sizes="(max-width: 720px) 100vw, 800px" className="s-foto__img" /></Deriva>
            <Humo src={foto}><div className="s-fila">
              <p className="s-escena__dir">{settings.about_address}</p>
              <div className="s-botones shrink-0">
                {map && <Tocable as="span" alza={2} className="inline-flex"><a href={map} target="_blank" rel="noopener noreferrer" className="s-cap s-cap--blanca focus-ring">Cómo llegar</a></Tocable>}
                {whatsapp && <Tocable as="span" alza={2} className="inline-flex"><a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer" className="s-cap s-cap--vidrio focus-ring">WhatsApp</a></Tocable>}
              </div>
            </div></Humo>
          </Brote>}
      </div>
    </div>
  </section>;
}

export default function Home() {
  const vida = useVida();
  return (
    <main className="w-full">
      <HomeHero />
      <Entrada vida={vida} />
      <Celulas />
      <Agenda vida={vida} />
      <Vision />
      <Pastores />
      <WildYouth vida={vida} />
      <Mensajes vida={vida} />
      <Galeria />
      <SocialSection fotos={[vida(9), vida(10)]} />
      <Visitanos />
    </main>
  );
}
