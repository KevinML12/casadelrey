import { Link, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import toast from 'react-hot-toast';

export default function VolunteerLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    toast.success('Sesión cerrada');
    navigate('/login');
  };

  return (
    <div className="admin-shell admin-light relative flex h-[100dvh] flex-col overflow-hidden bg-white text-bg">
      <header className="panel-gutter relative z-10 shrink-0 border-b border-bg/10 bg-white px-4 sm:px-6">
        <div className="panel-column flex min-h-16 items-center gap-3">
          <Link to="/" className="focus-ring flex shrink-0 items-center gap-3 rounded-lg">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] bg-bg"><img src="/logo.png" width="28" height="28" alt="Casa del Rey" className="h-7 w-7 object-contain" /></span>
            <span className="leading-tight">
              <span className="block text-14">Casa del Rey</span>
              <span className="block text-12 text-bg/65">Voluntario</span>
            </span>
          </Link>

          <div className="ml-auto flex shrink-0 items-center gap-3">
            <div className="hidden text-right sm:block leading-tight">
              <p className="text-14 text-bg">{user?.name}</p>
              <p className="text-12 text-bg/65">{user?.email}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="focus-ring min-h-10 rounded-[10px] px-3 text-14 text-bg/65 transition-colors duration-150 hover:bg-bg/5 hover:text-bg"
            >
              Salir
            </button>
          </div>
        </div>
      </header>

      <main className="admin-content panel-gutter relative z-10 min-h-0 flex-1 overflow-y-auto px-4 py-7 sm:px-6 sm:py-9">
        <Outlet />
      </main>
    </div>
  );
}
