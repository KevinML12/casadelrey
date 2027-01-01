import { useState } from 'react';
import { useAuth } from '../../context/useAuth';
import AuthCard, { AuthField, AuthButton, AuthLink, AuthFooter } from '../../components/ui/AuthCard';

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

  if (submitted) return (
    <AuthCard aviso title="Correo enviado" description={`Si ${email} está registrado, recibirás un enlace para restablecer tu contraseña en unos minutos.`}>
      <AuthButton to="/login">Volver a iniciar sesión</AuthButton>
    </AuthCard>
  );

  return (
    <AuthCard title="Recuperar contraseña" description="Ingresa tu correo y te enviamos un enlace de recuperación.">
      <form onSubmit={handleSubmit} className="s-form">
        <AuthField
          label="Correo electrónico"
          type="email"
          autoComplete="email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          placeholder="tu@correo.com"
          required
        />
        <AuthButton type="submit" disabled={loading} className="s-cap--ancha s-cap--grande">
          {loading ? 'Enviando…' : 'Enviar enlace'}
        </AuthButton>
      </form>
      <AuthFooter>
        <AuthLink to="/login">Volver a iniciar sesión</AuthLink>
      </AuthFooter>
    </AuthCard>
  );
}
