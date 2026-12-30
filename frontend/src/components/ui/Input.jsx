import { useId } from 'react';
/**
 * Campos de formulario del panel — MODO CLARO estilo Apple.
 * Usan .input-light (index.css): blanco translúcido, hairline navy,
 * anillo acento al enfocar. NO tocar .input-squircle (esa es la del
 * público sobre navy — Field/GlassField de Glass.jsx).
 */

const fieldBase = 'input-light';

// field-* solo sirven para que el panel las dibuje más livianas (index.css);
// las pantallas públicas de ingreso conservan su aspecto.
const labelCls  = 'field-label block text-13 font-bold tracking-tightish text-bg/60 mb-2';
const errorCls  = 'field-note mt-1.5 text-13 font-medium text-rose';
const helperCls = 'field-note mt-1.5 text-13 text-bg/45';




export default function Input({ label, error, helperText, size = 'md', className = '', id, ...props }) {
  const sizeCls = { sm: '!px-3 !py-2', md: '', lg: '!px-4 !py-4' }[size];
  const errCls  = error ? '!border-rose' : '';
  // htmlFor/id: sin esto el <label> es solo texto visual, no asociado al
  // input — rompe lectores de pantalla Y selectores de test getByLabel().
  const generatedId = useId();
  const fieldId = id || generatedId;
  const messageId = `${fieldId}-message`;

  return (
    <div className="w-full">
      {label && <label htmlFor={fieldId} className={labelCls}>{label}</label>}
      <input id={fieldId} aria-invalid={error ? true : undefined} aria-describedby={error || helperText ? messageId : undefined} className={`${fieldBase} ${sizeCls} ${errCls} ${className}`} {...props} />
      {error      && <p id={messageId} className={errorCls}>{typeof error === 'string' ? error : error.message}</p>}
      {helperText && !error && <p id={messageId} className={helperCls}>{helperText}</p>}
    </div>
  );
}

export function Select({ label, error, helperText, options = [], placeholder = 'Selecciona una opción', className = '', id, ...props }) {
  const errCls = error ? '!border-rose' : '';
  const generatedId = useId();
  const fieldId = id || generatedId;
  const messageId = `${fieldId}-message`;

  return (
    <div className="w-full">
      {label && <label htmlFor={fieldId} className={labelCls}>{label}</label>}
      <select
        id={fieldId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || helperText ? messageId : undefined}
        className={`${fieldBase} pr-10 appearance-none cursor-pointer ${errCls} ${className}`}
        style={{
          backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%23475569' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
          backgroundRepeat: 'no-repeat',
          backgroundPosition: 'right 14px center',
          backgroundSize: '14px',
        }}
        {...props}
      >
        <option value="">{placeholder}</option>
        {options.map(({ value, label: optLabel }) => (
          <option key={value} value={value}>{optLabel}</option>
        ))}
      </select>
      {error      && <p id={messageId} className={errorCls}>{typeof error === 'string' ? error : error.message}</p>}
      {helperText && !error && <p id={messageId} className={helperCls}>{helperText}</p>}
    </div>
  );
}

export function Textarea({ label, error, helperText, rows = 4, className = '', id, ...props }) {
  const errCls = error ? '!border-rose' : '';
  const generatedId = useId();
  const fieldId = id || generatedId;
  const messageId = `${fieldId}-message`;

  return (
    <div className="w-full">
      {label && <label htmlFor={fieldId} className={labelCls}>{label}</label>}
      <textarea
        id={fieldId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || helperText ? messageId : undefined}
        rows={rows}
        className={`${fieldBase} resize-none ${errCls} ${className}`}
        {...props}
      />
      {error      && <p id={messageId} className={errorCls}>{typeof error === 'string' ? error : error.message}</p>}
      {helperText && !error && <p id={messageId} className={helperCls}>{helperText}</p>}
    </div>
  );
}
