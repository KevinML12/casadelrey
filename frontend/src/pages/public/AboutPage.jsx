import { useState } from 'react';
import { Link } from 'react-router-dom';
import Apertura from '../../components/ui/Apertura';
import Foto, { Humo } from '../../components/ui/Foto';
import PhotoImage from '../../components/ui/PhotoImage';
import Mosaico from '../../components/ui/Mosaico';
import Brote, { BroteLista, BroteItem, Palabras, Lectura, Pieza, Crece, Deriva, Iman, Tocable } from '../../components/ui/Brote';
import CollectionStatus from '../../components/ui/CollectionStatus';
import SocialSection from '../../components/sections/SocialSection';
import { useApi, useApiResource } from '../../lib/feed';
import { useVida, repartir } from '../../lib/vida';
import { useVolunteerAreasResource } from '../../lib/volunteerAreas';
import useSeo from '../../hooks/useSeo';

// ════════════════════════════════════════════════════════════════════
//  NOSOTROS
//
//  Quiénes son, en el orden en que se presenta una familia: las personas
//  primero, después para qué existe, después dónde puede entrar alguien
//  nuevo (servir, una célula) y al final cómo llegar.
//
//  Todo el texto lo administra el equipo en Configuración, y cada foto
//  tiene su espacio propio en «Fotos del sitio» (los que empiezan por
//  «Nosotros»). La página reparte sus fotos una sola vez (ver `repartir`):
//  si dos espacios tienen la misma foto, o uno está vacío, ese lugar toma
//  otra foto de la iglesia en vez de repetir la de arriba.
// ════════════════════════════════════════════════════════════════════

const RESPALDO = '/images/backgrounds/comunidad-templo.webp';
const externo = value => {
  try { const url = new URL(value); return ['http:', 'https:'].includes(url.protocol) ? url.href : null; }
  catch { return null; }
};

// La foto de un departamento: la suya; si ya salió en la página, su segunda;
// si tampoco, otra de la iglesia. La foto local del departamento solo
// cuando el equipo no le ha subido ninguna.
function fotoDeArea(reparto, photos, area) {
  const propias = [photos[`voluntariado_${area.value}`], photos[`voluntariado_${area.value}_2`]];
  return propias.some(Boolean) ? reparto.toma(...propias) : reparto.toma(area.photoFallback);
}

// ── 1 · Las personas ────────────────────────────────────────────────
// Dos retratos que no se alinean: el primero sube a montarse sobre la
// apertura; el segundo va del otro lado y más abajo.
function Personas({ settings, photos }) {
  const gente = [
    { key: 'fundadores', rotulo: 'Pastores fundadores', nombres: settings.about_founders_names, texto: settings.about_founders_description, foto: photos.about_fundadores || '/images/nosotros/fundadores.jpg', respaldo: '/images/nosotros/fundadores.jpg' },
    { key: 'pastores', rotulo: 'Pastores', nombres: settings.about_pastors_names, texto: settings.about_pastors_description, foto: photos.about_pastores || '/images/nosotros/pastores.jpg', respaldo: '/images/nosotros/pastores.jpg' },
  ].filter(persona => persona.nombres);
  if (gente.length === 0) return null;
  return <section aria-label="Pastores" className="s-nos-gente">
    <div className="s-ancho">
      {gente.map((persona, index) => <article key={persona.key} className={`s-malla s-nos-persona ${index % 2 ? 's-nos-persona--espejo' : ''}`}>
        <Pieza fuerza={index % 2 ? 30 : 16} desde={index % 2 ? 'derecha' : 'abajo'} className="s-montada s-nos-persona__foto s-retrato">
          <Foto src={persona.foto} alt={persona.nombres} sizes="(max-width: 720px) 62vw, 380px" />
        </Pieza>
        <Brote className="s-nos-persona__texto">
          <p className="s-nota">{persona.rotulo}</p>
          <Palabras as="h2" className="s-h2" texto={persona.nombres} />
          {persona.texto && <p className="s-texto">{persona.texto}</p>}
        </Brote>
      </article>)}
    </div>
  </section>;
}

