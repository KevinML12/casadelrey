// Mientras el servidor responde se muestra la forma del contenido (tarjetas
// de vidrio con bloques que respiran) en lugar de un aviso de texto.
export default function CollectionStatus({ loading, label, onRetry }) {
  if (loading) return (
    <div className="my-6" role="status" aria-live="polite">
      <p className="mb-4 text-14 text-white/75">Cargando {label}…</p>
      <div aria-hidden="true" className="grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map(i => (
          <div key={i} className={`liquid-glass rounded-[16px] p-5 ${i > 0 ? 'hidden md:block' : ''}`}>
            <div className="h-36 rounded-[12px] bg-white/10 animate-pulse" />
            <div className="mt-5 h-4 w-4/5 rounded-full bg-white/15 animate-pulse" />
            <div className="mt-3 h-3 w-3/5 rounded-full bg-white/10 animate-pulse" />
            <div className="mt-6 h-10 w-32 rounded-pill bg-white/15 animate-pulse" />
          </div>
        ))}
      </div>
    </div>
  );
  return (
    <div className="liquid-glass rounded-[16px] px-7 py-10 md:px-10 md:py-14 my-6" role="alert" aria-live="polite">
      <p className="text-20 md:text-24 font-bold text-white">No pudimos cargar {label}.</p>
      <p className="mt-3 text-15 text-white/75 max-w-lg leading-relaxed">Inténtalo de nuevo en un momento.</p>
      <button type="button" onClick={onRetry} className="mt-7 rounded-pill bg-white text-bg px-6 py-3 text-14 font-bold focus-ring btn-spring">
        Reintentar
      </button>
    </div>
  );
}
