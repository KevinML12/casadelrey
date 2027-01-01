// ============================================================
//  Register — no hay auto-registro (las cuentas las crea un líder o
//  admin), así que esta página EXPLICA el camino en tres pasos en vez de
//  pedir datos. Foto administrable en el espacio hero_registro.
// ============================================================
import { Link } from 'react-router-dom';
import Apertura from '../../components/ui/Apertura';
import Foto from '../../components/ui/Foto';
import { BroteLista, BroteItem, Pieza, Iman } from '../../components/ui/Brote';
import { useSitePhoto } from '../../lib/feed';
import { useVida } from '../../lib/vida';

const PASOS = [
  {
    title: 'Habla con tu líder',
    desc: 'Tu líder de célula o el equipo de la iglesia piden tu acceso.',
    // El directorio de líderes vive en Células: foto + WhatsApp directo
    cta: { label: 'Comunícate', to: '/celulas' },
  },
  {
    title: 'Te crean la cuenta',
    desc: 'Un líder o administrador la crea con tu correo.',
  },
  {
    title: 'Ingresa y listo',
    desc: 'Entras con tu correo y encuentras tu espacio.',
  },
];

export default function Register() {
  const bg = useSitePhoto('hero_registro', '/images/bg-registro.jpg');
  const vida = useVida(5, [bg]);

  return (
    <main>
      <Apertura foto={bg} respaldo="/images/bg-registro.jpg" titulo="Obtener una cuenta." bajada="Son tres pasos — y el primero no es un formulario.">
        <Iman><Link to="/login" className="s-cap s-cap--blanca focus-ring">Ya tengo cuenta · Ingresar</Link></Iman>
        <Iman><Link to="/volunteering" className="s-cap s-cap--vidrio focus-ring">Quiero servir como voluntario</Link></Iman>
      </Apertura>
      <div className="s-ancho s-malla s-junto s-junto--espejo">
        <div className="s-junto__form">
          <BroteLista className="s-filas s-numerada">
            {PASOS.map((paso, index) => (
              <BroteItem key={paso.title}>
                <p className="s-numerada__n" aria-hidden="true">{index + 1}</p>
                <div>
                  <h2 className="s-filas__nombre">{paso.title}</h2>
                  <p className="s-filas__dato">{paso.desc}</p>
                </div>
                {paso.cta ? <Link to={paso.cta.to} className="s-enlace focus-ring">{paso.cta.label}</Link> : <span />}
              </BroteItem>
            ))}
          </BroteLista>
        </div>
        <div className="s-junto__fotos">
          <Pieza fuerza={14} desde="izquierda"><Foto src={vida(0)} sizes="(max-width: 720px) 70vw, 420px" /></Pieza>
          <Pieza fuerza={34} delay={0.25} desde="abajo" className="s-montada s-junto__chica"><Foto src={vida(1)} sizes="(max-width: 720px) 40vw, 220px" /></Pieza>
        </div>
      </div>
    </main>
  );
}
