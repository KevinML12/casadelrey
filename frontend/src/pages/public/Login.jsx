import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/useAuth';
import apiClient from '../../lib/apiClient';
import AuthCard, { AuthHeading, AuthField, AuthButton, AuthLink, AuthFooter } from '../../components/ui/AuthCard';

export default function Login() {
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading]   = useState(false);
  const { login } = useAuth();
  const navigate  = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiClient.post('/auth/login', { email, password });
      login(res.data.token, res.data.refresh_token);
      toast.success('¡Bienvenido!');
      const role = res.data.user?.role || '';
      if (role === 'admin')          navigate('/admin');
      else if (role === 'leader')    navigate('/leader');
      else if (role === 'volunteer') navigate('/volunteer/dashboard');
      else                           navigate('/profile');
    } catch (err) {
      toast.error(err.response?.data?.error || err.response?.data?.message || 'Credenciales incorrectas');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCard>
      <AuthHeading title="Bienvenido de vuelta." description="Ingresa con tus credenciales para continuar." />

      <form onSubmit={handleSubmit} className="space-y-4">
        <AuthField
          label="Correo electrónico"
          type="email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          placeholder="tu@correo.com"
          required
        />
        <AuthField
          label="Contraseña"
          type="password"
          value={password}
          onChange={e => setPassword(e.target.value)}
          placeholder="••••••••"
          required
        />
        <div className="text-right">
          <AuthLink to="/forgot-password">¿Olvidaste tu contraseña?</AuthLink>
        </div>
        <AuthButton type="submit" disabled={loading} className="w-full">
          {loading ? 'Ingresando…' : 'Ingresar'}
        </AuthButton>
      </form>

      <AuthFooter>
        ¿No tienes cuenta?{' '}
        <AuthLink to="/register" strong>Regístrate</AuthLink>
      </AuthFooter>
    </AuthCard>
  );
}
