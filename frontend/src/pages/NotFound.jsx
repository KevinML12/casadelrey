import AuthCard, { AuthButton } from '../components/ui/AuthCard';

// Pantalla pública: se ve en cualquier URL rota. Un aviso de una sola
// acción, sobre la foto.
export default function NotFound() {
  return (
    <AuthCard aviso numero="404" title="Página no encontrada" description="La página que buscas no existe o fue movida.">
      <AuthButton to="/">Volver al inicio</AuthButton>
    </AuthCard>
  );
}
