import { createBrowserRouter, Navigate } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import App from './App';
import ProtectedRoute from './components/layout/ProtectedRoute';
import AdminLayout from './components/layout/AdminLayout';
import PageFallback from './components/ui/PageFallback';

// Páginas públicas inmediatas: Inicio (entrada habitual) y Login. El resto
// se descarga al visitarla para que el primer render cargue menos JS.
import Home             from './pages/public/Home';
import Login            from './pages/public/Login';
import NotFound         from './pages/NotFound';

// Lazy — se descargan al visitarlas (y se precargan en segundo plano)
const publicPages = {
  Register: () => import('./pages/public/Register'),
  ForgotPassword: () => import('./pages/public/ForgotPassword'),
  ResetPassword: () => import('./pages/public/ResetPassword'),
  VerifyEmail: () => import('./pages/public/VerifyEmail'),
  BlogPage: () => import('./pages/public/BlogPage'),
  EventsPage: () => import('./pages/public/EventsPage'),
  PrayerPage: () => import('./pages/public/PrayerPage'),
  VolunteeringPage: () => import('./pages/public/VolunteeringPage'),
  AboutPage: () => import('./pages/public/AboutPage'),
  GalleryPage: () => import('./pages/public/GalleryPage'),
  CelulasPage: () => import('./pages/public/CelulasPage'),
  ConnectPage: () => import('./pages/public/ConnectPage'),
};
const Register = lazy(publicPages.Register);
const ForgotPassword = lazy(publicPages.ForgotPassword);
const ResetPassword = lazy(publicPages.ResetPassword);
const VerifyEmail = lazy(publicPages.VerifyEmail);
const BlogPage = lazy(publicPages.BlogPage);
const EventsPage = lazy(publicPages.EventsPage);
const PrayerPage = lazy(publicPages.PrayerPage);
const VolunteeringPage = lazy(publicPages.VolunteeringPage);
const AboutPage = lazy(publicPages.AboutPage);
const GalleryPage = lazy(publicPages.GalleryPage);
const CelulasPage = lazy(publicPages.CelulasPage);
const ConnectPage = lazy(publicPages.ConnectPage);

// Precarga en segundo plano: el primer render solo baja Inicio/Login, y en
// cuanto el navegador queda libre se descargan las demas paginas publicas,
// asi la navegacion siguiente no muestra la pantalla de carga.
if (typeof window !== 'undefined') {
  const prefetch = () => Object.values(publicPages).forEach(load => load().catch(() => {}));
  if ('requestIdleCallback' in window) window.requestIdleCallback(prefetch, { timeout: 4000 });
  else window.setTimeout(prefetch, 2000);
}
const DonatePage     = lazy(() => import('./pages/public/DonatePage'));
const PaymentSuccess = lazy(() => import('./pages/public/PaymentSuccess'));

