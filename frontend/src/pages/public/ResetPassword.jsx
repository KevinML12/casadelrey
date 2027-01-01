import { useState } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/useAuth';
import AuthCard, { AuthField, AuthButton } from '../../components/ui/AuthCard';

export default function ResetPassword() {
  const [password, setPassword] = useState('');
  const [confirm,  setConfirm]  = useState('');
  const [loading,  setLoading]  = useState(false);
  const { resetPassword } = useAuth();
  const { token: pathToken } = useParams();
  const [params] = useSearchParams();
  const token = pathToken || params.get('token');
  const navigate   = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password !== confirm) { toast.error('Las contraseñas no coinciden'); return; }
    if (password.length < 10)  { toast.error('Mínimo 10 caracteres'); return; }
    setLoading(true);
    const { success, error } = await resetPassword(token, password);
    setLoading(false);
    if (success) { toast.success('Contraseña actualizada'); navigate('/login'); }
    else toast.error(error);
  };

  return (
    <AuthCard title="Nueva contraseña" description="Elige una contraseña segura para tu cuenta.">
      <form onSubmit={handleSubmit} className="s-form">
        <AuthField
          label="Nueva contraseña"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={e => setPassword(e.target.value)}
          placeholder="••••••••"
          helperText="Mínimo 10 caracteres"
          required
        />
        <AuthField
          label="Confirmar contraseña"
          type="password"
          autoComplete="new-password"
          value={confirm}
          onChange={e => setConfirm(e.target.value)}
          placeholder="••••••••"
          required
        />
        <AuthButton type="submit" disabled={loading} className="s-cap--ancha s-cap--grande">
          {loading ? 'Guardando…' : 'Guardar contraseña'}
        </AuthButton>
      </form>
    </AuthCard>
  );
}
