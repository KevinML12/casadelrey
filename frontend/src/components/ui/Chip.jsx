/**
 * Chips del panel — MODO CLARO estilo Apple (tinta navy sobre blanco).
 * Pastillas con tinte suave del color semántico, exclusivas del panel.
 * Sin íconos a propósito (ago-2026) -- el color+texto ya distingue el
 * estado/selección, `icon` se ignora si algún caller viejo aún lo pasa.
 *
 * Chip (default):  assist / status — etiqueta no interactiva
 * FilterChip:      filtro interactivo, estado seleccionado (sin check)
 */
const colorMap = {
  default:   'bg-bg/6 border border-bg/12 text-bg/70',
  primary:   'bg-acento/12 border border-acento/25 text-acento',
  secondary: 'bg-bg/6 border border-bg/12 text-bg',
  tertiary:  'bg-acento/10 border border-acento/20 text-acento',
  error:     'bg-rose/10 border border-rose/25 text-rose',
};

export default function Chip({ color = 'default', children, className = '', ...props }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 h-7 px-3 rounded-full
        text-12 font-semibold whitespace-nowrap select-none
        ${colorMap[color]} ${className}`}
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
