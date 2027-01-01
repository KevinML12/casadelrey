import PrayerForm from '../../components/sections/PrayerForm';
import Apertura from '../../components/ui/Apertura';
import Foto from '../../components/ui/Foto';
import Brote, { Pieza } from '../../components/ui/Brote';
import { useSitePhoto } from '../../lib/feed';
import { useVida } from '../../lib/vida';

const RESPALDO = '/images/backgrounds/congregacion.webp';

// Oración: al revés que Conéctate. Las fotos a la izquierda, más anchas,
// y la petición a la derecha. Una sola explicación de privacidad, arriba.
export default function PrayerPage() {
  const photo = useSitePhoto('hero_oracion', RESPALDO);
  const vida = useVida(6, [photo]);
  return (
    <main>
      <Apertura forma="baja" foto={photo} respaldo={RESPALDO} titulo="Oración" bajada="Comparte tu petición de forma privada con el equipo de la iglesia." />
      <div className="s-ancho s-malla s-junto s-junto--espejo s-junto--apaisada">
        <Brote className="s-junto__form"><PrayerForm /></Brote>
        <div className="s-junto__fotos">
          <Pieza fuerza={12} desde="izquierda"><Foto src={vida(0)} sizes="(max-width: 720px) 74vw, 440px" /></Pieza>
          <Pieza fuerza={38} delay={0.25} desde="arriba" className="s-montada s-junto__chica"><Foto src={vida(1)} sizes="(max-width: 720px) 40vw, 230px" /></Pieza>
        </div>
      </div>
    </main>
  );
}
