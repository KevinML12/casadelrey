import { useApi } from './feed';
import { bankInfo } from './bankInfo';

// Datos bancarios administrables (GET /settings). Compartido por Donar,
// Comprobante y el banner de pago de Eventos.
export function useBankInfo() {
  return bankInfo(useApi('/settings') || {});
}
