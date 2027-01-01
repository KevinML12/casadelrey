import AuthCard, { AuthButton } from '../../components/ui/AuthCard';

export default function PaymentSuccess() {
  return (
    <AuthCard
      aviso
      title="¡Donación registrada!"
      description="Gracias por tu generosidad. Un coordinador se comunicará contigo para confirmar el proceso."
      note="Dios multiplica cada semilla sembrada con fe."
    >
      <AuthButton to="/">Volver al inicio</AuthButton>
      <AuthButton to="/donate" secondary>Donar de nuevo</AuthButton>
    </AuthCard>
  );
}
