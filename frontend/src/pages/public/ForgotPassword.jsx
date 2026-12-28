import { useState } from 'react';
import { useAuth } from '../../context/useAuth';
import AuthCard, { AuthHeading, AuthText, AuthField, AuthButton, AuthLink, AuthFooter } from '../../components/ui/AuthCard';

export default function ForgotPassword() {
  const [email, setEmail]         = useState('');
  const [loading, setLoading]     = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const { forgotPassword } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    await forgotPassword(email);
    setLoading(false);
    setSubmitted(true);
  };

  return (
    <AuthCard>
      {submitted ? (
        <>
          <AuthHeading title="Correo enviado" />
          <AuthText>
            Si <span className="font-semibold">{email}</span> está registrado, recibirás
            un enlace para restablecer tu contraseña en unos minutos.
          </AuthText>
          <AuthButton to="/login" className="mt-7">Volver a iniciar sesión</AuthButton>
        </>
      ) : (
        <>
          <AuthHeading title="Recuperar contraseña" description="Ingresa tu correo y te enviamos un enlace de recuperación." />
          <form onSubmit={handleSubmit} className="space-y-4">
            <AuthField
              label="Correo electrónico"
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="tu@correo.com"
              required
            />
            <AuthButton type="submit" disabled={loading} className="w-full">
              {loading ? 'Enviando…' : 'Enviar enlace'}
            </AuthButton>
          </form>
          <AuthFooter>
            <AuthLink to="/login">Volver a iniciar sesión</AuthLink>
          </AuthFooter>
        </>
      )}
    </AuthCard>
  );
}
