// Encabezado único del panel: mismo tamaño, letra y lugar en todas las
// pantallas. El título es el mismo nombre que tiene el apartado en el menú
// (src/lib/panelNav.js). `meta` es un dato breve, no una explicación.
export default function AdminPageHeader({ title, meta, children }) {
  return (
    <header className="mb-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        <h1 className="text-24 font-semibold leading-tight tracking-[-0.7px] text-bg sm:text-30">{title}</h1>
        {meta && <p className="mt-1 text-14 text-bg/65">{meta}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </header>
  );
}
