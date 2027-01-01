import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useApi } from "../../lib/feed";
import { LEMA, titular } from "../../lib/identidad";
import { RESORTE, CURVA_TELON } from "../../lib/motion";
import CrossfadePhoto from "../ui/CrossfadePhoto";
import { Iman, Palabras } from "../ui/Brote";

const FALLBACK = "/images/bg-hero.jpg";
const brand = {
  key: "brand",
  type: "hero",
  title: "Casa del Rey",
  media: FALLBACK,
  ctaText: "Conéctate",
  ctaUrl: "/conectate",
};
const eventDate = (date) =>
  new Date(date + "T12:00:00").toLocaleDateString("es-ES", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
const externo = (value) => {
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
};

// Portada: la foto a sangre y, naciendo de su borde inferior, el humo de
// cristal con el titular, la frase y las cápsulas. Sin caja y sin velo
// sobre la foto. El equipo administra cada portada; cambiarla no mueve la
// cámara ni avanza sola mientras alguien lee.
export default function HomeHero() {
  const heroes = useApi("/hero/active");
  const events = useApi("/events/");
  const settings = useApi("/settings") || {};
  const reduced = useReducedMotion();
  // Profundidad con el scroll: mientras la portada sale, la foto baja más
  // despacio que la página y el texto se adelanta y se desvanece.
  const portada = useRef(null);
  const { scrollYProgress } = useScroll({
    target: portada,
    offset: ["start start", "end start"],
  });
  const fotoY = useTransform(scrollYProgress, [0, 1], ["0%", "20%"]);
  const textoY = useTransform(scrollYProgress, [0, 1], [0, -90]);
  const textoOpacidad = useTransform(scrollYProgress, [0, 0.62], [1, 0]);
  const [selected, setSelected] = useState(null);
  const [shown, setShown] = useState(null);
  const [failedVideos, setFailedVideos] = useState({});
  const [readyVideo, setReadyVideo] = useState(null);
  const slides = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const sorted = (Array.isArray(events) ? events : [])
      .filter(
        (event) =>
          event.is_active !== false &&
          /^\d{4}-\d{2}-\d{2}$/.test(event.date || ""),
      )
      .sort((a, b) => a.date.localeCompare(b.date));
    const upcoming = sorted.filter(
      (event) => new Date(event.date + "T12:00:00") >= today,
    );
    const published = (Array.isArray(heroes) ? heroes : heroes ? [heroes] : [])
      .filter((hero) => hero.title_line_1)
      .map((hero, index) => ({
        key: `hero-${hero.ID || hero.id || index}`,
        type: "hero",
        title: hero.title_line_1,
        secondLine: hero.title_line_2,
        label: (hero.label_top || "").replace(/^●\s*/, ""),
        subtitle: hero.subtitle,
        schedule: [hero.schedule_text, hero.verse_reference]
          .filter(Boolean)
          .join(" · "),
        media: hero.background_image_url || hero.fallback_image_url || FALLBACK,
        poster: hero.fallback_image_url || FALLBACK,
        ctaText: hero.cta_primary_text,
        ctaUrl: hero.cta_primary_url,
      }));
    const pool = upcoming.length
      ? upcoming.slice(0, 3)
      : sorted.slice(-2).reverse();
    for (const event of pool)
      published.push({
        key: `event-${event.ID || event.id}`,
        type: "event",
        title: event.title,
        label: upcoming.length ? "Próximo evento" : "Evento reciente",
        subtitle: event.description,
        schedule: [eventDate(event.date), event.time, event.location]
          .filter(Boolean)
          .join(" · "),
        media: event.cover_image || FALLBACK,
        ctaText: upcoming.length ? "Reservar mi lugar" : "Ver evento",
        ctaUrl: `/events?id=${event.ID || event.id}`,
      });
    return published.length ? published : [brand];
  }, [heroes, events]);
  const requestedIndex = Math.max(
    0,
    slides.findIndex((slide) => slide.key === selected),
  );
  const currentIndex = Math.max(
    0,
    slides.findIndex((slide) => slide.key === shown),
  );
  const requested = slides[requestedIndex];
  const current = slides[currentIndex];
  const video =
    /\.mp4(?:[?#]|$)/i.test(requested.media) &&
    !failedVideos[requested.media] &&
    !reduced;
  const photograph = /\.mp4(?:[?#]|$)/i.test(requested.media)
    ? requested.poster || FALLBACK
    : requested.media;
  const go = (direction) =>
    setSelected(
      slides[(requestedIndex + direction + slides.length) % slides.length].key,
    );
  const neighbour = (direction) =>
    titular(
      slides[(currentIndex + direction + slides.length) % slides.length].title,
    );
  const title = [current.title, current.secondLine]
    .filter(Boolean)
    .map(titular)
    .join(" ");
  // La frase de la portada es la que el equipo escribió; si la dejó vacía,
  // la que la iglesia usa para presentarse en sus redes.
  const subtitle = current.subtitle || (current.type === "hero" ? LEMA : "");
  // Lo que antes iba encima del titular («Próximo evento») ahora acompaña a
  // la fecha: nada se antepone al titular.
  const detail = [current.type === "event" ? current.label : "", current.schedule]
    .filter(Boolean)
    .join(" · ");
  const ctaUrl = /^https?:\/\//i.test(current.ctaUrl || "")
    ? current.ctaUrl
    : current.ctaUrl?.startsWith("/")
      ? current.ctaUrl
      : "/conectate";
  const map = current.type === "hero" ? externo(settings.about_map_url) : null;

  // Llegada: sube y se asienta. `turno` escalona las piezas de la portada.
  const llega = (turno) =>
    reduced
      ? {}
      : {
          initial: { opacity: 0, y: 22 },
          animate: { opacity: 1, y: 0 },
          transition: { ...RESORTE, delay: 0.28 + turno * 0.1 },
        };
  // Los botones saltan a su sitio, uno tras otro.
  const salta = (turno) =>
    reduced
      ? {}
      : {
          initial: { opacity: 0, scale: 0.72, y: 14 },
          animate: { opacity: 1, scale: 1, y: 0 },
          transition: {
            type: "spring",
            stiffness: 260,
            damping: 17,
            delay: 0.55 + turno * 0.11,
          },
        };

  return (
    <section
      ref={portada}
      id="inicio"
      aria-label="Presentación de la iglesia"
      className="s-portada"
    >
      {/* El recorte va en un marco quieto: ni la foto mientras se asienta
          ni el margen del desenfoque cuentan como ancho de la portada. */}
      <div className="absolute inset-0 overflow-hidden">
      <motion.div
        className="absolute inset-0"
        style={reduced ? undefined : { y: fotoY }}
      >
      <motion.div
        className="absolute inset-0"
        initial={reduced ? false : { scale: 1.2 }}
        animate={{ scale: 1 }}
        transition={{ duration: reduced ? 0 : 2.6, ease: CURVA_TELON }}
      >
        <CrossfadePhoto
          src={photograph}
          fallbackSrc={FALLBACK}
          sceneKey={requested.key}
          priority
          onReady={() => {
            if (!video) setShown(requested.key);
          }}
        />
        {/* El humo de la portada: la misma escena otra vez, desenfocada y
            fundida hacia arriba (ver «Humo» en ui/Foto.jsx). Con video no
            hay copia: queda solo la sombra. */}
        {!video && (
          <CrossfadePhoto
            src={photograph}
            fallbackSrc={FALLBACK}
            sceneKey={requested.key}
            className="s-portada__eco"
            sizes="640px"
          />
        )}
        {video && (
          <video
            key={requested.media}
            src={requested.media}
            poster={requested.poster || FALLBACK}
            autoPlay
            loop
            muted
            playsInline
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover transition-opacity duration-200 motion-reduce:transition-none"
            style={{ opacity: readyVideo === requested.key ? 1 : 0 }}
            onLoadedData={() => {
              setReadyVideo(requested.key);
              setShown(requested.key);
            }}
            onError={() => {
              setFailedVideos((values) => ({
                ...values,
                [requested.media]: true,
              }));
              setShown(requested.key);
            }}
          />
        )}
      </motion.div>
      </motion.div>
      </div>
      <div className="s-portada__sombra" aria-hidden="true" />
      <motion.div
        className="s-humo s-portada__humo"
        style={reduced ? undefined : { y: textoY, opacity: textoOpacidad }}
      >
        <div
          role="region"
          aria-roledescription="carrusel"
          aria-label="Portadas de inicio"
          className="s-ancho"
          onKeyDown={(event) => {
            if (
              event.target.closest("a,input,select,textarea") ||
              event.defaultPrevented ||
              slides.length < 2
            )
              return;
            if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
              event.preventDefault();
              go(event.key === "ArrowRight" ? 1 : -1);
            }
          }}
        >
          <div key={current.key} className="s-fila">
            <div className="min-w-0">
              <Palabras
                as="h1"
                alVer={false}
                delay={0.12}
                paso={0.075}
                className={`s-h1 ${title.length > 40 ? "s-h1--larga" : ""}`}
                texto={title}
              />
              {subtitle && (
                <motion.p {...llega(1)} className="s-portada__sub line-clamp-3">
                  {subtitle}
                </motion.p>
              )}
              {detail && (
                <motion.p {...llega(2)} className="s-portada__dato">
                  {detail}
                </motion.p>
              )}
            </div>
            {(current.ctaText || map) && (
              <div className="s-botones shrink-0">
                {current.ctaText && (
                  <motion.span {...salta(0)} className="inline-flex">
                  <Iman>
                    {/^https?:\/\//i.test(ctaUrl) ? (
                      <a
                        href={ctaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="s-cap s-cap--blanca focus-ring"
                      >
                        {current.ctaText}
                      </a>
                    ) : (
                      <Link to={ctaUrl} className="s-cap s-cap--blanca focus-ring">
                        {current.ctaText}
                      </Link>
                    )}
                  </Iman>
                  </motion.span>
                )}
                {map && (
                  <motion.span {...salta(1)} className="inline-flex">
                  <Iman>
                    <a
                      href={map}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="s-cap s-cap--vidrio focus-ring"
                    >
                      Cómo llegar
                    </a>
                  </Iman>
                  </motion.span>
                )}
              </div>
            )}
          </div>
          {slides.length > 1 && (
            <motion.nav
              {...(reduced ? {} : { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.8, delay: 1 } })}
              aria-label="Navegar portadas"
              className="s-portada__paso"
            >
              <button type="button" onClick={() => go(-1)} className="focus-ring">
                <span>Anterior</span>
                <span className="sr-only">: {neighbour(-1)}</span>
              </button>
              <span role="status">
                {currentIndex + 1} de {slides.length}
              </span>
              <button type="button" onClick={() => go(1)} className="focus-ring">
                <span>Siguiente</span>
                <span className="sr-only">: {neighbour(1)}</span>
              </button>
            </motion.nav>
          )}
        </div>
      </motion.div>
    </section>
  );
}
