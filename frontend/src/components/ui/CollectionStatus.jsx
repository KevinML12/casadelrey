// Mientras el servidor responde: tres renglones que respiran, sin cajas.
// Si falla: una línea y la forma de reintentar.
export default function CollectionStatus({ loading, label, onRetry }) {
  if (loading) return (
    <div role="status" aria-live="polite">
      <p className="s-estado">Cargando {label}…</p>
      <div aria-hidden="true" className="s-cargando"><i /><i /><i /></div>
    </div>
  );
  return (
    <div className="s-vacio" role="alert" aria-live="polite">
      <p className="s-h3">No pudimos cargar {label}.</p>
      <p className="s-texto">Inténtalo de nuevo en un momento.</p>
      <div className="s-botones"><button type="button" onClick={onRetry} className="s-cap s-cap--linea focus-ring">Reintentar</button></div>
    </div>
  );
}
