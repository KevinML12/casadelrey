// Lo que se ve mientras llega el código de una página. En el sitio
// público: la página en blanco (o en su oscuro) con tres renglones que
// respiran donde irá el contenido. En el panel: su indicador de siempre.
export default function PageFallback({ panel = false }) {
  if (!panel) return (
    <div className="sitio min-h-screen" role="status" aria-label="Cargando">
      <div className="s-ancho" style={{ paddingTop: 168 }}><div className="s-cargando" aria-hidden="true"><i /><i /><i /></div></div>
    </div>
  );
  return (
    <div className="min-h-screen flex items-center justify-center bg-paper">
      <div className="w-7 h-7 rounded-full border-2 border-t-pri animate-spin border-bg/12" />
    </div>
  );
}
