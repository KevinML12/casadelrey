import { useState } from 'react';
import { Link } from 'react-router-dom';
import apiClient from '../../lib/apiClient';
import Apertura from '../../components/ui/Apertura';
import Foto from '../../components/ui/Foto';
import Brote, { Pieza } from '../../components/ui/Brote';
import { Campo, Opciones, Plegable, Aviso } from '../../components/ui/Campo';
import { useSitePhoto } from '../../lib/feed';
import { useVida } from '../../lib/vida';
import { useBankInfo } from '../../lib/useBankInfo';

const CATEGORIES = [
  { value: 'primera_vez', label: 'Es mi primera vez' },
  { value: 'reconciliado', label: 'Vuelvo después de un tiempo' },
  { value: 'busco_celula', label: 'Busco una célula' },
];
const HOW_FOUND = [
  { value: '', label: 'Prefiero no indicar' },
  { value: 'invitacion', label: 'Invitación de un amigo' },
  { value: 'redes', label: 'Redes sociales' },
  { value: 'publicidad', label: 'Publicidad' },
  { value: 'otro', label: 'Otro' },
];
const RESPALDO = '/images/backgrounds/congregacion.webp';

// Conéctate: la foto abre la página y el formulario va debajo, en la
// página misma, junto a dos fotos de la iglesia que suben a montarse sobre
// la apertura. Nombre, teléfono y motivo se piden de frente; lo demás es
// opcional y queda plegado.
export default function ConnectPage() {
  const photo = useSitePhoto('hero_conectate', RESPALDO);
  const vida = useVida(2, [photo]);
  const [form, setForm] = useState({ name: '', phone: '', email: '', category: '', how_found: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const { whatsapp } = useBankInfo();
  const set = key => event => setForm(previous => ({ ...previous, [key]: event.target.value }));
  const submit = async event => {
    event.preventDefault();
    if (loading) return;
    if (!form.name.trim() || !form.phone.trim() || !form.category) {
      setError('Escribe tu nombre, teléfono y elige qué te trae por aquí.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await apiClient.post('/connect-cards', {
        ...form,
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
      });
      setDone(true);
    } catch (failure) {
      setError(failure.response?.data?.error || 'No se pudo enviar. Conservamos tus datos para que puedas reintentar.');
    } finally {
      setLoading(false);
    }
  };
  return (
    <main>
      <Apertura forma="baja" foto={photo} respaldo={RESPALDO} titulo="Conéctate" bajada="Déjanos tus datos para que podamos contactarte." />
      <div className="s-ancho s-malla s-junto">
        <Brote className="s-junto__form">
          {done ? (
            <div role="status" className="s-junto__hecho">
              <h2 className="s-h2">Ya recibimos tus datos.</h2>
              <p className="s-texto">El equipo se pondrá en contacto contigo por teléfono o WhatsApp.</p>
              <div className="s-botones"><Link to="/" className="s-cap focus-ring">Volver al inicio</Link></div>
            </div>
          ) : (
            <form onSubmit={submit} aria-label="Formulario de conexión" className="s-form">
              <fieldset disabled={loading}>
                <legend className="sr-only">Datos de contacto</legend>
                <Campo name="name" autoComplete="name" label="Nombre *" value={form.name} onChange={set('name')} maxLength={100} placeholder="Tu nombre completo" required />
                <Campo name="phone" type="tel" autoComplete="tel" inputMode="tel" label="Teléfono *" value={form.phone} onChange={set('phone')} maxLength={30} placeholder="Tu número o WhatsApp" required />
                <Opciones name="category" label="¿Qué te trae por aquí? *" value={form.category} onChange={set('category')} options={CATEGORIES} required />
                <Plegable titulo="Más información (opcional)">
                  <Campo name="email" autoComplete="email" type="email" label="Correo" value={form.email} onChange={set('email')} maxLength={100} placeholder="tu@correo.com" />
                  <Opciones name="how_found" label="¿Cómo nos conociste?" value={form.how_found} onChange={set('how_found')} options={HOW_FOUND} />
                </Plegable>
                {error && <Aviso>{error}</Aviso>}
                <button type="submit" disabled={loading} className="s-cap s-cap--ancha s-cap--grande focus-ring">{loading ? 'Enviando…' : 'Enviar'}</button>
                {whatsapp && (
                  <p className="s-form__pie">
                    ¿Prefieres escribirnos?{' '}
                    <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer" className="focus-ring inline-flex min-h-11 items-center rounded-[8px]">WhatsApp</a>
                  </p>
                )}
              </fieldset>
            </form>
          )}
        </Brote>
        <div className="s-junto__fotos">
          <Pieza fuerza={14} desde="abajo"><Foto src={vida(0)} sizes="(max-width: 720px) 70vw, 440px" /></Pieza>
          <Pieza fuerza={36} delay={0.25} desde="izquierda" className="s-montada s-junto__chica"><Foto src={vida(1)} sizes="(max-width: 720px) 40vw, 230px" /></Pieza>
        </div>
      </div>
    </main>
  );
}
