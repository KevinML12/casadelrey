import { useState, useEffect, useRef, useCallback } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { motion, useScroll, useMotionValueEvent, useReducedMotion } from 'framer-motion';
import { RESORTE_VIVO } from '../../lib/motion';
import { Tocable } from '../ui/Brote';
import { useAuth } from '../../context/useAuth';

// Espeja las secciones reales del sitio (mismo orden que el Footer).
// "Dar" no va aquí: es el CTA de la derecha cuando hay sesión.
const NAV_LINKS = [
  { label: 'Inicio',       to: '/' },
  { label: 'Nosotros',     to: '/about' },
  { label: 'Células',      to: '/celulas' },
  { label: 'Voluntariado', to: '/volunteering' },
  { label: 'Eventos',      to: '/events' },
  { label: 'Blog',         to: '/blog' },
  { label: 'Galería',      to: '/gallery' },
];

export default function Header() {
  const { isAuthenticated, isAdmin, user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const reducedMotion = useReducedMotion();
  const [menuOpen, setMenuOpen] = useState(false);
  const [dropOpen, setDropOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const dropRef = useRef(null);
  const navRef = useRef(null);
  const menuButtonRef = useRef(null);
  const menuRef = useRef(null);

  // Move focus before React hides/inerts the sheet, including route changes.
  // At the desktop breakpoint the mobile toggle is hidden too.
  const closeMobileMenu = useCallback(() => {
    const focused = document.activeElement;
    const desktop = window.innerWidth >= 1280;
    // CSS can clear focus to body before the resize event reaches React.
    const resizedOpenSheet = desktop && focused === document.body && menuRef.current?.getAttribute('aria-hidden') === 'false';
    if (menuRef.current?.contains(focused) || (desktop && focused === menuButtonRef.current) || resizedOpenSheet) {
      const target = desktop
        ? navRef.current?.querySelector('[data-desktop-navigation] a[aria-current="page"]') || navRef.current?.querySelector('a')
        : menuButtonRef.current;
      target?.focus({ preventScroll: true });
    }
    setMenuOpen(false);
  }, []);

  // Alto del menu movil en PIXELES reales via window.innerHeight, no vh:
  // 100vh tiene un bug de plataforma conocido en Safari movil real (no
  // descuenta la barra de direcciones), asi que el sheet podia quedar
  // mas alto que el viewport visible.
  const [viewportH, setViewportH] = useState(() => (typeof window !== 'undefined' ? window.innerHeight : 800));
  useEffect(() => {
    const onResize = () => {
      setViewportH(window.innerHeight);
      if (window.innerWidth >= 1280) closeMobileMenu();
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [closeMobileMenu]);

  // El nav se esconde al bajar y reaparece al subir (con resorte)
  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, 'change', (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    setScrolled(y > 24);
    setHidden(y > prev && y > 350 && !menuOpen && !navRef.current?.contains(document.activeElement));
  });

  useEffect(() => {
    const handler = (e) => {
      if (dropRef.current && !dropRef.current.contains(e.target)) setDropOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => { closeMobileMenu(); setDropOpen(false); }, [location, closeMobileMenu]);

  useEffect(() => {
    if (!menuOpen && !dropOpen) return;
    const onKey = e => {
      if (e.key !== 'Escape') return;
      closeMobileMenu();
      setDropOpen(false);
      if (!menuOpen) dropRef.current?.querySelector('button')?.focus();
    };
    const onOutside = e => {
      if (!navRef.current?.contains(e.target)) closeMobileMenu();
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onOutside);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onOutside);
    };
  }, [menuOpen, dropOpen, closeMobileMenu]);

  useEffect(() => {
    if (!menuOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; };
  }, [menuOpen]);

  const handleLogout = () => { logout(); setDropOpen(false); navigate('/'); };

  // Barra de cristal ahumado, de lado a lado y delgada. La acción de primer
  // contacto es «Conéctate» (la tarjeta de conexión real, /conectate), en la
  // única cápsula blanca; «Dar» e «Ingresar» son enlaces de texto.
  // Fuera de la foto de portada, o con el menú abierto, el humo se espesa
  // para que la letra blanca se lea igual sobre una página clara.
  const cuenta = (user?.name || user?.email || 'Cuenta').split(' ')[0];
  const paneles = [
    ...(isAdmin ? [{ to: '/admin', label: 'Panel Admin' }] : []),
    ...(isAdmin || user?.role === 'leader' ? [{ to: '/leader', label: 'Panel Líder' }] : []),
    { to: '/profile', label: 'Mi perfil' },
  ];
  return (
    <motion.header
      // La barra baja a su sitio al abrir el sitio.
      initial={reducedMotion ? false : { y: '-110%' }}
      animate={{ y: hidden ? '-110%' : '0%' }}
      transition={reducedMotion ? { duration: 0 } : RESORTE_VIVO}
      onFocusCapture={() => setHidden(false)}
      className="fixed top-0 inset-x-0 z-50"
    >
      <nav
        ref={navRef}
        aria-label="Navegación principal"
        className={`s-barra ${scrolled || menuOpen ? 's-barra--densa' : ''}`}
      >
        <div className="s-barra__fila">
          <Link to="/" className="s-barra__marca focus-ring">
            <img src="/logo.png" alt="" />
            <span>Casa del Rey</span>
          </Link>

          {/* Enlaces a la vista solo desde 1280 px: con siete secciones más
              la cuenta, «Dar» y «Conéctate», por debajo de ese ancho no
              queda aire entre los dos grupos. Antes de eso, el menú. */}
          <div data-desktop-navigation className="s-barra__nav">
            {NAV_LINKS.map(n => (
              <NavLink key={n.to} to={n.to} end={n.to === '/'} className="s-barra__enlace focus-ring">{n.label}</NavLink>
            ))}
          </div>

          <div className="s-barra__acciones">
            {isAuthenticated && (
              <div className="relative hidden sm:block" ref={dropRef}>
                <button
                  onClick={() => setDropOpen(p => !p)}
                  aria-expanded={dropOpen}
                  aria-controls="account-menu"
                  className="s-barra__enlace focus-ring gap-2"
                >
                  <span className="s-barra__inicial">{(user?.name || user?.email || '?')[0].toUpperCase()}</span>
                  <span className="max-w-24 truncate">{cuenta}</span>
                </button>

                {dropOpen && (
                  <motion.div
                    id="account-menu"
                    className="s-desplegable"
                    initial={reducedMotion ? false : { opacity: 0, y: -8, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={RESORTE_VIVO}
                    style={{ transformOrigin: 'top right' }}
                  >
                    <div className="s-desplegable__quien">
                      <p className="text-14 font-medium truncate">{user?.name || 'Usuario'}</p>
                      <p className="text-13 text-white/65 truncate">{user?.email}</p>
                    </div>
                    {paneles.map(item => (
                      <Link key={item.to} to={item.to} onClick={() => setDropOpen(false)} className="s-desplegable__item focus-ring">{item.label}</Link>
                    ))}
                    <button onClick={handleLogout} className="s-desplegable__item focus-ring">Cerrar sesión</button>
                  </motion.div>
                )}
              </div>
            )}

            {/* Sin sesión: la entrada a /login está a la vista. */}
            {!isAuthenticated && <Link to="/login" className="s-barra__enlace s-barra__solo-ancho focus-ring">Ingresar</Link>}
            <Link to="/donate" className="s-barra__enlace s-barra__solo-ancho focus-ring">Dar</Link>
            <Tocable as="span" alza={1} className="inline-flex">
              <Link to="/conectate" className="s-cap s-cap--blanca s-cap--chica focus-ring">Conéctate</Link>
            </Tocable>

            <button
              ref={menuButtonRef}
              onClick={() => menuOpen ? closeMobileMenu() : setMenuOpen(true)}
              className="s-barra__enlace s-barra__menu-boton s-barra__enlace--activo focus-ring"
              aria-label="Menú"
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
            >
              {menuOpen ? 'Cerrar' : 'Menú'}
            </button>
          </div>
        </div>

        {/* Hoja del menú (por debajo de 1280 px): la misma barra, que crece
            hacia abajo. La altura va en píxeles reales (window.innerHeight)
            y no en vh: en Safari móvil 100vh no descuenta la barra de
            direcciones y la hoja quedaba más alta que la pantalla. Si aun
            así no cabe (con sesión hay tres enlaces más), se desplaza. */}
        <div
          ref={menuRef}
          id="mobile-menu"
          aria-hidden={!menuOpen}
          inert={!menuOpen}
          data-lenis-prevent
          className={`xl:hidden transition-[max-height,opacity] duration-300 ease-spring motion-reduce:transition-none ${
            menuOpen ? 'opacity-100 overflow-y-auto' : 'opacity-0 overflow-hidden'
          }`}
          style={{ maxHeight: menuOpen ? `${viewportH - 52}px` : '0px' }}
        >
          <div className="s-hoja">
            {NAV_LINKS.map(n => (
              <NavLink key={n.to} to={n.to} end={n.to === '/'} onClick={closeMobileMenu} className="s-hoja__enlace focus-ring">{n.label}</NavLink>
            ))}
            {!isAuthenticated && <Link to="/login" onClick={closeMobileMenu} className="s-hoja__enlace focus-ring">Ingresar</Link>}
            {isAuthenticated && paneles.map(item => (
              <Link key={item.to} to={item.to} onClick={closeMobileMenu} className="s-hoja__enlace focus-ring">{item.label}</Link>
            ))}
            <Link to="/donate" onClick={closeMobileMenu} className="s-hoja__enlace focus-ring">Dar</Link>
            {isAuthenticated && <button onClick={() => { closeMobileMenu(); handleLogout(); }} className="s-hoja__enlace focus-ring">Cerrar sesión</button>}
            <Link to="/conectate" onClick={closeMobileMenu} className="s-cap s-cap--blanca s-hoja__cierre focus-ring">Conéctate</Link>
          </div>
        </div>
      </nav>
    </motion.header>
  );
}
