import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import ModalWrapper from '../ui/ModalWrapper';
import { useAuth } from '../../context/useAuth';
import { useNotificationCounts } from '../../hooks/useNotificationCounts';
import { currentPlace, isActive } from '../../lib/panelNav';

const normalize = (value) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const total = (group, counts) => group.items.reduce((sum, item) => sum + (counts[item.badge] || 0), 0);

function Pending({ count }) {
  if (!count) return null;
  return <span className="ml-1.5 inline-grid h-[18px] min-w-[18px] place-items-center rounded-full bg-rose px-1 text-12 font-medium text-white">{count > 99 ? '99+' : count}</span>;
}

// Índice completo del panel, para pantallas donde las secciones no caben.
function PanelMenu({ nav, counts, label, pathname, onClose, onLogout }) {
  const [search, setSearch] = useState('');
  const query = normalize(search.trim());
  const groups = nav
    .map((group) => ({ ...group, items: group.items.filter((item) => !query || normalize(`${item.label} ${group.section}`).includes(query)) }))
    .filter((group) => group.items.length);
  return (
    <ModalWrapper ariaLabel={label} onClose={onClose}>
      <input type="search" aria-label="Buscar en el panel" placeholder="Buscar sección…" value={search} onChange={(event) => setSearch(event.target.value)} className="input-light" />
      <nav aria-label="Todos los apartados" className="mt-6 grid gap-x-6 gap-y-6 min-[420px]:grid-cols-2">
        {!groups.length && <p className="text-14 text-bg/65">No encontramos ese apartado.</p>}
        {groups.map((group) => (
          <div key={group.section}>
            <p className="text-12 font-medium text-bg/65">{group.section}</p>
            <div className="mt-1">
              {group.items.map((item) => (
                <Link key={item.to} to={item.to} onClick={onClose} aria-label={item.label} aria-current={isActive(item, pathname) ? 'page' : undefined} className={`focus-ring flex min-h-11 items-center rounded-lg text-16 ${isActive(item, pathname) ? 'font-medium text-bg' : 'text-bg/75 hover:text-bg'}`}>
                  {item.label}<Pending count={counts[item.badge]} />
                </Link>
              ))}
            </div>
          </div>
        ))}
      </nav>
      <div className="mt-6 flex gap-6 border-t border-bg/10 pt-3">
        <Link to="/" target="_blank" rel="noopener noreferrer" className="focus-ring inline-flex min-h-11 items-center rounded-lg text-14 font-medium text-bg/70 hover:text-bg">Ver sitio</Link>
        <button type="button" onClick={onLogout} className="focus-ring min-h-11 rounded-lg text-14 font-medium text-bg/70 hover:text-bg">Cerrar sesión</button>
      </div>
    </ModalWrapper>
  );
}

// Marco único de los paneles de administración y de líder. Tres niveles con
// tres aspectos distintos: secciones (barra), apartados (subrayado) y, dentro
// de cada página, filtros (FilterChip).
export default function PanelShell({ nav, home, title, menuLabel }) {
  const counts = useNotificationCounts();
  const { pathname } = useLocation();
  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const content = useRef(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const { group, item } = currentPlace(nav, pathname);
  useEffect(() => { content.current?.scrollTo({ top: 0 }); }, [pathname]);
  const leave = () => { setMenuOpen(false); logout(); navigate('/'); };

  return (
    <div className="admin-light admin-shell relative flex h-[100dvh] flex-col overflow-hidden bg-white text-bg">
      <header className="panel-gutter relative z-10 shrink-0 border-b border-bg/10 bg-white px-4 sm:px-6">
        <div className="panel-column flex min-h-16 items-center gap-4">
          <Link to={home} aria-label={`Casa del Rey, ${title}`} className="focus-ring grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-bg"><img src="/logo.png" width="32" height="32" alt="" className="h-8 w-8 object-contain" /></Link>

          <button type="button" onClick={() => setMenuOpen(true)} aria-haspopup="dialog" aria-expanded={menuOpen} className="focus-ring min-h-11 shrink-0 rounded-xl border border-bg/15 bg-white px-4 text-14 font-medium min-[1100px]:hidden">Menú</button>
          <p className="min-w-0 truncate text-14 text-bg/65 min-[1100px]:hidden">
            {group && group.section !== item.label && <>{group.section} / </>}<span className="font-medium text-bg">{item?.label || title}</span>
          </p>

          <nav aria-label="Secciones" className="hidden flex-1 items-center gap-0.5 min-[1100px]:flex">
            {nav.map((entry) => {
              const active = entry === group;
              return (
                <Link key={entry.section} to={entry.items[0].to} aria-current={active ? 'true' : undefined} className={`focus-ring inline-flex min-h-11 items-center whitespace-nowrap rounded-xl px-3 text-14 transition-colors duration-150 ${active ? 'bg-bg/[0.07] font-medium text-bg' : 'text-bg/65 hover:text-bg'}`}>
                  {entry.section}{!active && <Pending count={total(entry, counts)} />}
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto hidden shrink-0 items-center gap-5 min-[1100px]:flex">
            <Link to="/" target="_blank" rel="noopener noreferrer" className="focus-ring inline-flex min-h-11 items-center rounded-lg text-14 text-bg/65 hover:text-bg">Ver sitio</Link>
            <button type="button" onClick={leave} title={user?.name || user?.email || undefined} className="focus-ring min-h-11 rounded-lg text-14 text-bg/65 hover:text-bg">Cerrar sesión</button>
          </div>
        </div>

        {group && group.items.length > 1 && (
          <nav aria-label={`Apartados de ${group.section}`} className="panel-column hidden flex-wrap gap-x-7 sm:flex">
            {group.items.map((entry) => (
              <NavLink key={entry.to} to={entry.to} end={entry.exact} className={({ isActive: on }) => `focus-ring -mb-px inline-flex min-h-11 items-center border-b-2 text-14 transition-colors duration-150 ${on ? 'border-bg font-medium text-bg' : 'border-transparent text-bg/65 hover:text-bg'}`}>
                {entry.label}<Pending count={counts[entry.badge]} />
              </NavLink>
            ))}
          </nav>
        )}
      </header>

      <main ref={content} className="admin-content panel-gutter relative z-10 min-h-0 flex-1 overflow-y-auto px-4 py-7 sm:px-6 sm:py-9" data-lenis-prevent>
        <Outlet />
      </main>

      {menuOpen && <PanelMenu nav={nav} counts={counts} label={menuLabel} pathname={pathname} onClose={() => setMenuOpen(false)} onLogout={leave} />}
    </div>
  );
}
