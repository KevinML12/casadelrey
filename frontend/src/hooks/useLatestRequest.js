import { useCallback, useEffect, useRef } from 'react';

// Para listas que se vuelven a pedir al cambiar de filtro, de página o de
// búsqueda. Las respuestas no llegan en el orden en que se pidieron: si la
// consulta anterior tarda más que la nueva, su resultado pisaba la lista y
// la pantalla quedaba con datos de un filtro que ya no estaba elegido.
//
// Cada consulta pide su marcador al empezar y lo revisa antes de tocar el
// estado; solo la última consulta pedida sigue vigente.
//
//   const latest = useLatestRequest();
//   const load = useCallback(() => {
//     const current = latest();
//     apiClient.get(...).then(r => { if (current()) setRows(r.data); });
//   }, [latest, ...]);
export default function useLatestRequest() {
  const sequence = useRef(0);

  // Al salir de la pantalla ninguna consulta pendiente queda vigente.
  useEffect(() => () => { sequence.current += 1; }, []);

  return useCallback(() => {
    sequence.current += 1;
    const mine = sequence.current;
    return () => mine === sequence.current;
  }, []);
}
