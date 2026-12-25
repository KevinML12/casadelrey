import { Link } from 'react-router-dom';
import { useApi } from '../../lib/feed';

const publicLink = value => {
  try { const url = new URL(value); return ['http:', 'https:'].includes(url.protocol) ? url.href : null; }
  catch { return null; }
};

// Estado vacio con salida: en vez de un aviso gris, una invitacion concreta
// con el horario del culto (del hero activo) y como llegar (de Configuracion).
export default function EmptyInvite({ title = 'Te esperamos en casa', body, secondary, className = '' }) {
  const settings = useApi('/settings') || {};
  const heroes = useApi('/hero/active');
  const hero = Array.isArray(heroes) ? heroes[0] : heroes;
  const schedule = hero?.schedule_text;
  const map = publicLink(settings.about_map_url);
  return <div className={`liquid-glass rounded-[16px] px-7 py-9 md:px-10 md:py-12 text-white ${className}`}>
    <p className="text-24 md:text-28 font-bold tracking-tight">{title}</p>
    <p className="mt-3 max-w-lg text-16 leading-relaxed text-white/85">
      {body}{schedule ? ` Nuestro culto: ${schedule}.` : ''}
    </p>
    <div className="mt-7 flex flex-wrap items-center gap-3">
      {map && <a href={map} target="_blank" rel="noopener noreferrer" className="btn-spring focus-ring inline-flex min-h-11 items-center rounded-pill bg-white px-6 py-3 text-14 font-bold text-bg">Cómo llegar</a>}
      {secondary && (secondary.href
        ? <a href={secondary.href} target="_blank" rel="noopener noreferrer" className="btn-spring focus-ring inline-flex min-h-11 items-center rounded-pill liquid-glass liquid-glass--button px-6 py-3 text-14 font-bold text-white">{secondary.label}</a>
        : <Link to={secondary.to} className="btn-spring focus-ring inline-flex min-h-11 items-center rounded-pill liquid-glass liquid-glass--button px-6 py-3 text-14 font-bold text-white">{secondary.label}</Link>)}
    </div>
  </div>;
}
