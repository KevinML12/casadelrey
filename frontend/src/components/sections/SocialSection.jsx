import Foto from '../ui/Foto';
import SectionStatus from '../ui/SectionStatus';
import Brote, { BroteLista, BroteItem, Pieza, Palabras } from '../ui/Brote';
import { useApiResource } from '../../lib/feed';
import { socialProfiles } from '../../lib/socialProfiles';

// Redes de la iglesia: el título, la presentación y cada perfil los escribe
// el equipo en el panel. Un renglón por red, y el renglón entero es el
// enlace. A su lado, dos fotos del collage del Inicio.
export default function SocialSection({ fotos = [] }) {
  const resource = useApiResource('/settings');
  const settings = resource.data || {};
  const profiles = socialProfiles(settings);
  if (!resource.loading && !resource.error && !profiles.length) return null;
  return <section aria-label="Redes de la comunidad" className="s-sec">
    <div className="s-ancho s-malla">
      <Brote className="s-redes__texto">
        {settings.social_title && <Palabras as="h2" className="s-h2" texto={settings.social_title} />}
        {settings.social_intro && <p className="s-nota whitespace-pre-line">{settings.social_intro}</p>}
      </Brote>
      <div className="s-redes__fotos">
        <Pieza fuerza={16} desde="izquierda"><Foto src={fotos[0]} sizes="(max-width: 720px) 60vw, 270px" /></Pieza>
        <Pieza fuerza={36} delay={0.3} desde="abajo" className="s-montada s-redes__chica"><Foto src={fotos[1]} sizes="(max-width: 720px) 34vw, 170px" /></Pieza>
      </div>
      <div className="s-redes__lista">
        {resource.loading || resource.error ? <SectionStatus resource={resource} label="las redes" /> : (
          <BroteLista className="s-filas s-filas--enlaces">
            {profiles.map(profile => <BroteItem key={profile.key}>
              <a href={profile.href} target="_blank" rel="noopener noreferrer" className="focus-ring">
                <span className="min-w-0">
                  <span className="s-filas__nombre block">{profile.label}</span>
                  {profile.description && <span className="s-filas__dato block whitespace-pre-line">{profile.description}</span>}
                </span>
                <span className="s-enlace">Visitar perfil</span>
              </a>
            </BroteItem>)}
          </BroteLista>
        )}
      </div>
    </div>
  </section>;
}
