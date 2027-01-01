import { useId } from 'react';

// ════════════════════════════════════════════════════════════════════
//  Formularios del sitio público
//
//  El formulario vive en la página, no dentro de una tarjeta. Lo único con
//  borde es aquello donde se escribe o se elige (ver «Formularios» en
//  styles/sitio-piezas.css). Los campos del panel son otros: ui/Input.jsx.
// ════════════════════════════════════════════════════════════════════

// Un campo con su rótulo arriba y, debajo, la ayuda o el error.
// `error` acepta un texto o el objeto { message } de react-hook-form.
export function Campo({ label, error, helperText, as = 'input', type = 'text', id, className = '', children, ...rest }) {
  const generado = useId();
  const campoId = id || generado;
  const notaId = `${campoId}-nota`;
  const mensaje = typeof error === 'string' ? error : error?.message;
  const Caja = as;
  return <div className="s-campo">
    {label && <label htmlFor={campoId} className="s-campo__rotulo">{label}</label>}
    <Caja
      id={campoId}
      className={`s-campo__caja ${className}`}
      aria-invalid={mensaje ? true : undefined}
      aria-describedby={mensaje || helperText ? notaId : undefined}
      {...(as === 'input' ? { type } : {})}
      {...(as === 'textarea' ? { rows: 4 } : {})}
      {...rest}
    >{as === 'select' ? children : undefined}</Caja>
    {mensaje
      ? <p id={notaId} className="s-campo__nota s-campo__nota--error">{mensaje}</p>
      : helperText ? <p id={notaId} className="s-campo__nota">{helperText}</p> : null}
  </div>;
}

// Unas pocas opciones, todas a la vista y en texto. Cada una es un radio
// nativo (teclado y lector de pantalla intactos): se elige con un toque, y
// no hay un <select> del sistema en medio del formulario.
export function Opciones({ label, name, value, onChange, options, required = false }) {
  return <fieldset className="s-opciones">
    <legend>{label}</legend>
    <div role="radiogroup" aria-required={required || undefined} className="s-opciones__lista">
      {options.map(option => <label key={option.value} className="s-opcion">
        <input type="radio" className="sr-only" name={name} value={option.value} checked={value === option.value} onChange={onChange} />
        <span>{option.label}</span>
      </label>)}
    </div>
  </fieldset>;
}

// Lo opcional, guardado detrás de un renglón que dice «Mostrar» / «Ocultar».
export function Plegable({ titulo, className = '', children, ...rest }) {
  return <details className={`s-plegable ${className}`} {...rest}>
    <summary>
      <span>{titulo}</span>
      <span aria-hidden="true" className="s-plegable__ver s-plegable__ver--abrir">Mostrar</span>
      <span aria-hidden="true" className="s-plegable__ver s-plegable__ver--cerrar">Ocultar</span>
    </summary>
    <div className="s-plegable__cuerpo">{children}</div>
  </details>;
}

// Un aviso dentro del formulario: un filete de color y el texto. Sin caja.
//   tono: 'error' (por defecto, se anuncia como alerta) · 'bien' · 'nota'
export function Aviso({ tono = 'error', className = '', children, ...rest }) {
  return <p role={tono === 'error' ? 'alert' : 'status'} className={`s-aviso ${tono === 'error' ? '' : `s-aviso--${tono}`} ${className}`} {...rest}>{children}</p>;
}
