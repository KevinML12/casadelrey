import AuthCard, { AuthHeading, AuthButton } from '../components/ui/AuthCard';

// Pantalla pública: se ve en cualquier URL rota. Usa la ficha de cuenta,
// con un titular, una línea y una sola acción.
export default function NotFound() {
  return (
    <AuthCard>
      <AuthHeading title="Página no encontrada" description="La página que buscas no existe o fue movida.">
        <p className="text-d2 opacity-25" aria-hidden="true">404</p>
      </AuthHeading>
      <AuthButton to="/">Volver al inicio</AuthButton>
    </AuthCard>
  );
}
