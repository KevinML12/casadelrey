import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import PhotoImage from './PhotoImage';
import { Palabras } from './Brote';
import { RESORTE, CURVA_TELON } from '../../lib/motion';

const RESPALDO = '/images/backgrounds/congregacion.webp';

// Apertura: la foto con la que abre cada página, bajo la barra. El título
// va sobre el humo que nace de su borde inferior (misma técnica que la
// portada del Inicio: una segunda copia de la foto, desenfocada y fundida).
//
// Entra como la portada: la foto llega ampliada y retrocede a su sitio, el
// título sube palabra por palabra y lo demás se asienta detrás. Al bajar,
// la foto se queda un poco atrás y el texto se adelanta y se desvanece.
//
//   forma   '' (normal) · 'baja' (páginas de formulario) · 'alta' ·
//           'entera' (avisos de una sola acción: toda la pantalla)
//   numero  una cifra grande y callada encima del título (el 404)
export default function Apertura({ foto, respaldo = RESPALDO, titulo, bajada, nota, forma = '', numero, id, label, children }) {
  const reduced = useReducedMotion();
  const marco = useRef(null);
  const { scrollYProgress } = useScroll({ target: marco, offset: ['start start', 'end start'] });
  const fotoY = useTransform(scrollYProgress, [0, 1], ['0%', '18%']);
  const textoY = useTransform(scrollYProgress, [0, 1], [0, -70]);
  const textoOpacidad = useTransform(scrollYProgress, [0, 0.72], [1, 0]);
  const llega = turno => (reduced ? {} : { initial: { opacity: 0, y: 22 }, animate: { opacity: 1, y: 0 }, transition: { ...RESORTE, delay: 0.3 + turno * 0.1 } });
  const src = foto || respaldo;
  const clase = `s-h1 ${String(titulo || '').length > 40 ? 's-h1--larga' : ''}`;
  return <section ref={marco} id={id} aria-label={label} className={`s-apertura ${forma ? `s-apertura--${forma}` : ''}`}>
    <div className="s-apertura__marco">
      <motion.div className="s-apertura__foto" style={reduced ? undefined : { y: fotoY }}>
        <motion.div className="absolute inset-0" initial={reduced ? false : { scale: 1.18 }} animate={{ scale: 1 }} transition={{ duration: reduced ? 0 : 2.4, ease: CURVA_TELON }}>
          <PhotoImage src={src} fallbackSrc={respaldo} alt="" sizes="100vw" loading="eager" fetchPriority="high" className="s-foto__img" />
          <div className="s-apertura__eco" aria-hidden="true">
            <PhotoImage src={src} fallbackSrc={respaldo} alt="" sizes="640px" loading="eager" className="s-foto__img" />
          </div>
        </motion.div>
      </motion.div>
    </div>
    <div className="s-portada__sombra" aria-hidden="true" />
    <motion.div className="s-apertura__humo" style={reduced ? undefined : { y: textoY, opacity: textoOpacidad }}>
      <div className="s-ancho">
        {numero && <p className="s-apertura__numero" aria-hidden="true">{numero}</p>}
        {typeof titulo === 'string'
          ? <Palabras as="h1" alVer={false} delay={0.12} paso={0.075} className={clase} texto={titulo} />
          : <h1 className={clase}>{titulo}</h1>}
        {bajada && <motion.p {...llega(1)} className="s-apertura__bajada">{bajada}</motion.p>}
        {nota && <motion.p {...llega(2)} className="s-apertura__nota">{nota}</motion.p>}
        {children && <motion.div {...llega(3)} className="s-botones">{children}</motion.div>}
      </div>
    </motion.div>
  </section>;
}
