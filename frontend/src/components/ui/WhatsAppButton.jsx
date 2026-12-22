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
    className="liquid-glass liquid-glass--float btn-spring focus-ring fixed bottom-5 right-5 z-40 inline-flex min-h-12 items-center rounded-pill px-5 py-3 text-14 font-bold text-white md:bottom-8 md:right-8"
  >
    {/* En movil solo se ve "WhatsApp": la frase completa ocupaba mas de media
        pantalla sobre el contenido. El nombre accesible no cambia. Va todo
        en un solo hijo: como elementos flex sueltos se perderia el espacio
        entre las dos partes de la frase. */}
    <span><span className="sr-only sm:not-sr-only">Escríbenos por </span>WhatsApp</span>
  </a>;
}
