import PhotoImage from '../ui/PhotoImage';
import { useRef, useEffect } from 'react';
import { NavLink, Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { useNotificationCounts } from '../../hooks/useNotificationCounts';
import { useApi } from '../../lib/feed';

const NAV_GROUPS = [
  { section: 'Resumen', items: [{ to: '/admin', label: 'Resumen', exact: true }] },
  { section: 'Sitio web', items: [
    { to: '/admin/hero', label: 'Portada' }, { to: '/admin/site-photos', label: 'Fotos del sitio' },
    { to: '/admin/settings', label: 'Configuración' },
  ] },
  { section: 'Contenido', items: [
    { to: '/admin/blog', label: 'Blog' }, { to: '/admin/events', label: 'Eventos' },
    { to: '/admin/gallery', label: 'Galería' }, { to: '/admin/social', label: 'Redes' },
    { to: '/admin/faqs', label: 'Preguntas frecuentes' }, { to: '/admin/announcements', label: 'Anuncios' },
  ] },
  { section: 'Comunidad', items: [
    { to: '/admin/cells', label: 'Células' }, { to: '/admin/cell-categories', label: 'Categorías de células' },
    { to: '/admin/leaders', label: 'Líderes' }, { to: '/admin/users', label: 'Usuarios' },
    { to: '/admin/volunteers', label: 'Voluntarios', badge: 'pending_volunteers' },
    { to: '/admin/volunteer-areas', label: 'Departamentos' },
    { to: '/admin/connect-cards', label: 'Conéctate', badge: 'pending_connect_cards' },
    { to: '/admin/petitions', label: 'Peticiones', badge: 'unread_petitions' },
    { to: '/admin/cell-reports', label: 'Reportes de célula', badge: 'pending_reports' },
    { to: '/admin/boletas', label: 'Nuevos' },
  ] },
  { section: 'Finanzas', items: [
    { to: '/admin/receipts', label: 'Comprobantes', badge: 'pending_receipts' },
    { to: '/admin/donations', label: 'Donaciones' }, { to: '/admin/donation-purposes', label: 'Destinos de donación' },
  ] },
  { section: 'Sistema', items: [
    { to: '/admin/support', label: 'Soporte', badge: 'pending_support' },
    { to: '/admin/emails', label: 'Correos' }, { to: '/admin/activity-log', label: 'Actividad' },
    { to: '/admin/profile', label: 'Perfil' },
  ] },
];

function Badge({ count }) {
  if (!count) return null;
  return <span className="ml-2 inline-grid min-w-[18px] place-items-center rounded-full bg-rose px-1.5 text-11 font-bold text-white">{count > 99 ? '99+' : count}</span>;
}

export default function AdminLayout() {
  const settings = useApi('/settings') || {};
  const counts = useNotificationCounts();
  const { pathname } = useLocation();
  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const content = useRef(null);
  useEffect(() => { content.current?.scrollTo({ top: 0 }); }, [pathname]);

  const isItemActive = (item) => (item.exact ? pathname === item.to : pathname.startsWith(item.to));
  const activeGroup = NAV_GROUPS.find((group) => group.items.some(isItemActive)) || NAV_GROUPS[0];
  const subItems = activeGroup.items.length > 1 ? activeGroup.items : [];

  return (
    <div className="admin-light admin-shell relative flex h-[100dvh] flex-col overflow-hidden bg-paper text-bg">
      <PhotoImage src={settings.admin_bg || '/images/bg-admin.png'} sizes="100vw" className="pointer-events-none fixed inset-0 h-full w-full object-cover opacity-[0.025] blur-[8px] mix-blend-multiply" alt="" />

      <header className="relative z-10 shrink-0 border-b border-bg/10 bg-paper/70">
        {/* Fila 1: logo · secciones · acciones */}
        <div className="flex items-center gap-3 px-4 sm:px-6 lg:px-8">
          <Link to="/admin" className="focus-ring flex shrink-0 items-center gap-3 rounded-lg py-2.5">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] bg-bg"><img src="/logo.png" width="28" height="28" alt="Casa del Rey" className="h-7 w-7 object-contain" /></span>
            <span className="hidden min-[560px]:block leading-tight">
              <span className="block text-14 font-bold">Casa del Rey</span>
              <span className="block text-11 text-bg/55">Administración</span>
            </span>
          </Link>

          <nav aria-label="Secciones de administración" className="min-w-0 flex-1 overflow-x-auto" data-lenis-prevent>
            <div className="flex items-center gap-1 py-2.5">
              {NAV_GROUPS.map((group) => {
                const active = group === activeGroup;
                const count = group.items.reduce((sum, item) => sum + (counts[item.badge] || 0), 0);
                return (
                  <button
                    key={group.section}
                    type="button"
                    onClick={() => navigate(group.items[0].to)}
                    aria-current={active ? 'true' : undefined}
                    className={`focus-ring flex min-h-10 shrink-0 items-center whitespace-nowrap rounded-[10px] px-3 text-13 font-bold transition-colors duration-150 ${active ? 'bg-bg text-white' : 'text-bg/60 hover:bg-bg/5 hover:text-bg'}`}
                  >
                    {group.section}
                    {!active && <Badge count={count} />}
                  </button>
                );
              })}
            </div>
          </nav>

          <div className="flex shrink-0 items-center gap-1">
            <Link to="/" target="_blank" rel="noopener noreferrer" className="focus-ring hidden min-h-10 items-center rounded-[10px] px-3 text-13 font-bold text-bg/70 hover:bg-bg/5 sm:inline-flex">Ver sitio</Link>
            <button type="button" onClick={() => { logout(); navigate('/'); }} className="focus-ring min-h-10 rounded-[10px] px-3 text-13 font-semibold text-bg/60 hover:bg-bg/5 hover:text-bg" title={user?.name || user?.email || 'Administrador'}>Salir</button>
          </div>
        </div>

        {/* Fila 2: apartados de la sección activa */}
        {subItems.length > 0 && (
          <div className="overflow-x-auto border-t border-bg/8 px-4 sm:px-6 lg:px-8" data-lenis-prevent>
            <div className="flex items-center gap-1 py-1.5">
              {subItems.map(({ to, label, exact, badge }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={exact}
                  className={({ isActive }) => `focus-ring flex min-h-9 shrink-0 items-center whitespace-nowrap rounded-[8px] px-3 text-13 font-semibold transition-colors duration-150 ${isActive ? 'bg-bg/8 text-bg' : 'text-bg/55 hover:bg-bg/5 hover:text-bg'}`}
                >
                  {label}
                  <Badge count={counts[badge]} />
                </NavLink>
              ))}
            </div>
          </div>
        )}
      </header>

      <main ref={content} className="admin-content relative z-10 min-h-0 flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8" data-lenis-prevent>
        <Outlet />
      </main>
    </div>
  );
}
