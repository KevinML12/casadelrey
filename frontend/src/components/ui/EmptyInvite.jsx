import { Link } from 'react-router-dom';
import { useApi } from '../../lib/feed';

const publicLink = value => {
  try { const url = new URL(value); return ['http:', 'https:'].includes(url.protocol) ? url.href : null; }
  catch { return null; }
};

// Estado vacío con salida: en vez de un aviso gris, una invitación concreta
// con el horario del culto (de la portada activa) y cómo llegar (de
// Configuración). Va en la página, sin caja.
export default function EmptyInvite({ title = 'Te esperamos en casa', body, secondary, className = '' }) {
  const settings = useApi('/settings') || {};
  const heroes = useApi('/hero/active');
  const hero = Array.isArray(heroes) ? heroes[0] : heroes;
  const schedule = hero?.schedule_text;
  const map = publicLink(settings.about_map_url);
  return <div className={`s-vacio ${className}`}>
    <p className="s-h3">{title}</p>
    <p className="s-texto">
      {body}{schedule ? ` Nuestro culto: ${schedule}.` : ''}
    </p>
    <div className="s-botones">
      {map && <a href={map} target="_blank" rel="noopener noreferrer" className="s-cap focus-ring">Cómo llegar</a>}
      {secondary && (secondary.href
        ? <a href={secondary.href} target="_blank" rel="noopener noreferrer" className="s-cap s-cap--linea focus-ring">{secondary.label}</a>
        : <Link to={secondary.to} className="s-cap s-cap--linea focus-ring">{secondary.label}</Link>)}
    </div>
  </div>;
}
