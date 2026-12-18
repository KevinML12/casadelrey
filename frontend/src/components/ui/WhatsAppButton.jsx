import { useApi } from '../../lib/feed';
import { bankInfo } from '../../lib/bankInfo';

// Acceso fijo a WhatsApp en el sitio publico. Solo aparece si el numero esta
// configurado en Configuracion > Depositos y contacto.
export default function WhatsAppButton() {
  const { whatsapp } = bankInfo(useApi('/settings') || {});
  if (!whatsapp) return null;
  return <a
    href={`https://wa.me/${whatsapp}`}
    target="_blank" rel="noopener noreferrer"
    className="liquid-glass btn-spring focus-ring fixed bottom-5 right-5 z-40 inline-flex min-h-12 items-center rounded-pill px-5 py-3 text-14 font-bold text-white md:bottom-8 md:right-8"
    style={{ '--glass-dark-fill': 'linear-gradient(145deg, rgba(10,21,38,.72), rgba(10,21,38,.6))' }}
  >
    Escríbenos por WhatsApp
  </a>;
}
