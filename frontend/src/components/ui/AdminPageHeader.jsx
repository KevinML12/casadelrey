// Encabezado único del panel — MISMO tamaño, tipo y forma en TODAS las
// pantallas (admin/líder/voluntario). Título editorial con la escala display
// del proyecto (text-d3), subtítulo breve opcional y un espacio para la acción
// principal a la derecha. No usar h1 sueltos con tamaños distintos por página.
export default function AdminPageHeader({ title, meta, children }) {
  return (
    <header className="mb-7 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
      <div className="min-w-0">
        <h1 className="text-d3 text-bg">{title}</h1>
        {meta != null && meta !== "" && (
          <p className="mt-1 text-14 text-bg/45">{meta}</p>
        )}
      </div>
      {children != null && (
        <div className="flex shrink-0 flex-wrap items-center gap-2">{children}</div>
      )}
    </header>
  );
}
