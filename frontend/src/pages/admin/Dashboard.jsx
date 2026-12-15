import { lazy, Suspense, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import apiClient from '../../lib/apiClient';
import { useAuth } from '../../context/useAuth';
import { saludo } from '../../lib/greeting';
import Button from '../../components/ui/Button';
import AdminResourceState from '../../components/ui/AdminResourceState';

// recharts pesa ~100 KB comprimido y la grafica solo aparece al abrir
// "Mas actividad y tendencia": se descarga en ese momento.
const TrendChart = lazy(() => import('./TrendChart'));

const SOURCES = {
  kpis: '/admin/kpis', cells: '/admin/cell-reports/stats',
  donations: '/admin/donations?status=received&limit=5',
  counts: '/admin/notifications/counts', trend: '/admin/kpis/trend?days=30',
};
const PENDING = [
  ['pending_receipts', 'Comprobantes por revisar', '/admin/receipts'],
  ['pending_reports', 'Reportes de células pendientes', '/admin/cell-reports'],
  ['unread_petitions', 'Peticiones sin leer', '/admin/petitions'],
  ['pending_volunteers', 'Solicitudes de voluntariado', '/admin/volunteers'],
  ['pending_connect_cards', 'Personas por contactar', '/admin/connect-cards'],
];
const amount = value => new Intl.NumberFormat('es-GT', { style: 'currency', currency: 'GTQ' }).format(value || 0);

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState({});
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [showTrend, setShowTrend] = useState(false);
  const load = async () => {
    setLoading(true);
    const entries = Object.entries(SOURCES);
    const results = await Promise.allSettled(entries.map(([, path]) => apiClient.get(path)));
    setData(Object.fromEntries(entries.flatMap(([key], index) => results[index].status === 'fulfilled' ? [[key, results[index].value.data]] : [])));
    setErrors(Object.fromEntries(entries.filter((_, i) => results[i].status === 'rejected').map(([key]) => [key, true])));
    setLoading(false);
  };
  useEffect(() => { load(); }, []);
  const donations = data.donations?.data || data.donations || [];
  const pending = PENDING.filter(([key]) => data.counts?.[key] > 0);
  const metrics = [
    ['Usuarios', data.kpis?.total_users], ['Donaciones recibidas', data.kpis?.total_donations],
    ['Total recibido', data.kpis ? amount(data.kpis.total_revenue) : null], ['Peticiones', data.kpis?.total_petitions],
  ];
  return <div className="mx-auto max-w-6xl space-y-6">
    <header><p className="text-13 capitalize text-bg/55">{new Date().toLocaleDateString('es-GT', { timeZone: 'America/Guatemala', weekday: 'long', day: 'numeric', month: 'long' })}</p><h1 className="mt-1 text-28 font-bold tracking-tightish">{saludo()}, {(user?.name || 'bienvenido').split(' ')[0]}</h1><p className="mt-2 text-15 text-bg/65">Tu comunidad, sus novedades y lo que necesita atención.</p></header>
    {loading ? <AdminResourceState loading /> : <>
      {!!Object.keys(errors).length && <AdminResourceState error="Algunos datos no están disponibles. Los valores que faltan aparecen como —." onRetry={load} />}
      <section aria-label="Actividad de la iglesia" className="glass-light grid grid-cols-2 divide-x divide-bg/10 rounded-[16px] lg:grid-cols-4">{metrics.map(([label, value]) => <div key={label} className="p-4 sm:p-6"><p className="text-12 text-bg/60">{label}</p><p className="mt-2 text-24 font-bold">{value ?? '—'}</p></div>)}</section>
      <div className="grid gap-5 xl:grid-cols-[1.25fr_1fr]">
        <section className="glass-light rounded-[16px] p-5 sm:p-6"><h2 className="text-18 font-bold">Por atender</h2>{errors.counts ? <p className="mt-4 text-14 text-bg/60">No se pudieron consultar los pendientes.</p> : pending.length ? <div className="mt-4 divide-y divide-bg/10">{pending.map(([key, label, to]) => <Link key={key} to={to} className="focus-ring flex min-h-14 items-center justify-between gap-4 rounded-lg px-2 py-3 text-14 font-semibold hover:bg-white/60"><span>{label}</span><span className="rounded-md bg-bg px-2 py-1 text-12 text-white">{data.counts[key]}</span></Link>)}</div> : <p className="mt-4 text-14 text-bg/60">No hay pendientes de revisión en este momento.</p>}</section>
        <section className="glass-light rounded-[16px] p-5 sm:p-6"><h2 className="text-18 font-bold">Administrar contenido</h2><p className="mt-2 text-14 text-bg/60">Accede a las tareas habituales.</p><div className="mt-5 grid gap-2 sm:grid-cols-2">{[['/admin/cells', 'Células y reuniones'], ['/admin/cell-categories', 'Categorías y fotos'], ['/admin/events', 'Eventos'], ['/admin/social', 'Redes de la iglesia']].map(([to, label]) => <Button key={to} as="link" to={to} variant="outlined" className="!whitespace-normal text-left">{label}</Button>)}</div></section>
      </div>
      <section className="glass-light rounded-[16px] p-5 sm:p-6"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-18 font-bold">Últimas donaciones recibidas</h2><Button as="link" to="/admin/donations" variant="text">Ver todas</Button></div>{errors.donations ? <p className="mt-4 text-14 text-bg/60">No se pudieron consultar las donaciones.</p> : !donations.length ? <p className="mt-4 text-14 text-bg/60">Todavía no hay donaciones recibidas.</p> : <div className="mt-4 divide-y divide-bg/10">{donations.slice(0, 5).map(row => <div key={row.ID} className="flex flex-wrap justify-between gap-3 py-4"><div><p className="text-14 font-semibold">{row.name}</p><p className="mt-1 text-12 text-bg/60">{row.donation_purpose || 'Donación'} · {row.CreatedAt ? new Date(row.CreatedAt).toLocaleDateString('es-GT', { timeZone: 'America/Guatemala' }) : 'Fecha no disponible'}</p></div><p className="text-15 font-bold">{row.currency === 'GTQ' ? amount(row.amount) : `${row.currency} ${Number(row.amount).toFixed(2)}`}</p></div>)}</div>}</section>
      <details onToggle={event => setShowTrend(event.currentTarget.open)} className="glass-light rounded-[16px] p-5 sm:p-6"><summary className="focus-ring cursor-pointer rounded-lg py-2 text-16 font-bold">Más actividad y tendencia</summary><div className="mt-5 space-y-5"><div className="grid gap-5 sm:grid-cols-3">{[['Convertidos', data.cells?.total_converts], ['Reconciliados', data.cells?.total_reconciled], ['Ofrenda acumulada de células', data.cells ? amount(data.cells.total_offering) : null]].map(([label, value]) => <div key={label}><p className="text-13 text-bg/60">{label}</p><p className="mt-2 text-24 font-bold">{value ?? '—'}</p></div>)}</div>{showTrend && !errors.trend && <Suspense fallback={<div className="h-[240px]" aria-hidden="true" />}><TrendChart data={data.trend || []} loading={false} /></Suspense>}</div></details>
    </>}
  </div>;
}