// `panel`: el sitio público es Liquid Glass oscuro (bg-surf); el panel
// admin/líder/voluntario es modo claro estilo Apple (bg-paper) desde
// jul-2026 (ver ProtectedRoute.jsx, que ya distinguía esto para su propio
// loading state). Antes esta pantalla de carga era SIEMPRE oscura, así
// que cada navegación lazy dentro del panel mostraba un destello
// oscuro→claro antes de revelar la página real.
// Páginas admin — lazy para reducir bundle inicial
const AdminIndex         = lazy(() => import('./pages/admin/AdminIndex'));
const AdminUsers         = lazy(() => import('./pages/admin/AdminUsers'));
const AdminBlog          = lazy(() => import('./pages/admin/AdminBlog'));
const AdminEvents        = lazy(() => import('./pages/admin/AdminEvents'));
const AdminPetitions     = lazy(() => import('./pages/admin/AdminPetitions'));
const AdminVolunteers    = lazy(() => import('./pages/admin/AdminVolunteers'));
const AdminCellReports   = lazy(() => import('./pages/admin/AdminCellReports'));
const AdminBoletas       = lazy(() => import('./pages/admin/AdminBoletas'));
const AdminSocial        = lazy(() => import('./pages/admin/AdminSocial'));
const AdminAnnouncements = lazy(() => import('./pages/admin/AdminAnnouncements'));
const AdminGallery       = lazy(() => import('./pages/admin/AdminGallery'));
const AdminFAQs          = lazy(() => import('./pages/admin/AdminFAQs'));
const AdminLeaders       = lazy(() => import('./pages/admin/AdminLeaders'));
const AdminCells         = lazy(() => import('./pages/admin/AdminCells'));
const AdminCellCategories = lazy(() => import('./pages/admin/AdminCellCategories'));
const AdminVolunteerAreas = lazy(() => import('./pages/admin/AdminVolunteerAreas'));
const AdminDonationPurposes = lazy(() => import('./pages/admin/AdminDonationPurposes'));
const AdminActivityLog   = lazy(() => import('./pages/admin/AdminActivityLog'));
const AdminReceipts      = lazy(() => import('./pages/admin/AdminReceipts'));
const AdminDonations     = lazy(() => import('./pages/admin/AdminDonations'));
const AdminHero          = lazy(() => import('./pages/admin/AdminHero'));
const AdminSitePhotos    = lazy(() => import('./pages/admin/AdminSitePhotos'));
const SupportPage = lazy(() => import('./pages/admin/SupportPage'));
const AdminEmails = lazy(() => import('./pages/admin/AdminEmails'));
const AdminSettings      = lazy(() => import('./pages/admin/AdminSettings'));
const AdminConnectCards  = lazy(() => import('./pages/admin/AdminConnectCards'));
const ReceiptPage        = lazy(() => import('./pages/public/ReceiptPage'));
const ProfilePage        = lazy(() => import('./pages/public/ProfilePage'));
// Perfil dentro del panel (admin/lider) — version clara estilo Apple,
// distinta de ProfilePage (esa es liquid-glass oscuro, solo para /profile
// publica). Compartir ProfilePage con el panel dejaba ese unico rincon sin
// convertir al modo claro, rompiendo consistencia con el resto del panel.
const AdminProfile       = lazy(() => import('./pages/admin/AdminProfile'));

// Páginas líder — lazy
import LeaderLayout        from './components/layout/LeaderLayout';
const LeaderIndex         = lazy(() => import('./pages/leader/LeaderIndex'));
const LeaderReports       = lazy(() => import('./pages/leader/LeaderReports'));
const LeaderBoletas       = lazy(() => import('./pages/leader/LeaderBoletas'));
const LeaderVolunteers    = lazy(() => import('./pages/leader/LeaderVolunteers'));
const LeaderCellDirectory = lazy(() => import('./pages/leader/LeaderCellDirectory'));
const LeaderConnectCards  = lazy(() => import('./pages/leader/LeaderConnectCards'));
const LeaderEvents        = lazy(() => import('./pages/leader/LeaderEvents'));
const LeaderMyProfile     = lazy(() => import('./pages/leader/LeaderMyProfile'));
const LeaderMyCell        = lazy(() => import('./pages/leader/LeaderMyCell'));

// Panel Voluntario — lazy
import VolunteerLayout      from './components/layout/VolunteerLayout';
const VolunteerDashboard  = lazy(() => import('./pages/volunteer/VolunteerDashboard'));

