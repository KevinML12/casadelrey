import AuthCard, { AuthHeading, AuthText, AuthButton } from '../../components/ui/AuthCard';

export default function PaymentSuccess() {
  return (
    <AuthCard>
      <AuthHeading title="¡Donación registrada!" description="Gracias por tu generosidad. Un coordinador se comunicará contigo para confirmar el proceso." />
      <AuthText quiet>Dios multiplica cada semilla sembrada con fe.</AuthText>
      <div className="mt-7 flex flex-col sm:flex-row gap-3">
        <AuthButton to="/">Volver al inicio</AuthButton>
        <AuthButton to="/donate" secondary>Donar de nuevo</AuthButton>
      </div>
    </AuthCard>
  );
}
