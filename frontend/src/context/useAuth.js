import { createContext, useContext } from 'react';

// Contexto y hook de sesion, separados del proveedor (AuthContext.jsx) para
// que Vite pueda recargar el proveedor en caliente sin perder el estado.
export const AuthContext = createContext(null);

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  return ctx;
};
