import { Fragment, createElement, useEffect, useRef, useState } from 'react';
import { motion, useInView, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion';
import { RESORTE, RESORTE_VIVO, CURVA_TELON } from '../../lib/motion';

// ════════════════════════════════════════════════════════════════════
//  Movimiento del sitio público
//
//  Cada cosa se mueve según lo que es:
//    · el texto sube y se asienta (Brote), y los titulares llegan
//      palabra por palabra desde detrás de su renglón (Palabras);
//    · las fotos se descubren como un telón mientras la imagen de dentro
//      retrocede a su sitio (Telon), cada una desde un lado distinto;
//    · la frase de entrada se enciende palabra por palabra con el
//      scroll (Lectura);
//    · las piezas del collage flotan cada una a su ritmo (Flota), las
//      escenas grandes crecen al entrar (Crece) y su foto se desliza por
//      dentro (Deriva);
//    · lo que se toca se levanta (Tocable) y los botones principales
//      siguen al cursor como un imán (Iman).
//
//  Solo se animan transformaciones, opacidad y el recorte de la foto
//  mientras se descubre: nada que obligue a recalcular la página. Con
//  «reducir movimiento» todo está en su sitio desde el primer cuadro.
// ════════════════════════════════════════════════════════════════════

const OCULTO = { opacity: 0, y: 30 };
const VISIBLE = { opacity: 1, y: 0 };
const VISTA = { once: true, margin: '0px 0px -10% 0px' };
// El scroll mueve las piezas a través de un resorte suave: siguen al dedo
// con un pelo de retraso y se asientan, en vez de ir clavadas a la página.
const ARRASTRE = { stiffness: 120, damping: 24, mass: 0.6 };

// «Ya entró en pantalla» lo guarda React (useInView), no el `whileInView`
// de framer. Aquel recuerda por su cuenta que la pieza ya entró y no vuelve
// a avisar: si React desmonta y vuelve a montar la pieza (el doble montaje
// de desarrollo, o una espera de Suspense), la animación se reinicia y la
// pieza se queda en opacidad 0 para siempre. Pasaba en Safari.
function useAlVer(externo) {
  const propio = useRef(null);
  const marco = externo || propio;
  return [marco, useInView(marco, VISTA)];
}

// Un bloque de texto que llega al aparecer en pantalla.
export default function Brote({ as = 'div', delay = 0, children, ...props }) {
  const quieto = useReducedMotion();
  const [marco, visto] = useAlVer();
  const Tag = motion[as];
  return <Tag ref={marco} initial={quieto ? false : OCULTO} animate={quieto ? undefined : visto ? VISIBLE : OCULTO} transition={{ ...RESORTE, delay }} {...props}>{children}</Tag>;
}

// Una lista cuyos renglones llegan uno tras otro, deslizándose desde la
// izquierda como si alguien los fuera escribiendo.
export function BroteLista({ as = 'ol', paso = 0.09, children, ...props }) {
  const quieto = useReducedMotion();
  const [marco, visto] = useAlVer();
  const Tag = motion[as];
  return <Tag ref={marco} initial={quieto ? false : 'oculto'} animate={quieto ? undefined : visto ? 'visible' : 'oculto'} variants={{ oculto: {}, visible: { transition: { staggerChildren: paso } } }} {...props}>{children}</Tag>;
}
export function BroteItem({ as = 'li', children, ...props }) {
  const Tag = motion[as];
  return <Tag variants={{ oculto: { opacity: 0, x: -22 }, visible: { opacity: 1, x: 0, transition: RESORTE } }} {...props}>{children}</Tag>;
}

// ── Titulares ───────────────────────────────────────────────────────
// Cada palabra sube desde detrás de su propio renglón. El texto sigue
// siendo texto: se lee, se selecciona y se anuncia igual.
//   alVer: espera a entrar en pantalla (por defecto). Con false arranca
//   al montarse, que es lo que quiere una portada.
export function Palabras({ as = 'span', texto, delay = 0, paso = 0.055, alVer = true, ...props }) {
  const quieto = useReducedMotion();
  const [marco, visto] = useAlVer();
  const palabras = String(texto || '').split(/\s+/).filter(Boolean);
  if (quieto) return createElement(as, props, palabras.join(' '));
  const Tag = motion[as];
  return <Tag ref={marco} initial="oculto" animate={!alVer || visto ? 'visible' : 'oculto'} variants={{ oculto: {}, visible: { transition: { staggerChildren: paso, delayChildren: delay } } }} {...props}>
    {palabras.map((palabra, index) => <Fragment key={index}>
      <span className="s-pal"><motion.span className="s-pal__sube" variants={{ oculto: { y: '135%' }, visible: { y: '0%', transition: { type: 'spring', stiffness: 120, damping: 20, mass: 0.9 } } }}>{palabra}</motion.span></span>
      {index < palabras.length - 1 ? ' ' : null}
    </Fragment>)}
  </Tag>;
}

// ── Lectura ─────────────────────────────────────────────────────────
// La frase se enciende palabra por palabra mientras sube por la pantalla:
// se lee al ritmo del scroll. Arriba de media pantalla ya está entera.
function Luz({ progreso, desde, hasta, children }) {
  const opacity = useTransform(progreso, [desde, hasta], [0.16, 1]);
  return <motion.span style={{ opacity }}>{children}</motion.span>;
}
export function Lectura({ as = 'p', texto, ...props }) {
  const marco = useRef(null);
  const quieto = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: marco, offset: ['start 0.92', 'start 0.42'] });
  const palabras = String(texto || '').split(/\s+/).filter(Boolean);
  const Tag = as;
  // El elemento lleva su ref también en quieto: useScroll lo exige siempre.
  if (quieto) return <Tag ref={marco} {...props}>{palabras.join(' ')}</Tag>;
  const total = palabras.length;
  return <Tag ref={marco} {...props}>{palabras.map((palabra, index) => <Fragment key={index}>
    <Luz progreso={scrollYProgress} desde={index / (total + 2)} hasta={Math.min(1, (index + 3) / (total + 2))}>{palabra}</Luz>
    {index < total - 1 ? ' ' : null}
  </Fragment>)}</Tag>;
}