// ── 2 · Para qué ────────────────────────────────────────────────────
// La misión se enciende al leerla. Las fotos van del otro lado, la grande
// hasta el borde y la chica montada encima.
function Proposito({ settings, fotos }) {
  if (!settings.about_mission && !settings.about_vision) return null;
  return <section aria-label="Misión y visión" className="s-sec">
    <div className="s-ancho s-malla">
      <div className="s-nos-mv__texto">
        {settings.about_mission && <div>
          <Palabras as="h2" className="s-h2" texto="Misión" />
          <Lectura as="p" className="s-entrada" texto={settings.about_mission} />
        </div>}
        {settings.about_vision && <Brote className="s-nos-mv__vision">
          <h2 className="s-h3">Visión</h2>
          <p className="s-texto">{settings.about_vision}</p>
        </Brote>}
      </div>
      <div className="s-nos-mv__fotos">
        <Pieza fuerza={14} desde="derecha"><Foto src={fotos.grande} className="s-sangra-der" sizes="(max-width: 720px) 80vw, 480px" /></Pieza>
        {fotos.chica && <Pieza fuerza={36} delay={0.25} desde="abajo" className="s-montada s-nos-mv__chica"><Foto src={fotos.chica} sizes="(max-width: 720px) 44vw, 240px" /></Pieza>}
      </div>
    </div>
  </section>;
}

// ── 3 · Servir ──────────────────────────────────────────────────────
// Cada departamento con su foto. Tocar uno lleva a su solicitud.
function Servir({ volunteers, fotos }) {
  const areas = volunteers.areas.map(area => ({ ...area, key: area.value, image: fotos.areas[area.value] }));
  const titulo = <>
    <Palabras as="h2" className="s-h2" texto="Una familia que sirve." />
    <Link to="/volunteering" className="s-enlace focus-ring mt-1">Quiero servir</Link>
  </>;
  return <section aria-label="Departamentos de voluntariado" className="s-sec">
    <div className="s-ancho">
      {volunteers.loading || volunteers.error
        ? <><Brote>{titulo}</Brote><CollectionStatus loading={volunteers.loading} label="los departamentos" onRetry={volunteers.retry} /></>
        : areas.length === 0
          ? <><Brote>{titulo}</Brote><p className="s-estado">Sin departamentos publicados aún.</p></>
          : <Mosaico titulo={titulo} piezas={areas}>
            {(area, forma) => <Tocable>
              <Link to={`/volunteering?departamento=${encodeURIComponent(area.value)}`} className="s-tarjeta focus-ring">
                <Foto src={area.image} style={{ aspectRatio: forma }} sizes="(max-width: 720px) 50vw, 360px" rotulo={<><h3>{area.title}</h3>{area.desc && <span className="line-clamp-2">{area.desc}</span>}</>} />
              </Link>
            </Tocable>}
          </Mosaico>}
    </div>
  </section>;
}

// ── 4 · Una célula ──────────────────────────────────────────────────
// Una escena que crece al entrar; los tipos de célula, en renglones.
function Celulas({ fotos }) {
  const categories = useApiResource('/cell-categories');
  const tipos = (Array.isArray(categories.data) ? categories.data : []).filter(category => category.is_active !== false);
  const foto = fotos.celulas || RESPALDO;
  return <section aria-label="Tipos de células" className="s-sec">
    <div className="s-ancho s-malla">
      <div className="s-nos-cel__escena">
        <Crece as="figure" origen="left center" className="s-foto s-escena s-sangra-izq">
          <Deriva><PhotoImage src={foto} fallbackSrc={RESPALDO} alt="" sizes="(max-width: 720px) 100vw, 760px" className="s-foto__img" /></Deriva>
          <Humo src={foto}>
            <Palabras as="h2" className="s-escena__frase" texto="Encuentra tu célula." />
            <div className="s-botones mt-5"><Iman><Link to="/celulas" className="s-cap s-cap--blanca focus-ring">Ver células</Link></Iman></div>
          </Humo>
        </Crece>
      </div>
      <div className="s-nos-cel__lista">
        {categories.loading || categories.error
          ? <CollectionStatus loading={categories.loading} label="las categorías" onRetry={categories.retry} />
          : tipos.length === 0
            ? <p className="s-estado">Sin categorías publicadas aún.</p>
            : <BroteLista className="s-filas s-filas--sin-fecha s-filas--enlaces">
              {tipos.map(tipo => <BroteItem key={tipo.ID || tipo.id}>
                <Link to={`/celulas?tipo=${encodeURIComponent(tipo.name)}`} className="focus-ring">
                  <div>
                    <h3 className="s-filas__nombre">{tipo.name}</h3>
                    {(tipo.age_group || tipo.description) && <p className="s-filas__dato line-clamp-2">{[tipo.age_group, tipo.description].filter(Boolean).join(' · ')}</p>}
                  </div>
                  <span className="s-enlace">Ver</span>
                </Link>
              </BroteItem>)}
            </BroteLista>}
      </div>
    </div>
  </section>;
}

