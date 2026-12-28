import { createContext, useContext, useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import Reveal from './Reveal';
import ParallaxImg from './ParallaxImg';
import Input from './Input';
import { GlassField, GlassButton } from './Glass';
import { useSitePhoto } from '../../lib/feed';

/**
 * AuthCard — la ficha que comparten las pantallas de cuenta (iniciar sesión,
 * recuperar y restablecer contraseña, verificar correo) y los avisos de una
 * sola acción (404, donación registrada).
 *
 * Es la misma composición que los correos (backend/email/email.templates.go):
 * la fotografía a color, sin nada encima de las caras, y una ficha breve con
 * un titular, el texto y una sola acción. La ficha va abajo a la izquierda,
 * en el eje de la navegación, como la de las escenas del sitio.
 *
 * Igual que los correos, sigue al dispositivo: clara por defecto (cristal
 * claro, tinta navy, botón navy, los campos del panel) y ahumada en modo
 * oscuro (cristal ahumado, texto blanco, botón blanco). Cada pantalla usa
 * las piezas de este archivo y no escribe colores propios.
 *
 * La foto es la del correo: hero_auth si el equipo subió una, y si no la
 * misma que llevan los correos (email_fondo, about_comunidad).
 */
const FALLBACK = '/images/backgrounds/congregacion.webp';

const Tone = createContext('light');
const useDark = () => useContext(Tone) === 'dark';

const darkQuery = () => window.matchMedia('(prefers-color-scheme: dark)');
const subscribe = onChange => {
  const query = darkQuery();
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};

export default function AuthCard({ children, className = '' }) {
  const dark = useSyncExternalStore(subscribe, () => darkQuery().matches, () => false);
  const own = useSitePhoto('hero_auth', '');
  const mail = useSitePhoto('email_fondo', '');
  const community = useSitePhoto('about_comunidad', '');
  const photo = own || mail || community || FALLBACK;
  return (
    <Tone.Provider value={dark ? 'dark' : 'light'}>
      <main className="relative min-h-[100svh] overflow-hidden bg-bg flex flex-col justify-end pt-32 pb-10 sm:pt-36 md:pb-14">
        <ParallaxImg src={photo} fallbackSrc={FALLBACK} alt="" priority />
        {/* El velo de las escenas: oscurece abajo, donde va la ficha, y deja
            la foto entera arriba. La ficha clara casi no lo necesita. */}
        <div className={`absolute inset-0 pointer-events-none bg-gradient-to-t ${dark ? 'from-bg/90 via-bg/30 to-bg/5' : 'from-bg/35 via-bg/10 to-bg/5'}`} />
        <div className="relative z-10 mx-auto w-full max-w-6xl px-5 sm:px-6 md:px-8">
          <Reveal
            data-auth-card={dark ? 'dark' : 'light'}
            // bg-white/70 bajo el cristal claro: la ficha va sobre la parte
            // baja de la foto, que suele ser oscura, y sin esa capa el texto
            // secundario quedaba en 3:1. Con ella mide 6:1 en el peor caso.
            className={`w-full max-w-md rounded-[16px] p-6 sm:p-8 ${dark ? 'liquid-glass liquid-glass--photo text-white' : 'glass-light bg-white/70 text-bg [color-scheme:light]'} ${className}`}
          >
            {children}
          </Reveal>
        </div>
      </main>
    </Tone.Provider>
  );
}

/** El titular de la ficha y, si hace falta, una línea que lo explica. */
export function AuthHeading({ title, description, children }) {
  const dark = useDark();
  return (
    <div className="mb-7">
      {children}
      <h1 className="text-30 font-bold tracking-tight leading-[1.12]">{title}</h1>
      {description && <p className={`mt-2.5 text-15 leading-relaxed ${dark ? 'text-white/80' : 'text-bg/75'}`}>{description}</p>}
    </div>
  );
}

/** Texto de la ficha. `quiet` es para la línea secundaria. */
export function AuthText({ children, quiet = false, className = '' }) {
  const dark = useDark();
  const color = dark ? (quiet ? 'text-white/65' : 'text-white/80') : (quiet ? 'text-bg/70' : 'text-bg/75');
  return <p className={`text-15 leading-relaxed ${color} ${className}`}>{children}</p>;
}

/** Un campo: el del panel sobre la ficha clara, el de cristal sobre la ahumada. */
export function AuthField(props) {
  return useDark() ? <GlassField {...props} /> : <Input {...props} />;
}

const lightAction = 'inline-flex min-h-11 max-w-full items-center justify-center rounded-pill px-6 py-3.5 text-15 font-bold tracking-tightish text-center btn-spring select-none cursor-pointer focus-ring disabled:opacity-50 disabled:cursor-not-allowed';
const lightVariants = {
  primary: 'bg-bg text-white hover:bg-bg/85',
  secondary: 'border border-bg/20 text-bg hover:bg-bg/5',
};

/**
 * La acción de la ficha: navy sobre la clara, blanca sobre la ahumada. Con
 * `to` es un enlace; sin él, un botón. `secondary` es la segunda opción.
 */
export function AuthButton({ to, secondary = false, className = '', children, ...props }) {
  const dark = useDark();
  const target = to ? { as: Link, to } : {};
  if (dark) return <GlassButton variant={secondary ? 'glass' : 'primary'} className={className} {...target} {...props}>{children}</GlassButton>;
  const cls = `${lightAction} ${secondary ? lightVariants.secondary : lightVariants.primary} ${className}`;
  return to ? <Link to={to} className={cls} {...props}>{children}</Link> : <button className={cls} {...props}>{children}</button>;
}

/** Enlace de texto dentro de la ficha. */
export function AuthLink({ to, strong = false, className = '', children }) {
  const dark = useDark();
  const color = strong
    ? (dark ? 'font-bold text-white hover:text-white/75' : 'font-bold text-bg hover:text-bg/70')
    : (dark ? 'font-semibold text-white/70 hover:text-white' : 'font-semibold text-bg/70 hover:text-bg');
  return <Link to={to} className={`text-14 transition-colors focus-ring rounded-[6px] ${color} ${className}`}>{children}</Link>;
}

/** El cierre de la ficha, bajo un filo fino. */
export function AuthFooter({ children }) {
  const dark = useDark();
  return <div className={`mt-7 pt-6 border-t text-14 ${dark ? 'border-white/10 text-white/70' : 'border-bg/10 text-bg/70'}`}>{children}</div>;
}