// ── Fotos ───────────────────────────────────────────────────────────
// Telón: la foto se descubre desde un lado mientras la imagen de dentro,
// que llega ampliada, retrocede a su tamaño. Al terminar se quita el
// recorte, para no dejar nada que el navegador tenga que mantener.
const ABIERTO = 'inset(0% 0% 0% 0% round 18px)';
const CERRADO = {
  abajo: 'inset(100% 0% 0% 0% round 18px)',
  arriba: 'inset(0% 0% 100% 0% round 18px)',
  izquierda: 'inset(0% 100% 0% 0% round 18px)',
  derecha: 'inset(0% 0% 0% 100% round 18px)',
};
// El telón espera a su foto: se abre cuando la pieza está en pantalla Y la
// imagen ya se puede pintar. Así lo que se descubre es la foto, no un marco
// vacío. Si la foto tarda (conexión lenta), no espera para siempre: se abre
// igual y la foto aparece al llegar.
function useFotoLista(marco, enVista, activo) {
  const [lista, setLista] = useState(false);
  useEffect(() => {
    if (!activo || !enVista) return undefined;
    const img = marco.current?.querySelector('img.s-foto__img') || marco.current?.querySelector('img');
    let vivo = true;
    const listo = () => { if (vivo) setLista(true); };
    const plazo = setTimeout(listo, 1600);
    if (!img) { Promise.resolve().then(listo); return () => { vivo = false; clearTimeout(plazo); }; }
    // La pieza todavía está tapada: que el navegador no espere a «verla».
    img.loading = 'eager';
    const pintar = () => (img.decode ? img.decode().then(listo, listo) : listo());
    if (img.complete && img.naturalWidth) pintar();
    else { img.addEventListener('load', pintar, { once: true }); img.addEventListener('error', listo, { once: true }); }
    return () => { vivo = false; clearTimeout(plazo); img.removeEventListener('load', pintar); img.removeEventListener('error', listo); };
  }, [marco, enVista, activo]);
  return lista;
}
export function Telon({ desde = 'abajo', delay = 0, className, children }) {
  const quieto = useReducedMotion();
  const marco = useRef(null);
  const enVista = useInView(marco, VISTA);
  const lista = useFotoLista(marco, enVista, !quieto);
  if (quieto) return <div className={className}>{children}</div>;
  return <motion.div ref={marco} className={className} initial="cerrado" animate={enVista && lista ? 'abierto' : 'cerrado'}
    variants={{ cerrado: { clipPath: CERRADO[desde] || CERRADO.abajo }, abierto: { clipPath: ABIERTO, transition: { duration: 1.15, ease: CURVA_TELON, delay }, transitionEnd: { clipPath: 'none' } } }}>
    <motion.div variants={{ cerrado: { scale: 1.28 }, abierto: { scale: 1, transition: { duration: 1.7, ease: CURVA_TELON, delay } } }}>{children}</motion.div>
  </motion.div>;
}

