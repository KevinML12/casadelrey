import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion';
import { RESORTE, RESORTE_VIVO } from '../../lib/motion';

// Movimiento del sitio público: todo entra y responde con resorte (ver
// lib/motion.js). Con «reducir movimiento» nada se desplaza: el contenido
// está en su sitio desde el primer cuadro.
const OCULTO = { opacity: 0, y: 26, scale: 0.985 };
const VISIBLE = { opacity: 1, y: 0, scale: 1 };
const VISTA = { once: true, margin: '0px 0px -8% 0px' };
// El scroll mueve las piezas a través de un resorte suave: siguen al dedo
// con un pelo de retraso y se asientan, en vez de ir clavadas a la página.
const ARRASTRE = { stiffness: 140, damping: 26, mass: 0.6 };

// Un bloque que llega al aparecer en pantalla.
export default function Brote({ as = 'div', delay = 0, children, ...props }) {
  const quieto = useReducedMotion();
  const Tag = motion[as];
  return <Tag initial={quieto ? false : OCULTO} whileInView={quieto ? undefined : VISIBLE} viewport={VISTA} transition={{ ...RESORTE, delay }} {...props}>{children}</Tag>;
}

// Una lista cuyos elementos llegan uno tras otro, como cartas que se posan.
export function BroteLista({ as = 'ol', paso = 0.07, children, ...props }) {
  const quieto = useReducedMotion();
  const Tag = motion[as];
  return <Tag initial={quieto ? false : 'oculto'} whileInView={quieto ? undefined : 'visible'} viewport={VISTA} variants={{ oculto: {}, visible: { transition: { staggerChildren: paso } } }} {...props}>{children}</Tag>;
}
export function BroteItem({ as = 'li', children, ...props }) {
  const Tag = motion[as];
  return <Tag variants={{ oculto: OCULTO, visible: { ...VISIBLE, transition: RESORTE } }} {...props}>{children}</Tag>;
}

// Lo que se toca: se levanta bajo el cursor y cede bajo el dedo.
export function Tocable({ as = 'div', alza = 5, children, ...props }) {
  const quieto = useReducedMotion();
  const Tag = motion[as];
  return <Tag whileHover={quieto ? undefined : { y: -alza }} whileTap={quieto ? undefined : { scale: 0.985 }} transition={RESORTE_VIVO} {...props}>{children}</Tag>;
}

// Una pieza del collage flota: mientras cruza la pantalla sube unos píxeles
// de más o de menos que la página. Cada pieza lleva su propia fuerza, así
// que las fotos se mueven unas respecto de otras, como objetos a distinta
// distancia, y ninguna composición se queda rígida.
export function Flota({ as = 'div', fuerza = 18, children, style, ...props }) {
  const marco = useRef(null);
  const quieto = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: marco, offset: ['start end', 'end start'] });
  const y = useSpring(useTransform(scrollYProgress, [0, 1], [fuerza, -fuerza]), ARRASTRE);
  const Tag = motion[as];
  return <Tag ref={marco} style={quieto ? style : { ...style, y }} {...props}>{children}</Tag>;
}

// Pieza = flota con el scroll y además llega con resorte la primera vez.
export function Pieza({ fuerza, delay, className, children }) {
  return <Flota fuerza={fuerza} className={className}><Brote delay={delay}>{children}</Brote></Flota>;
}

// La foto de una escena grande se desliza dentro de su marco, más lento
// que la página: la profundidad la da el scroll, no un efecto encima.
export function Deriva({ children }) {
  const marco = useRef(null);
  const quieto = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: marco, offset: ['start end', 'end start'] });
  const y = useSpring(useTransform(scrollYProgress, [0, 1], ['-6%', '6%']), ARRASTRE);
  return <div ref={marco} className="absolute inset-0"><motion.div className="s-escena__deriva" style={quieto ? undefined : { y }}>{children}</motion.div></div>;
}

// Una tira que se corre de lado mientras la página baja.
export function Corre({ children }) {
  const marco = useRef(null);
  const quieto = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: marco, offset: ['start end', 'end start'] });
  const x = useSpring(useTransform(scrollYProgress, [0, 1], ['3%', '-3%']), ARRASTRE);
  return <div ref={marco}><motion.div style={quieto ? undefined : { x }}>{children}</motion.div></div>;
}
