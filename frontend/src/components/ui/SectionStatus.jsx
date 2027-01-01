// Carga y error de un apartado del sitio público, en la misma voz callada
// que el resto: una línea de texto y, si falló, cómo reintentar. Sin caja.
export default function SectionStatus({ resource, label }) {
  if (resource.loading) return <p role="status" aria-live="polite" className="s-estado">Cargando {label}…</p>;
  return <div role="alert" aria-live="polite" className="s-estado">
    <p>No pudimos cargar {label}. Inténtalo de nuevo en un momento.</p>
    <button type="button" onClick={resource.retry} className="s-enlace focus-ring">Reintentar</button>
  </div>;
}
