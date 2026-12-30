/**
 * Chips del panel — MODO CLARO estilo Apple (tinta navy sobre blanco).
 * Un SOLO estilo sobrio (dic-2026): tinte neutro muy tenue con hairline y
 * tinta navy, SIN color semántico. La palabra (Aprobado, Pendiente,
 * Rechazado, Líder…) lleva el significado — "acentos mínimos" pedido por el
 * dueño. `color`/`icon` se aceptan por compatibilidad con llamadores viejos
 * pero ya no cambian el estilo (sin íconos, ago-2026).
 *
 * Chip (default):  assist / status — etiqueta no interactiva
 * FilterChip:      filtro interactivo, estado seleccionado (sin check)
 */
export default function Chip({ color, icon, children, className = '', ...props }) {
  void color;
  void icon;
  return (
    <span
      className={`inline-flex items-center h-7 px-3 rounded-full
        text-12 font-semibold whitespace-nowrap select-none
        bg-bg/6 border border-bg/12 text-bg/70 ${className}`}
      {...props}
    >
      {children}
    </span>
  );
}

export function FilterChip({ selected, count, children, className = '', ...props }) {
  return (
    <button
      type="button"
      aria-pressed={Boolean(selected)}
      className={
        'inline-flex items-center gap-1.5 h-8 px-4 rounded-full border ' +
        'text-13 font-semibold whitespace-nowrap ' +
        'cursor-pointer select-none transition-all duration-200 ' +
        (selected
          ? 'bg-bg text-white border-bg shadow-card '
          : 'bg-transparent text-bg/55 border-bg/15 hover:text-bg hover:bg-bg/5 '
        ) + className
      }
      {...props}
    >
      <span>{children}</span>
      {count != null && (
        <span className={`text-11 ml-0.5 ${selected ? 'opacity-70' : 'opacity-50'}`}>
          {count}
        </span>
      )}
    </button>
  );
}
