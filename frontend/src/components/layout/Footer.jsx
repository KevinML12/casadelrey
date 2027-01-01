import { Link } from 'react-router-dom';
import { useApi } from '../../lib/feed';
import { socialProfiles } from '../../lib/socialProfiles';
import { bankInfo } from '../../lib/bankInfo';

// Solo datos CONFIRMADOS (CONTEXTO_IGLESIA jul-2026): dirección real,
// redes oficiales, podcast y fundadores. Nada inventado — teléfono,
// correo y horarios se agregan cuando el pastor los entregue.
const NAV = [
  { id: '/',             label: 'Inicio' },
  { id: '/about',        label: 'Nosotros' },
  { id: '/celulas',      label: 'Células' },
  { id: '/volunteering', label: 'Voluntariado' },
  { id: '/events',       label: 'Eventos' },
  { id: '/blog',         label: 'Blog' },
  { id: '/gallery',      label: 'Galería' },
  { id: '/donate',       label: 'Dar' },
];

// Sin logo/ícono de plataforma a propósito (ago-2026) -- el nombre de la
// red como texto identifica igual de bien a dónde lleva cada link, sin
// pictogramas.
export default function Footer() {
  const settings = useApi('/settings') || {};
  // WhatsApp va junto a las redes, como un canal mas y con su nombre: no hay
  // boton flotante sobre las fotos.
  const { whatsapp } = bankInfo(settings);
  const channels = [...(whatsapp ? [{ label: 'WhatsApp', href: `https://wa.me/${whatsapp}` }] : []), ...socialProfiles(settings)];
  // Texto callado sobre la página. Sin logo (es blanco y aquí el fondo puede
  // serlo), sin cristal (no hay foto detrás) y sin cajas.
  return (
    <footer className="s-pie">
      <div className="s-ancho">
        <div className="s-pie__cols">
          <div>
            <Link to="/" className="s-pie__marca focus-ring">Casa del Rey</Link>
            <p>Iglesia cristiana · Huehuetenango</p>
            {settings.about_founders_names && <p className="s-nota mt-2 max-w-xs">{settings.about_founders_names}</p>}
            <div className="s-pie__canales">
              {channels.map(s => <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" className="s-pie__enlace focus-ring">{s.label}</a>)}
            </div>
          </div>
          <nav aria-label="Explora la iglesia">
            <p className="s-pie__titulo">Explora</p>
            <ul className="s-pie__lista">
              {NAV.map(n => <li key={n.id}><Link to={n.id} className="s-pie__enlace focus-ring">{n.label}</Link></li>)}
            </ul>
          </nav>
          <div>
            <p className="s-pie__titulo">Visítanos</p>
            {settings.about_address && (settings.about_map_url
              ? <a href={settings.about_map_url} target="_blank" rel="noopener noreferrer" className="s-pie__enlace focus-ring">{settings.about_address}</a>
              : <p>{settings.about_address}</p>)}
            {settings.about_podcast_schedule && <p className="mt-3"><span className="block text-[var(--tinta)]">{settings.about_podcast_title}</span>{settings.about_podcast_schedule}</p>}
          </div>
        </div>
        <p className="s-pie__fin">© {new Date().getFullYear()} Iglesia Cristiana Casa del Rey. Todos los derechos reservados.</p>
      </div>
    </footer>
  );
}
