import { useEffect } from 'react';

// Marca <html> con 'low-tier' en equipos modestos. Ahi el CSS apaga todo
// backdrop-filter (ver "LOW-TIER DEVICE FALLBACKS" en index.css), que es lo
// mas caro del liquid glass.
//
// Se clasifica con navigator.deviceMemory, que solo existe en Chromium: ahi
// estan los Android de poca memoria que este modo protege. Los nucleos por si
// solos no sirven: Safari reporta hardwareConcurrency recortado en todos los
// iPhone, de modo que "4 nucleos o menos" metia a un iPhone nuevo en gama baja.
// Sin dato de memoria no se clasifica y el equipo conserva el cristal.
function isLowTier() {
  const { deviceMemory, hardwareConcurrency } = navigator;
  if (typeof deviceMemory !== 'number') return false;
  return deviceMemory <= 2 || (deviceMemory <= 4 && hardwareConcurrency <= 4);
}

export default function useDeviceTier() {
  useEffect(() => {
    // Accessibility preferences are handled independently in CSS and motion.
    // Reduced motion does not imply reduced transparency or slower hardware.
    document.documentElement.classList.toggle('low-tier', isLowTier());
  }, []);
}
