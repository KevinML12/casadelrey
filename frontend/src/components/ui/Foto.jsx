import PhotoImage from './PhotoImage';

const RESPALDO = '/images/backgrounds/congregacion.webp';

// Humo: el cristal ahumado que nace del borde inferior de una foto.
//
// No usa backdrop-filter. Probado en los dos motores: el desenfoque de
// fondo con máscara (para que se desvanezca hacia arriba) no se pinta en
// WebKit, y en Chromium pierde la máscara dentro de una esquina redonda.
// Lo que se ve aquí es una segunda copia de la MISMA foto, desenfocada y
// oscurecida, recortada a la altura del rótulo y fundida con una máscara
// normal. Se ve igual en Safari y en Chrome, y al hacer scroll es una capa
// quieta, no un filtro que se recalcula.
export function Humo({ src, as: Tag = 'figcaption', className = '', children }) {
  return <Tag className={`s-humo ${className}`}>
    <span className="s-humo__velo" aria-hidden="true">
      <PhotoImage src={src || RESPALDO} fallbackSrc={RESPALDO} alt="" sizes="320px" className="s-humo__eco" />
    </span>
    {children}
  </Tag>;
}

// Foto del sitio público: una sola esquina (18 px). Si lleva rótulo, va
// sobre humo. Si la foto falla, queda la de respaldo: nunca un hueco.
export default function Foto({ src, alt = '', sizes, className = '', style, rotulo, claseRotulo = 's-humo--rotulo' }) {
  return <figure className={`s-foto ${className}`} style={style}>
    <PhotoImage src={src || RESPALDO} fallbackSrc={RESPALDO} alt={alt} sizes={sizes} className="s-foto__img" />
    {rotulo && <Humo src={src} className={claseRotulo}>{rotulo}</Humo>}
  </figure>;
}
