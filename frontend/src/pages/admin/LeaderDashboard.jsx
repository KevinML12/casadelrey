import { useEffect, useState } from 'react';
import apiClient from '../../lib/apiClient';
import { useAuth } from '../../context/useAuth';
import { saludo } from '../../lib/greeting';
import AdminPageHeader from '../../components/ui/AdminPageHeader';
import Figures from '../../components/ui/Figures';

const Spinner = () => (
  <div className="p-6 flex justify-center py-20">
    <div className="w-6 h-6 rounded-full border-2 border-bg/15 border-t-acento animate-spin" />
  </div>
);

export default function LeaderDashboard() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [kpis,    setKpis]    = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const endpoint = isAdmin ? '/admin/cell-reports/stats' : '/leader/kpis';
    apiClient.get(endpoint)
      .then(r => setKpis(r.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [isAdmin]);

  if (loading) return <Spinner />;

  const figures = [
    ['Reportes', kpis?.total_reports ?? 0], ['Asistentes', kpis?.total_attendees ?? 0], ['Convertidos', kpis?.total_converts ?? 0],
    ...(isAdmin ? [] : [['Pendientes', kpis?.pending_reports ?? 0], ['Aprobados', kpis?.approved_reports ?? 0], ['Nuevos', kpis?.total_boletas ?? 0]]),
  ];
  const rows = isAdmin
    ? (kpis?.by_cell || []).map(c => ({ id: `${c.cell_code}-${c.cell_name}`, name: c.cell_name, detail: `${c.reports} reportes · ${c.total_attendees} asistentes` }))
    : (kpis?.recent_reports || []).map(r => ({ id: r.ID, name: r.cell_name, detail: `${r.meeting_date || '—'} · ${r.total_attendees ?? 0} asistentes` }));

  return (
    <div>
      <AdminPageHeader title={isAdmin ? 'Todas las células' : `${saludo()}, ${(user?.name || 'bienvenido').split(' ')[0]}`} />
      <Figures label="Totales de tus reportes" items={figures} />
      {rows.length > 0 && (
        <section className="mt-10">
          <h2 className="font-medium mb-3 text-18">{isAdmin ? 'Por célula' : 'Últimos reportes'}</h2>
          <div className="panel-list">
            {rows.map(row => (
              <div key={row.id} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-3">
                <span className="text-16 text-bg">{row.name}</span>
                <span className="text-14 text-bg/65">{row.detail}</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