// Lo que se toca: se levanta bajo el cursor y cede bajo el dedo.
export function Tocable({ as = 'div', alza = 6, children, ...props }) {
  const quieto = useReducedMotion();
  const Tag = motion[as];
  return <Tag whileHover={quieto ? undefined : { y: -alza }} whileTap={quieto ? undefined : { scale: 0.975 }} transition={RESORTE_VIVO} {...props}>{children}</Tag>;
}

// Imán: el botón principal se acerca al cursor y vuelve con un rebote
// corto cuando el cursor se va. Solo con ratón; al toque, cede.
export function Iman({ fuerza = 0.32, className = 'inline-flex', children }) {
  const quieto = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const resorte = { stiffness: 260, damping: 16, mass: 0.5 };
  const sx = useSpring(x, resorte);
  const sy = useSpring(y, resorte);
  if (quieto) return <span className={className}>{children}</span>;
  const soltar = () => { x.set(0); y.set(0); };
  return <motion.span className={className} style={{ x: sx, y: sy }} whileTap={{ scale: 0.95 }} transition={RESORTE_VIVO}
    onPointerMove={event => {
      if (event.pointerType !== 'mouse') return;
      const caja = event.currentTarget.getBoundingClientRect();
      x.set((event.clientX - (caja.left + caja.width / 2)) * fuerza);
      y.set((event.clientY - (caja.top + caja.height / 2)) * fuerza);
    }}
    onPointerLeave={soltar} onPointerCancel={soltar}>{children}</motion.span>;
}

// Una pieza del collage flota: mientras cruza la pantalla sube unos píxeles
// de más o de menos que la página. Cada pieza lleva su propia fuerza, así
// que las fotos se mueven unas respecto de otras, como objetos a distinta
// distancia, y ninguna composición se queda rígida.
export function Flota({ as = 'div', fuerza = 18, marco: externo, children, style, ...props }) {
  const propio = useRef(null);
  const marco = externo || propio;
  const quieto = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: marco, offset: ['start end', 'end start'] });
  const y = useSpring(useTransform(scrollYProgress, [0, 1], [fuerza, -fuerza]), ARRASTRE);
  const Tag = motion[as];
  return <Tag ref={marco} style={quieto ? style : { ...style, y }} {...props}>{children}</Tag>;
}

// Pieza = una foto del collage: flota con el scroll y se descubre como
// telón la primera vez. El aro que la separa de la foto de debajo (va en
// `className`) aparece con ella, no antes.
export function Pieza({ fuerza, delay = 0, desde, className, children }) {
  const quieto = useReducedMotion();
  const [marco, visto] = useAlVer();
  const aparece = quieto ? {} : { initial: { opacity: 0 }, animate: { opacity: visto ? 1 : 0 }, transition: { duration: 0.5, delay } };
  return <Flota marco={marco} fuerza={fuerza} className={className} {...aparece}><Telon desde={desde} delay={delay}>{children}</Telon></Flota>;
}

// Una escena grande crece al entrar: llega encogida desde su borde y
// termina de abrirse cuando está a media pantalla.
export function Crece({ as = 'div', origen = 'center', children, style, ...props }) {
  const marco = useRef(null);
  const quieto = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: marco, offset: ['start end', 'start 0.4'] });
  const scale = useSpring(useTransform(scrollYProgress, [0, 1], [0.84, 1]), ARRASTRE);
  const opacity = useTransform(scrollYProgress, [0, 0.3], [0.5, 1]);
  const Tag = motion[as];
  return <Tag ref={marco} style={quieto ? style : { ...style, scale, opacity, transformOrigin: origen }} {...props}>{children}</Tag>;
}

// La foto de una escena grande se desliza dentro de su marco, más lento
// que la página, y se aleja un poco mientras pasa: la profundidad la da
// el scroll, no un efecto encima.
export function Deriva({ children }) {
  const marco = useRef(null);
  const quieto = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: marco, offset: ['start end', 'end start'] });
  const y = useSpring(useTransform(scrollYProgress, [0, 1], ['-6%', '6%']), ARRASTRE);
  const scale = useTransform(scrollYProgress, [0, 1], [1.14, 1]);
  return <div ref={marco} className="absolute inset-0"><motion.div className="s-escena__deriva" style={quieto ? undefined : { y, scale }}>{children}</motion.div></div>;
}

// Una tira que se corre de lado mientras la página baja.
export function Corre({ children }) {
  const marco = useRef(null);
  const quieto = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: marco, offset: ['start end', 'end start'] });
  const x = useSpring(useTransform(scrollYProgress, [0, 1], ['5%', '-5%']), ARRASTRE);
  return <div ref={marco}><motion.div style={quieto ? undefined : { x }}>{children}</motion.div></div>;
}
