import { useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import apiClient from '../../lib/apiClient';
import { Campo, Opciones, Plegable, Aviso } from '../ui/Campo';

const CATEGORIES = [
  { value: 'salud', label: 'Salud y Sanidad' },
  { value: 'familia', label: 'Familia' },
  { value: 'trabajo', label: 'Trabajo y Finanzas' },
  { value: 'espiritual', label: 'Crecimiento Espiritual' },
  { value: 'otro', label: 'Otro' },
];
// La categoría es opcional: «Prefiero no indicar» viene elegida y envía vacío.
const CATEGORY_OPTIONS = [{ value: '', label: 'Prefiero no indicar' }, ...CATEGORIES];
const trim = value => value.trim();

export default function PrayerForm() {
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const optionalRef = useRef(null);
  const { register, handleSubmit, formState: { errors, isSubmitting }, reset, setFocus, control, setValue } = useForm({
    defaultValues: { name: '', email: '', category: '', subject: '', message: '' },
  });
  const category = useWatch({ control, name: 'category' });

  const onSubmit = async data => {
    setError('');
    try {
      await apiClient.post('/contact/petition', data);
      setSubmitted(true);
      reset();
    } catch (failure) {
      setError(failure.response?.data?.error || failure.response?.data?.message || 'No se pudo enviar. Conservamos tu petición para que puedas reintentar.');
    }
  };
  const onInvalid = invalid => {
    if (invalid.email && optionalRef.current) {
      optionalRef.current.open = true;
      setFocus('email');
    }
  };

  if (submitted) return (
    <div role="status" className="s-junto__hecho">
      <h2 className="s-h2">Petición recibida.</h2>
      <p className="s-texto">El equipo de la iglesia ya puede leerla y acompañarte en oración.</p>
      <div className="s-botones"><button type="button" onClick={() => { setSubmitted(false); setError(''); }} className="s-cap focus-ring">Enviar otra petición</button></div>
    </div>
  );

  return (
    <form onSubmit={event => handleSubmit(onSubmit, onInvalid)(event)} noValidate aria-label="Petición de oración" className="s-form">
      <fieldset disabled={isSubmitting}>
        <legend className="sr-only">Tu petición</legend>
        <Campo label="Nombre *" autoComplete="name" error={errors.name} maxLength={100} {...register('name', { setValueAs: trim, required: 'Escribe tu nombre.' })} />
        <Campo label="Asunto *" error={errors.subject} maxLength={200} {...register('subject', { setValueAs: trim, required: 'Escribe el asunto.' })} />
        <Campo as="textarea" rows={5} label="Petición *" error={errors.message} maxLength={10000} {...register('message', { setValueAs: trim, required: 'Escribe tu petición.', minLength: { value: 10, message: 'Escribe al menos 10 caracteres.' } })} />
        <Plegable ref={optionalRef} titulo="Datos opcionales">
          <Campo label="Correo electrónico" type="email" autoComplete="email" error={errors.email} maxLength={100} {...register('email', { setValueAs: trim, pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Revisa el correo electrónico.' } })} />
          {/* Opciones a la vista y en texto: Safari pinta un <select> con su
              propio control del sistema, distinto a los demás campos. */}
          <Opciones name="category" label="Categoría" value={category} onChange={event => setValue('category', event.target.value, { shouldDirty: true })} options={CATEGORY_OPTIONS} />
        </Plegable>
        {error && <Aviso>{error}</Aviso>}
        <button type="submit" disabled={isSubmitting} className="s-cap s-cap--ancha s-cap--grande focus-ring">{isSubmitting ? 'Enviando…' : 'Enviar petición'}</button>
      </fieldset>
    </form>
  );
}
