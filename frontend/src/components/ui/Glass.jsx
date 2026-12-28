// ============================================================
//  Casa del Rey — Liquid Glass LIGHT primitives
//  Badge · GlassButton · Field · Surface
//  Apple HIG · Lienzo blanco · Squircles · Spring physics
// ============================================================

import { forwardRef, useId } from 'react';

/* ---------- Pill badge (chip) — sapphire tint. Sin ícono a propósito
   (ago-2026) -- solo texto, `icon` se ignora si algún caller viejo aún
   lo pasa. ---------- */
export function Badge({ children, className = '', tone = 'acento' }) {
  const styles = tone === 'acento'
    ? 'bg-acento-soft text-acento-hov'
    : 'bg-bg-soft text-ink';
  return (
    <span className={`inline-flex items-center gap-2 rounded-pill px-3.5 py-1.5 text-12 font-bold tracking-tightish ${styles} ${className}`}>
      <span>{children}</span>
    </span>
  );
}

/* ---------- Pill button (lenguaje actual del sitio) ----------
   Antes: relleno bg-acento plano + rounded-sm — sobreviviente del
   sistema S9 viejo, se leía "botón genérico de IA". La guía es clara:
   el material ES el acento, nada de colores planos. El primario del
   sitio es el pill BLANCO (como en el hero/Login), el secundario es
   cristal con borde. */
// Sin íconos a propósito (pedido del usuario, ago-2026): el botón es solo
// texto -- ni siquiera la flechita que se deslizaba al hover. La prop
// `icon` se conserva en la firma por compatibilidad con callers viejos
// (si alguno todavía la pasa, se ignora en silencio) pero ya no renderiza
// nada; no queda ningún <Icon> en el componente.
export const GlassButton = forwardRef(function GlassButton(
  { children, variant = 'primary', className = '', as: As = 'button', ...props },
  ref,
) {
  const base = 'group inline-flex min-h-11 max-w-full items-center justify-center gap-2 rounded-pill text-center whitespace-normal font-bold tracking-tightish btn-spring select-none cursor-pointer focus-ring disabled:opacity-50 disabled:cursor-not-allowed';
  const variants = {
    // Primario — pill blanco sobre navy (el CTA estándar del sitio)
    primary: 'px-6 py-3.5 text-15 text-bg bg-white shadow-card hover:shadow-card-lg',
    // Cristal — vidrio con borde, texto blanco
    glass:   'px-6 py-3.5 text-15 text-white liquid-glass liquid-glass--button',
    // Ghost — mínimo
    ghost:   'px-5 py-2.5 text-14 text-white/60 hover:text-white hover:bg-white/5',
  };
  return (
    <As ref={ref} className={`${base} ${variants[variant] || variants.primary} ${className}`} {...props}>
      {children}
    </As>
  );
});

/* ---------- Campo de formulario público (sobre cristal/navy) ----------
   Para páginas públicas (auth, formularios sobre .liquid-glass). El
   Input de ui/Input.jsx es Material Design 3 y es EXCLUSIVO del panel
   admin — no mezclarlo en el público (docs/DISENO_LIQUID_GLASS.md §1). */
const glassFieldStyle = {
  background: 'rgba(255,255,255,0.05)',
  borderColor: 'rgba(255,255,255,0.12)',
  color: '#fff',
};

export function GlassField({ label, error, helperText, className = '', id, ...props }) {
  const generatedId = useId();
  const fieldId = id || generatedId;
  const descriptionId = `${fieldId}-description`;
  return (
    <div className="block text-left">
      {label && <label htmlFor={fieldId} className="block text-13 font-semibold text-white/60 mb-2">{label}</label>}
      <input id={fieldId} aria-invalid={error ? true : undefined} aria-describedby={error || helperText ? descriptionId : undefined} className={`input-squircle ${className}`} style={glassFieldStyle} {...props} />
      {error && <span id={descriptionId} className="block text-13 font-medium text-rose mt-1.5">{error}</span>}
      {helperText && !error && <span id={descriptionId} className="block text-13 text-white/40 mt-1.5">{helperText}</span>}
    </div>
  );
}

/* ---------- Form field (input/select/textarea) ---------- */
export function Field({ label, type = 'text', name, value, onChange, error, placeholder, as = 'input', children, ...rest }) {
  const cls = `input-squircle ${error ? '!border-rose' : ''}`;
  return (
    <label className="block">
      <span className="block mb-2 text-13 font-bold tracking-tightish text-ink-2">{label}</span>
      {as === 'select' ? (
        <select name={name} value={value} onChange={onChange} className={`${cls} appearance-none cursor-pointer pr-10`} {...rest}>
          {children}
        </select>
      ) : as === 'textarea' ? (
        <textarea name={name} value={value} onChange={onChange} placeholder={placeholder} rows={4} className={`${cls} resize-none`} {...rest} />
      ) : (
        <input type={type} name={name} value={value} onChange={onChange} placeholder={placeholder} className={cls} {...rest} />
      )}
      {error && <span className="mt-1.5 block text-13 text-rose font-bold">{error}</span>}
    </label>
  );
}

