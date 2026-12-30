import PhotoImage from '../ui/PhotoImage';
import { useRef, useEffect } from 'react';
import { NavLink, Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { useNotificationCounts } from '../../hooks/useNotificationCounts';
import { useApi } from '../../lib/feed';
import toast from 'react-hot-toast';

const NAV = [
  { to: '/leader', label: 'Inicio', exact: true },
  { to: '/leader/connect-cards', label: 'Conéctate', badge: 'pending_connect_cards' },
  { to: '/leader/reports', label: 'Células', badge: 'pending_reports' },
  { to: '/leader/boletas', label: 'Nuevos' },
  { to: '/leader/volunteers', label: 'Voluntarios', badge: 'pending_volunteers' },
  { to: '/leader/cell-directory', label: 'Directorio' },
  { to: '/leader/events', label: 'Eventos' },
  { to: '/leader/my-cell', label: 'Mi célula' },
  { to: '/leader/my-directory', label: 'Mi ficha' },
  { to: '/leader/support', label: 'Soporte', badge: 'pending_support' },
  { to: '/leader/profile', label: 'Perfil' },
];

function Badge({ count }) {
  if (!count) return null;
  return <span className="ml-2 inline-grid min-w-[18px] place-items-center rounded-full bg-rose px-1.5 text-11 font-bold text-white">{count > 99 ? '99+' : count}</span>;
}

export default function LeaderLayout() {
  const settings = useApi('/settings') || {};
  const counts = useNotificationCounts();
  const { pathname } = useLocation();
  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const content = useRef(null);
  useEffect(() => { content.current?.scrollTo({ top: 0 }); }, [pathname]);
  const handleLogout = () => { logout(); toast.success('Hasta pronto'); navigate('/'); };

  return (
    <div className="admin-light admin-shell relative flex h-[100dvh] flex-col overflow-hidden bg-paper text-bg">
      <PhotoImage src={settings.leader_bg || '/images/bg-leader.png'} sizes="100vw" className="pointer-events-none fixed inset-0 h-full w-full object-cover opacity-[0.025] blur-[8px] mix-blend-multiply" alt="" />

      <header className="relative z-10 shrink-0 border-b border-bg/10 bg-paper/70">
        <div className="flex items-center gap-3 px-4 sm:px-6 lg:px-8">
          <Link to="/leader" className="focus-ring flex shrink-0 items-center gap-3 rounded-lg py-2.5">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] bg-bg"><img src="/logo.png" width="28" height="28" alt="Casa del Rey" className="h-7 w-7 object-contain" /></span>
            <span className="hidden min-[560px]:block leading-tight">
              <span className="block text-14 font-bold">Casa del Rey</span>
              <span className="block text-11 text-bg/55">Panel líder</span>
            </span>
          </Link>

          <nav aria-label="Secciones del panel" className="min-w-0 flex-1 overflow-x-auto" data-lenis-prevent>
            <div className="flex items-center gap-1 py-2.5">
              {NAV.map(({ to, label, exact, badge }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={exact}
                  className={({ isActive }) => `focus-ring flex min-h-10 shrink-0 items-center whitespace-nowrap rounded-[10px] px-3 text-13 font-bold transition-colors duration-150 ${isActive ? 'bg-bg text-white' : 'text-bg/60 hover:bg-bg/5 hover:text-bg'}`}
                >
                  {label}
                  <Badge count={counts[badge]} />
                </NavLink>
              ))}
            </div>
          </nav>

          <div className="flex shrink-0 items-center gap-1">
            <Link to="/" target="_blank" rel="noopener noreferrer" className="focus-ring hidden min-h-10 items-center rounded-[10px] px-3 text-13 font-bold text-bg/70 hover:bg-bg/5 sm:inline-flex">Ver sitio</Link>
            <button type="button" onClick={handleLogout} className="focus-ring min-h-10 rounded-[10px] px-3 text-13 font-semibold text-bg/60 hover:bg-bg/5 hover:text-bg" title={user?.name || user?.email || 'Líder'}>Salir</button>
          </div>
        </div>
      </header>

      <main ref={content} className="admin-content relative z-10 min-h-0 flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8" data-lenis-prevent>
        <Outlet />
      </main>
    </div>
  );
}