// ── 5 · Llegar y escuchar ───────────────────────────────────────────
// Dos fotos de distinto tamaño, a distinta altura: la casa y el podcast.
function Llegar({ settings, fotos }) {
  const mapa = externo(settings.about_map_url);
  const podcast = externo(settings.about_podcast_url);
  const casa = fotos.casa || RESPALDO;
  const radio = fotos.radio || '/images/backgrounds/vol-multimedia.webp';
  const [copiada, setCopiada] = useState(false);
  const copiar = async () => {
    try { await navigator.clipboard.writeText(settings.about_address); setCopiada(true); }
    catch { setCopiada(false); }
  };
  if (!settings.about_address && !settings.about_podcast_schedule) return null;
  return <section id="ubicacion" aria-label="Visítanos y escucha" className="s-sec s-sec--fin">
    <div className="s-ancho s-malla">
      {settings.about_address && <div className="s-nos-llegar__casa">
        <Crece as="figure" origen="left bottom" className="s-foto s-escena">
          <Deriva><PhotoImage src={casa} fallbackSrc={RESPALDO} alt="" sizes="(max-width: 720px) 100vw, 680px" className="s-foto__img" /></Deriva>
          <Humo src={casa}>
            <Palabras as="h2" className="s-escena__frase" texto="Te esperamos en casa." />
            <div className="s-fila mt-3">
              <p className="s-escena__dir">{settings.about_address}</p>
              <div className="s-botones shrink-0">
                {mapa && <Iman><a href={mapa} target="_blank" rel="noopener noreferrer" className="s-cap s-cap--blanca focus-ring">Cómo llegar</a></Iman>}
                <button type="button" onClick={copiar} className="s-cap s-cap--vidrio focus-ring">{copiada ? 'Dirección copiada' : 'Copiar dirección'}</button>
              </div>
            </div>
          </Humo>
        </Crece>
      </div>}
      {settings.about_podcast_schedule && <div className="s-nos-llegar__radio">
        <Pieza fuerza={30} desde="derecha"><Foto src={radio} sizes="(max-width: 720px) 70vw, 400px" /></Pieza>
        <Brote>
          <h2 className="s-h3">{settings.about_podcast_title || 'Podcast'}</h2>
          <p className="s-nota">{settings.about_podcast_schedule}</p>
          {podcast && <p><a href={podcast} target="_blank" rel="noopener noreferrer" className="s-enlace focus-ring">Escuchar podcast</a></p>}
        </Brote>
      </div>}
    </div>
  </section>;
}

export default function AboutPage() {
  useSeo('Nosotros', 'Conoce Casa del Rey y encuentra tu lugar en nuestra comunidad.');
  const settingsResource = useApiResource('/settings');
  const settings = settingsResource.data || {};
  const photos = useApi('/site-photos') || {};
  const volunteers = useVolunteerAreasResource();
  // La baraja no reparte lo que esta página pinta en un lugar propio.
  const vida = useVida(3, [
    'hero_nosotros', 'about_fundadores', 'about_pastores', 'about_servidores', 'about_comunidad', 'about_lideres', 'about_visitanos', 'about_podcast',
    ...volunteers.areas.flatMap(area => [`voluntariado_${area.value}`, `voluntariado_${area.value}_2`]),
  ]);
  // El reparto va por importancia: primero los espacios de «Nosotros», luego
  // los departamentos (que tienen segunda foto a la que recurrir) y al final
  // las dos fotos sueltas junto a las redes.
  const reparto = repartir(vida);
  reparto.aparta(photos.hero_nosotros, photos.about_fundadores, photos.about_pastores);
  const fotos = {
    grande: reparto.toma(photos.about_servidores, photos.about_comunidad),
    chica: photos.about_servidores && photos.about_comunidad ? reparto.toma(photos.about_comunidad) : '',
    casa: reparto.toma(photos.about_visitanos, photos.about_comunidad),
    radio: reparto.toma(photos.about_podcast),
    celulas: reparto.toma(photos.about_lideres, photos.about_comunidad),
  };
  fotos.areas = Object.fromEntries(volunteers.areas.map(area => [area.value, fotoDeArea(reparto, photos, area)]));
  fotos.redes = [reparto.otra(), reparto.otra()];
  return <main>
    <Apertura foto={photos.hero_nosotros} respaldo={RESPALDO} titulo={settings.about_title || 'Nosotros'} bajada={settings.about_intro || ''} />
    {(settingsResource.loading || settingsResource.error) && <div className="s-ancho s-sec"><CollectionStatus loading={settingsResource.loading} label="la información de la iglesia" onRetry={settingsResource.retry} /></div>}
    <Personas settings={settings} photos={photos} />
    <Proposito settings={settings} fotos={fotos} />
    <Servir volunteers={volunteers} fotos={fotos} />
    <Celulas fotos={fotos} />
    <Llegar settings={settings} fotos={fotos} />
    <SocialSection fotos={fotos.redes} />
  </main>;
}
