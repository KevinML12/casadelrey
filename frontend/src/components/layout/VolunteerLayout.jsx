import PhotoImage from '../ui/PhotoImage';
import { Link, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { useApi } from '../../lib/feed';
import toast from 'react-hot-toast';

export default function VolunteerLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const settings = useApi('/settings') || {};
  const bgImage = settings.volunteer_bg || '/images/bg-volunteer.png';

  const handleLogout = () => {
    logout();
    toast.success('Sesión cerrada');
    navigate('/login');
  };

  return (
    <div className="admin-shell admin-light relative flex h-[100dvh] flex-col overflow-hidden bg-paper text-bg">
      <PhotoImage src={bgImage} sizes="100vw" className="pointer-events-none fixed inset-0 h-full w-full object-cover opacity-[0.025] blur-[8px] mix-blend-multiply" alt="" />

      <header className="relative z-10 shrink-0 border-b border-bg/10 bg-paper/70">
        <div className="flex items-center gap-3 px-4 sm:px-6 lg:px-8 min-h-16">
          <Link to="/" className="focus-ring flex shrink-0 items-center gap-3 rounded-lg">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] bg-bg"><img src="/logo.png" width="28" height="28" alt="Casa del Rey" className="h-7 w-7 object-contain" /></span>
            <span className="leading-tight">
              <span className="block text-14 font-bold">Casa del Rey</span>
              <span className="block text-11 text-bg/55">Voluntario</span>
            </span>
          </Link>

          <div className="ml-auto flex shrink-0 items-center gap-3">
            <div className="hidden text-right sm:block leading-tight">
              <p className="text-13 font-bold text-bg">{user?.name}</p>
              <p className="text-12 text-bg/45">{user?.email}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="focus-ring min-h-10 rounded-[10px] px-3 text-13 font-semibold text-bg/60 transition-colors duration-150 hover:bg-bg/5 hover:text-bg"
            >
              Salir
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 min-h-0 flex-1 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}
