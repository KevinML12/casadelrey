import DonationCard from '../../components/sections/DonationCard';
import Apertura from '../../components/ui/Apertura';
import Foto from '../../components/ui/Foto';
import Brote, { Pieza } from '../../components/ui/Brote';
import { Plegable } from '../../components/ui/Campo';
import { useDonationPurposes } from '../../lib/donationPurposes';
import { useSitePhoto } from '../../lib/feed';
import { useVida } from '../../lib/vida';

const RESPALDO = '/images/public_bg_donaciones.jpg';

// Dar: la operación va en pasos, a la izquierda, en la página misma. A la
// derecha, una foto de la iglesia que sube a montarse sobre la apertura y,
// debajo, los destinos explicados para quien quiera leerlos antes.
export default function DonatePage() {
  const purposes = useDonationPurposes();
  const photo = useSitePhoto('hero_donar', RESPALDO);
  const formPhoto = useSitePhoto('donar_seccion', '');
  const vida = useVida(8, [photo, formPhoto]);
  return (
    <main>
      <Apertura foto={photo} respaldo={RESPALDO} titulo="Tu generosidad transforma." bajada="Elige un destino y la forma de aportar. Si realizas un depósito, el equipo revisará tu comprobante antes de confirmar el importe." />
      <div className="s-ancho s-malla s-dar">
        <section aria-label="Formulario de donación" className="s-dar__form"><DonationCard /></section>
        <aside className="s-dar__lado">
          <Pieza fuerza={16} desde="derecha" className="s-dar__foto"><Foto src={formPhoto || vida(0)} sizes="(max-width: 720px) 80vw, 360px" /></Pieza>
          <Brote>
            <Plegable titulo="Conocer los destinos" className="s-plegable--fin">
              {purposes.map(item => (
                <div key={item.value}>
                  <h2 className="s-filas__nombre">{item.title}</h2>
                  <p className="s-filas__dato">{item.description}</p>
                </div>
              ))}
            </Plegable>
          </Brote>
        </aside>
      </div>
    </main>
  );
}