export const router = createBrowserRouter([

  // ── Panel Admin ────────────────────────────────────────────────────────────
  {
    path: '/admin',
    element: (
      <ProtectedRoute adminOnly>
        <AdminLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true,             element: <Suspense fallback={<PageFallback panel />}><AdminIndex /></Suspense> },
      { path: 'users',           element: <Suspense fallback={<PageFallback panel />}><AdminUsers /></Suspense> },
      { path: 'blog',            element: <Suspense fallback={<PageFallback panel />}><AdminBlog /></Suspense> },
      { path: 'events',          element: <Suspense fallback={<PageFallback panel />}><AdminEvents /></Suspense> },
      { path: 'petitions',       element: <Suspense fallback={<PageFallback panel />}><AdminPetitions /></Suspense> },
      { path: 'volunteers',      element: <Suspense fallback={<PageFallback panel />}><AdminVolunteers /></Suspense> },
      { path: 'cell-reports',    element: <Suspense fallback={<PageFallback panel />}><AdminCellReports /></Suspense> },
      { path: 'boletas',         element: <Suspense fallback={<PageFallback panel />}><AdminBoletas /></Suspense> },
      { path: 'social',          element: <Suspense fallback={<PageFallback panel />}><AdminSocial /></Suspense> },
      { path: 'announcements',   element: <Suspense fallback={<PageFallback panel />}><AdminAnnouncements /></Suspense> },
      { path: 'gallery',         element: <Suspense fallback={<PageFallback panel />}><AdminGallery /></Suspense> },
      { path: 'faqs',            element: <Suspense fallback={<PageFallback panel />}><AdminFAQs /></Suspense> },
      { path: 'leaders',         element: <Suspense fallback={<PageFallback panel />}><AdminLeaders /></Suspense> },
      { path: 'cells',           element: <Suspense fallback={<PageFallback panel />}><AdminCells /></Suspense> },
      { path: 'cell-categories', element: <Suspense fallback={<PageFallback panel />}><AdminCellCategories /></Suspense> },
      { path: 'volunteer-areas', element: <Suspense fallback={<PageFallback panel />}><AdminVolunteerAreas /></Suspense> },
      { path: 'donation-purposes', element: <Suspense fallback={<PageFallback panel />}><AdminDonationPurposes /></Suspense> },
      { path: 'activity-log',    element: <Suspense fallback={<PageFallback panel />}><AdminActivityLog /></Suspense> },
      { path: 'receipts',        element: <Suspense fallback={<PageFallback panel />}><AdminReceipts /></Suspense> },
      { path: 'donations',       element: <Suspense fallback={<PageFallback panel />}><AdminDonations /></Suspense> },
      { path: 'hero',            element: <Suspense fallback={<PageFallback panel />}><AdminHero /></Suspense> },
      { path: 'site-photos',     element: <Suspense fallback={<PageFallback panel />}><AdminSitePhotos /></Suspense> },
      { path: 'emails', element: <Suspense fallback={<PageFallback panel />}><AdminEmails /></Suspense> },
      { path: 'settings',        element: <Suspense fallback={<PageFallback panel />}><AdminSettings /></Suspense> },
      { path: 'connect-cards',   element: <Suspense fallback={<PageFallback panel />}><AdminConnectCards /></Suspense> },
      { path: 'support', element: <Suspense fallback={<PageFallback panel />}><SupportPage /></Suspense> },
      { path: 'profile',         element: <Suspense fallback={<PageFallback panel />}><AdminProfile /></Suspense> },
    ],
  },

  // ── Panel Voluntario ───────────────────────────────────────────────────────
  {
    path: '/volunteer',
    element: (
      <ProtectedRoute volunteerOnly>
        <VolunteerLayout />
      </ProtectedRoute>
    ),
    children: [
      // Sin index, /volunteer renderizaba un Outlet vacío (página en blanco).
      { index: true, element: <Navigate to="dashboard" replace /> },
      { path: 'dashboard', element: <Suspense fallback={<PageFallback panel />}><VolunteerDashboard /></Suspense> },
    ],
  },

  // ── Panel Líder ────────────────────────────────────────────────────────────
  {
    path: '/leader',
    element: (
      <ProtectedRoute leaderOnly>
        <LeaderLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true,             element: <Suspense fallback={<PageFallback panel />}><LeaderIndex /></Suspense> },
      { path: 'reports',         element: <Suspense fallback={<PageFallback panel />}><LeaderReports /></Suspense> },
      { path: 'boletas',         element: <Suspense fallback={<PageFallback panel />}><LeaderBoletas /></Suspense> },
      { path: 'volunteers',      element: <Suspense fallback={<PageFallback panel />}><LeaderVolunteers /></Suspense> },
      { path: 'cell-directory',  element: <Suspense fallback={<PageFallback panel />}><LeaderCellDirectory /></Suspense> },
      { path: 'connect-cards',   element: <Suspense fallback={<PageFallback panel />}><LeaderConnectCards /></Suspense> },
      { path: 'events',          element: <Suspense fallback={<PageFallback panel />}><LeaderEvents /></Suspense> },
      { path: 'my-cell',         element: <Suspense fallback={<PageFallback panel />}><LeaderMyCell /></Suspense> },
      { path: 'my-directory',    element: <Suspense fallback={<PageFallback panel />}><LeaderMyProfile /></Suspense> },
      { path: 'support', element: <Suspense fallback={<PageFallback panel />}><SupportPage /></Suspense> },
      { path: 'profile',         element: <Suspense fallback={<PageFallback panel />}><AdminProfile /></Suspense> },
    ],
  },

  // ── Sitio Público ──────────────────────────────────────────────────────────
  {
    path: '/',
    element: <App />,
    children: [
      { index: true,                   element: <Home /> },
      { path: 'about',                 element: <Suspense fallback={<PageFallback />}><AboutPage /></Suspense> },
      { path: 'blog',                  element: <Suspense fallback={<PageFallback />}><BlogPage /></Suspense> },
      { path: 'blog/:slug',            element: <Suspense fallback={<PageFallback />}><BlogPage /></Suspense> },
      { path: 'events',                element: <Suspense fallback={<PageFallback />}><EventsPage /></Suspense> },
      { path: 'gallery',               element: <Suspense fallback={<PageFallback />}><GalleryPage /></Suspense> },
      { path: 'celulas',               element: <Suspense fallback={<PageFallback />}><CelulasPage /></Suspense> },
      { path: 'conectate',             element: <Suspense fallback={<PageFallback />}><ConnectPage /></Suspense> },
      // Pública a propósito: cualquiera manda su petición con sus datos,
      // le llega al equipo pastoral (panel admin) y se leen los domingos.
      // Estuvo por error detrás de ProtectedRoute leaderOrAdmin.
      { path: 'prayer',                element: <Suspense fallback={<PageFallback />}><PrayerPage /></Suspense> },
      { path: 'donate',                element: <Suspense fallback={<PageFallback />}><DonatePage /></Suspense> },
      { path: 'payment-success',       element: <Suspense fallback={<PageFallback />}><PaymentSuccess /></Suspense> },
      { path: 'volunteering',          element: <Suspense fallback={<PageFallback />}><VolunteeringPage /></Suspense> },
      { path: 'voluntariado',          element: <Navigate to="/volunteering" replace /> },
      { path: 'comprobante',           element: <Suspense fallback={<PageFallback />}><ReceiptPage /></Suspense> },
      { path: 'profile',               element: <ProtectedRoute><ProfilePage /></ProtectedRoute> },
      { path: 'login',                 element: <Login /> },
      { path: 'register',              element: <Suspense fallback={<PageFallback />}><Register /></Suspense> },
      { path: 'forgot-password',       element: <Suspense fallback={<PageFallback />}><ForgotPassword /></Suspense> },
      { path: 'verify-email',          element: <Suspense fallback={<PageFallback />}><VerifyEmail /></Suspense> },
      { path: 'reset-password', element: <Suspense fallback={<PageFallback />}><ResetPassword /></Suspense> },
      { path: 'reset-password/:token', element: <Suspense fallback={<PageFallback />}><ResetPassword /></Suspense> },
      { path: '*',                     element: <NotFound /> },
    ],
  },
]);
