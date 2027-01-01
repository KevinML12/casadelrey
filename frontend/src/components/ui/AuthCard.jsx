import { createContext, useContext } from 'react';
import { Link } from 'react-router-dom';
import Apertura from './Apertura';
import Foto from './Foto';
import Brote, { Pieza, Iman } from './Brote';
import { Campo } from './Campo';
import { useSitePhoto } from '../../lib/feed';
import { useVida } from '../../lib/vida';

/**
 * Las pantallas de cuenta (iniciar sesión, recuperar y restablecer
 * contraseña, verificar correo) y los avisos de una sola acción (404,
 * donación registrada).
 *
 * Dos composiciones, y cada pantalla elige una:
 *
 *  · Con formulario: la foto abre la página con el título sobre su humo, y
 *    debajo va el formulario en la página, junto a dos fotos que suben a
 *    montarse sobre la apertura. El formulario no vive dentro de una
 *    tarjeta.
 *
 *  · `aviso`: la foto ocupa la pantalla entera y todo (título, una línea y
 *    la acción) va sobre el humo. No hay nada más que leer.
 *
 * La foto es la de los correos: hero_auth si el equipo subió una, y si no
 * la misma que llevan los correos (email_fondo, about_comunidad).
 */
const FALLBACK = '/images/backgrounds/congregacion.webp';

// Dentro de un aviso las piezas van sobre la foto: blancas o de cristal.
const SobreFoto = createContext(false);

export default function AuthCard({ title, description, note, numero, aviso = false, children }) {
  const own = useSitePhoto('hero_auth', '');
  const mail = useSitePhoto('email_fondo', '');
  const community = useSitePhoto('about_comunidad', '');
  const photo = own || mail || community || FALLBACK;
  // Cada pantalla arranca la baraja en otra foto.
  const vida = useVida(String(title || '').length % 7, [photo]);
  if (aviso) return (
    <main data-cuenta="aviso">
      <SobreFoto.Provider value>
        <Apertura forma="entera" foto={photo} respaldo={FALLBACK} titulo={title} bajada={description} nota={note} numero={numero}>{children}</Apertura>
      </SobreFoto.Provider>
    </main>
  );
  return (
    <main data-cuenta="formulario">
      <Apertura forma="baja" foto={photo} respaldo={FALLBACK} titulo={title} bajada={description} />
      <div className="s-ancho s-malla s-junto">
        <Brote className="s-junto__form s-cuenta">{children}</Brote>
        <div className="s-junto__fotos">
          <Pieza fuerza={14} desde="abajo"><Foto src={vida(0)} sizes="(max-width: 720px) 70vw, 420px" /></Pieza>
          <Pieza fuerza={34} delay={0.25} desde="izquierda" className="s-montada s-junto__chica"><Foto src={vida(1)} sizes="(max-width: 720px) 40vw, 220px" /></Pieza>
        </div>
      </div>
    </main>
  );
}

/** Texto. `quiet` es para la línea secundaria. */
export function AuthText({ children, quiet = false, className = '' }) {
  const sobreFoto = useContext(SobreFoto);
  return <p className={`${sobreFoto ? 's-apertura__nota' : quiet ? 's-nota' : 's-texto'} ${className}`}>{children}</p>;
}

/** Un campo del formulario. */
export function AuthField(props) {
  return <Campo {...props} />;
}

/**
 * La acción: con `to` es un enlace; sin él, un botón. `secondary` es la
 * segunda opción. Sobre la foto va blanca (o de cristal) y sigue al cursor;
 * en la página va de tinta (o de línea).
 */
export function AuthButton({ to, secondary = false, className = '', children, ...props }) {
  const sobreFoto = useContext(SobreFoto);
  const tono = sobreFoto ? (secondary ? 's-cap--vidrio' : 's-cap--blanca') : (secondary ? 's-cap--linea' : '');
  const cls = `s-cap ${tono} focus-ring ${className}`;
  const pieza = to ? <Link to={to} className={cls} {...props}>{children}</Link> : <button className={cls} {...props}>{children}</button>;
  return sobreFoto ? <Iman>{pieza}</Iman> : pieza;
}

/** Enlace de texto. */
export function AuthLink({ to, className = '', children }) {
  return <Link to={to} className={`s-enlace focus-ring ${className}`}>{children}</Link>;
}

/** El cierre del formulario, bajo un filete fino. */
export function AuthFooter({ children }) {
  return <p className="s-form__pie s-cuenta__pie">{children}</p>;
}