/* ---------- Form field, variante CLARA (formularios públicos sobre una
   card .glass-light -- Donar, Oración, Conéctate, Comprobante) ----------
   Antes esos 4 formularios pedían prestada `.input-light`, la clase del
   panel admin (index.css la documenta como tal), cada uno reimplementando
   su propio `fieldCls`/label local a mano -- funcionaba visualmente porque
   la clase en sí es correcta para un fondo claro, pero mezclaba el
   vocabulario del panel dentro del sitio público y dejó 4 copias casi
   idénticas del mismo campo. `FieldLight` centraliza eso en un componente
   propio del público (mismo patrón que `Field`, mismo `.input-light`) sin
   pedir prestado `components/ui/Input.jsx` del admin.
   Nota importante conservada de los comentarios que reemplaza: el fondo
   NO puede bajarse a algo translúcido tipo `bg-bg/4` -- el navegador pinta
   el fondo nativo de inputs/selects OSCURO cuando `color-scheme:dark` está
   activo en el `<html>` (todo el sitio público lo tiene), y una opacidad
   baja no lo tapa -- el campo se ve gris oscuro sólido en vez de claro.
   Bug real encontrado en producción; `.input-light` (blanco ~75% opaco) es
   lo mínimo que lo cubre de forma confiable. */
export function FieldLight({ label, type = 'text', name, value, onChange, error, placeholder, as = 'input', children, id, ...rest }) {
  const cls = `input-light ${error ? '!border-rose' : ''}`;
  const generatedId = useId();
  const fieldId = id || generatedId;
  const messageId = `${fieldId}-error`;
  // error acepta string simple O el objeto {message} que devuelve
  // react-hook-form (PrayerForm.jsx) -- mismo criterio que ya usa
  // components/ui/Input.jsx del panel.
  const errorMsg = typeof error === 'string' ? error : error?.message;
  return (
    <div className="block [color-scheme:light]">
      <label htmlFor={fieldId} className="block mb-2 text-13 font-bold tracking-tightish text-bg/60">{label}</label>
      {as === 'select' ? (
        <select id={fieldId} aria-invalid={errorMsg ? true : undefined} aria-describedby={errorMsg ? messageId : undefined} name={name} value={value} onChange={onChange} className={`${cls} cursor-pointer pr-4`} {...rest}>
          {children}
        </select>
      ) : as === 'textarea' ? (
        <textarea id={fieldId} aria-invalid={errorMsg ? true : undefined} aria-describedby={errorMsg ? messageId : undefined} name={name} value={value} onChange={onChange} placeholder={placeholder} rows={4} className={`${cls} resize-none`} {...rest} />
      ) : (
        <input id={fieldId} aria-invalid={errorMsg ? true : undefined} aria-describedby={errorMsg ? messageId : undefined} type={type} name={name} value={value} onChange={onChange} placeholder={placeholder} className={cls} {...rest} />
      )}
      {errorMsg && <span id={messageId} className="mt-1.5 block text-13 text-rose font-bold">{errorMsg}</span>}
    </div>
  );
}

/* ── ChoiceLight ──
   Unas pocas opciones, todas a la vista y en texto, sobre la ficha clara.
   Reemplaza al <select> cuando las opciones caben en pantalla: Safari pinta
   el <select> con su propio control del sistema (bajo, blanco, con flechas)
   y no acepta el estilo de los demás campos, así que el formulario se veía
   con un control ajeno en medio. Aquí cada opción es un radio nativo (teclado
   y lector de pantalla intactos) con su texto como única superficie visible:
   sin flecha, sin ícono, y se elige con un toque en vez de dos. */
export function ChoiceLight({ label, name, value, onChange, options, required = false }) {
  return (
    <fieldset className="[color-scheme:light]">
      <legend className="block mb-2 text-13 font-bold tracking-tightish text-bg/60">{label}</legend>
      <div role="radiogroup" aria-required={required || undefined} className="flex flex-wrap gap-2">
        {options.map(option => (
          <label key={option.value} className="cursor-pointer">
            <input type="radio" className="peer sr-only" name={name} value={option.value} checked={value === option.value} onChange={onChange} />
            <span className="inline-flex min-h-11 items-center rounded-[12px] border border-bg/12 bg-white/75 px-4 py-2 text-15 text-bg transition-colors duration-150 peer-checked:border-bg peer-checked:bg-bg peer-checked:font-semibold peer-checked:text-white peer-focus-visible:border-acento peer-focus-visible:shadow-[var(--sh-ring)] [@media(hover:hover)]:hover:border-bg/35">{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
