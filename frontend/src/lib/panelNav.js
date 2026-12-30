// Organización del panel, en un solo lugar. Cada sección responde a "¿qué vine
// a hacer?" (igual que el manual de usuario) y tiene como máximo cinco
// apartados, para que siempre quepan a la vista sin arrastrar de lado.
// El nombre de aquí es también el título de la página: un lugar, un nombre.
export const ADMIN_NAV = [
  { section: 'Inicio', items: [{ to: '/admin', label: 'Inicio', exact: true }] },
  { section: 'Personas', items: [
    { to: '/admin/users', label: 'Usuarios' },
    { to: '/admin/leaders', label: 'Líderes' },
    { to: '/admin/volunteers', label: 'Voluntarios', badge: 'pending_volunteers' },
    { to: '/admin/volunteer-areas', label: 'Departamentos' },
  ] },
  { section: 'Células', items: [
    { to: '/admin/cells', label: 'Células' },
    { to: '/admin/cell-categories', label: 'Categorías de células' },
    { to: '/admin/cell-reports', label: 'Reportes de célula', badge: 'pending_reports' },
  ] },
  { section: 'Seguimiento', items: [
    { to: '/admin/petitions', label: 'Peticiones', badge: 'unread_petitions' },
    { to: '/admin/connect-cards', label: 'Conéctate', badge: 'pending_connect_cards' },
    { to: '/admin/boletas', label: 'Nuevos' },
  ] },
  { section: 'Publicar', items: [
    { to: '/admin/events', label: 'Eventos' },
    { to: '/admin/blog', label: 'Blog' },
    { to: '/admin/announcements', label: 'Anuncios' },
    { to: '/admin/gallery', label: 'Galería' },
  ] },
  { section: 'Sitio web', items: [
    { to: '/admin/hero', label: 'Portada' },
    { to: '/admin/site-photos', label: 'Fotos del sitio' },
    { to: '/admin/social', label: 'Redes' },
    { to: '/admin/faqs', label: 'Preguntas frecuentes' },
    { to: '/admin/settings', label: 'Configuración' },
  ] },
  { section: 'Finanzas', items: [
    { to: '/admin/receipts', label: 'Comprobantes', badge: 'pending_receipts' },
    { to: '/admin/donations', label: 'Donaciones' },
    { to: '/admin/donation-purposes', label: 'Destinos de donación' },
  ] },
  { section: 'Sistema', items: [
    { to: '/admin/support', label: 'Soporte', badge: 'pending_support' },
    { to: '/admin/emails', label: 'Correos' },
    { to: '/admin/activity-log', label: 'Actividad' },
    { to: '/admin/profile', label: 'Perfil' },
  ] },
];

export const LEADER_NAV = [
  { section: 'Inicio', items: [{ to: '/leader', label: 'Inicio', exact: true }] },
  { section: 'Mi célula', items: [
    { to: '/leader/reports', label: 'Células', badge: 'pending_reports' },
    { to: '/leader/my-cell', label: 'Mi célula' },
    { to: '/leader/cell-directory', label: 'Directorio' },
  ] },
  { section: 'Seguimiento', items: [
    { to: '/leader/connect-cards', label: 'Conéctate', badge: 'pending_connect_cards' },
    { to: '/leader/boletas', label: 'Nuevos' },
    { to: '/leader/volunteers', label: 'Voluntarios', badge: 'pending_volunteers' },
  ] },
  { section: 'Eventos', items: [{ to: '/leader/events', label: 'Eventos' }] },
  { section: 'Mi cuenta', items: [
    { to: '/leader/my-directory', label: 'Mi ficha' },
    { to: '/leader/profile', label: 'Perfil' },
    { to: '/leader/support', label: 'Soporte', badge: 'pending_support' },
  ] },
];

// "/admin/cells" no debe encenderse estando en "/admin/cells-algo".
export const isActive = (item, pathname) =>
  pathname === item.to || (!item.exact && pathname.startsWith(`${item.to}/`));

export const currentPlace = (nav, pathname) => {
  for (const group of nav) {
    const item = group.items.find((entry) => isActive(entry, pathname));
    if (item) return { group, item };
  }
  return { group: null, item: null };
};
