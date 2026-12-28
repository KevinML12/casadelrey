import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import apiClient from '../../lib/apiClient';
import AuthCard, { AuthHeading, AuthButton } from '../../components/ui/AuthCard';

export default function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [status,  setStatus]  = useState('loading');
  const [message, setMessage] = useState('');
  const verification = useRef(null);

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('Falta el token de verificación.');
      return;
    }
    // The link is single-use. Reuse its in-flight request when React checks
    // effect cleanup, so a second response cannot overwrite a successful one.
    let active = true;
    setStatus('loading');
    if (verification.current?.token !== token) verification.current = {
      token, request: apiClient.get('/auth/verify-email', { params: { token } }),
    };
    verification.current.request
      .then(res => {
        if (!active) return;
        setStatus('success');
        setMessage(res.data?.message || 'Correo verificado correctamente.');
      })
      .catch(err => {
        if (!active) return;
        setStatus('error');
        setMessage(err.response?.data?.error || 'Token inválido o expirado.');
      });
    return () => { active = false; };
  }, [token]);

  const done = status === 'success' || status === 'error';
  return (
    <AuthCard>
      <AuthHeading
        title={status === 'loading' ? 'Verificando…' : status === 'success' ? '¡Correo verificado!' : 'Error de verificación'}
        description={done ? message : 'Un momento, por favor.'}
      />
      {done && <AuthButton to="/login">Ir a iniciar sesión</AuthButton>}
    </AuthCard>
  );
}
