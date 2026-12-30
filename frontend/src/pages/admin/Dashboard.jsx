import { lazy, Suspense, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import apiClient from '../../lib/apiClient';
import { useAuth } from '../../context/useAuth';
import { saludo } from '../../lib/greeting';
import AdminPageHeader from '../../components/ui/AdminPageHeader';
import Figures from '../../components/ui/Figures';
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
  return <div>
    <AdminPageHeader title={`${saludo()}, ${(user?.name || 'bienvenido').split(' ')[0]}`} meta={new Date().toLocaleDateString('es-GT', { timeZone: 'America/Guatemala', weekday: 'long', day: 'numeric', month: 'long' })} />
    {loading ? <AdminResourceState loading /> : <div className="space-y-10">
      {!!Object.keys(errors).length && <AdminResourceState error="Algunos datos no están disponibles. Los valores que faltan aparecen como —." onRetry={load} />}
      <section>
        <h2 className="font-medium mb-3 text-18">Por atender</h2>
        {errors.counts ? <p className="text-14 text-bg/65">No se pudieron consultar los pendientes.</p> : pending.length ? <div className="panel-list">{pending.map(([key, label, to]) => <Link key={key} to={to} className="focus-ring flex min-h-14 items-center justify-between gap-4 py-3 text-16 hover:text-bg/65"><span>{label}</span><span className="tabular-nums">{data.counts[key]}</span></Link>)}</div> : <p className="text-14 text-bg/65">No hay nada pendiente.</p>}
      </section>
      <Figures label="Actividad de la iglesia" items={metrics} />
      <details onToggle={event => setShowTrend(event.currentTarget.open)}>
        <summary className="focus-ring cursor-pointer rounded-lg py-2 text-14 text-bg/65">Más actividad</summary>
        <div className="mt-6 space-y-10">
          <Figures label="Actividad de las células" items={[['Convertidos', data.cells?.total_converts], ['Reconciliados', data.cells?.total_reconciled], ['Ofrenda de células', data.cells ? amount(data.cells.total_offering) : null]]} />
          <section>
            <h2 className="font-medium mb-3 text-18">Últimas donaciones recibidas</h2>
            {errors.donations ? <p className="text-14 text-bg/65">No se pudieron consultar las donaciones.</p> : !donations.length ? <p className="text-14 text-bg/65">Todavía no hay donaciones recibidas.</p> : <div className="panel-list">{donations.slice(0, 5).map(row => <div key={row.ID} className="flex flex-wrap items-baseline justify-between gap-3 py-3"><p className="text-16">{row.name}<span className="ml-3 text-14 text-bg/65">{row.donation_purpose || 'Donación'} · {row.CreatedAt ? new Date(row.CreatedAt).toLocaleDateString('es-GT', { timeZone: 'America/Guatemala' }) : 'Fecha no disponible'}</span></p><p className="text-16 tabular-nums">{row.currency === 'GTQ' ? amount(row.amount) : `${row.currency} ${Number(row.amount).toFixed(2)}`}</p></div>)}</div>}
          </section>
          {showTrend && !errors.trend && <Suspense fallback={<div className="h-[240px]" aria-hidden="true" />}><TrendChart data={data.trend || []} loading={false} /></Suspense>}
        </div>
      </details>
    </div>}
  </div>;
}
