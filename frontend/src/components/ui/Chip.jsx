// Estado: un punto neutro y la palabra, sin pastilla ni color. `color` e
// `icon` se aceptan por llamadores viejos, pero no cambian nada.
// eslint-disable-next-line no-unused-vars
export default function Chip({ color, icon, children, className = '', ...props }) {
  return (
    <span className={`inline-flex items-center gap-2 whitespace-nowrap text-14 text-bg/65 ${className}`} {...props}>
      <i aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-bg/35" />
      <span>{children}</span>
    </span>
  );
}

// Filtro dentro de una página. Un solo aspecto en todo el panel.
export function FilterChip({ selected, count, children, className = '', ...props }) {
  return (
    <button
      type="button"
      aria-pressed={Boolean(selected)}
      className={`focus-ring inline-flex min-h-10 cursor-pointer select-none items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-14 transition-colors duration-150 sm:px-4 ${selected ? 'bg-bg/[0.07] font-medium text-bg' : 'text-bg/65 hover:text-bg'} ${className}`}
      {...props}
    >
      <span>{children}</span>
      {count != null && <span className="text-12 text-bg/65">{count}</span>}
    </button>
  );
}
