import { useCallback, useEffect, useState } from 'react';
import Figures from '../ui/Figures';
import AdminPageHeader from '../ui/AdminPageHeader';
import apiClient from '../../lib/apiClient';
import useLatestRequest from '../../hooks/useLatestRequest';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/useAuth';
import CellReportForm from './CellReportForm';
import Button from '../ui/Button';
import Chip, { FilterChip } from '../ui/Chip';
import Paginator from '../ui/Paginator';

const STATUS_CONFIG = {
  pendiente: { label: 'Pendiente', color: 'default',   icon: 'schedule' },
  aprobado:  { label: 'Aprobado',  color: 'tertiary',  icon: 'check_circle' },
  rechazado: { label: 'Rechazado', color: 'error',     icon: 'cancel' },
};

const Spinner = () => (
  <div className="flex justify-center py-16">
    <div className="w-6 h-6 rounded-full border-2 border-bg/10 border-t-acento animate-spin" />
  </div>
);

export default function CellReportsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [reports,   setReports]   = useState([]);
  const [stats,     setStats]     = useState(null);
  const [loading,   setLoading]   = useState(true);
  const [showForm,  setShowForm]  = useState(false);
  const [filter,    setFilter]    = useState('');
  const [expanded,  setExpanded]  = useState(null);
  const [approving, setApproving] = useState(null);
  // El servidor entrega 20 por página: sin paginador solo se veían los 20
  // reportes más recientes.
  const [page,      setPage]      = useState(1);
  const [meta,      setMeta]      = useState(null);

  const latest = useLatestRequest();
  const refresh = useCallback(() => {
    // Solo la última consulta pedida toca la pantalla: la respuesta atrasada
    // de un filtro o una página anterior se descarta.
    const current = latest();
    setLoading(true);
    const params = { page };
    if (filter) params.status = filter;
    Promise.all([
      apiClient.get('/admin/cell-reports', { params }).then(r => r.data),
      apiClient.get('/admin/cell-reports/stats').then(r => r.data).catch(() => null),
    ])
      .then(([list, st]) => {
        if (!current()) return;
        setReports(list?.data || []);
        setMeta(list?.meta || null);
        setStats(st);
        if (list?.meta?.pages && page > list.meta.pages) setPage(list.meta.pages);
      })
      .catch(console.error)
      .finally(() => { if (current()) setLoading(false); });
  }, [filter, page, latest]);

  useEffect(() => { refresh(); }, [refresh]);

  const approve = async (id, status) => {
    setApproving(id + status);
    try {
      await apiClient.put(`/admin/cell-reports/${id}/approve`, { status });
      toast.success(status === 'aprobado' ? 'Reporte aprobado' : 'Reporte rechazado');
      refresh();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error al actualizar');
    } finally { setApproving(null); }
  };

  // Lo que se cuenta aquí es solo la página a la vista; el total real lo da
  // el servidor (meta.total). Por eso el encabezado dice «En esta página».
  const pendingCount = reports.filter(r => r.status === 'pendiente').length;
  const total = meta?.total ?? reports.length;

  return (
    <div>

      {/* Page header */}
      <AdminPageHeader title={isAdmin ? "Reportes de célula" : "Células"} meta={isAdmin ? `${total} registros · ${pendingCount} por aprobar en esta página` : `${total} registros`}>
        <Button variant="filled" onClick={() => setShowForm(s => !s)}>
            {showForm ? 'Cerrar formulario' : 'Nuevo reporte'}
          </Button>
      </AdminPageHeader>

      {/* Formulario */}
      {showForm && (
        <div className="glass-light rounded-2xl card-spring mb-8 p-6">
          <CellReportForm onSuccess={refresh} onClose={() => setShowForm(false)} />
        </div>
      )}

      {stats && (
        <div className="mb-8">
          <Figures label="Totales de los reportes" items={[
            ['Asistentes', stats.total_attendees ?? 0], ['Convertidos', stats.total_converts ?? 0],
            ['Reconciliados', stats.total_reconciled ?? 0], ['Ofrenda', `Q${(stats.total_offering ?? 0).toFixed(0)}`],
          ]} />
        </div>
      )}

      {stats?.by_cell?.length > 0 && (
        <details className="mb-8">
          <summary className="focus-ring cursor-pointer rounded-lg py-2 text-14 text-bg/65">Resumen por célula</summary>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full min-w-[34rem] text-left text-14">
              <thead><tr className="border-b border-bg/10">{['Célula', 'Reportes', 'Asistentes', 'Convertidos', 'Reconciliados', 'Ofrenda'].map(h => <th key={h} className="py-3 pr-4 font-normal text-bg/65">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-bg/8">
                {stats.by_cell.map(c => (
                  <tr key={`${c.cell_code}-${c.cell_name}`}>
                    <td className="py-3 pr-4 text-bg">{c.cell_name}{c.cell_code && <span className="ml-2 text-bg/65">{c.cell_code}</span>}</td>
                    {[c.reports, c.total_attendees, c.converts, c.reconciled, `Q${Number(c.total_offering ?? 0).toFixed(0)}`].map((value, i) => <td key={i} className="py-3 pr-4 tabular-nums text-bg/65">{value}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}

      {/* Filter chips */}
      {isAdmin && (
        <div className="flex gap-2 mb-6 flex-wrap">
          {[
            { val: '',          lbl: 'Todos' },
            { val: 'pendiente', lbl: 'Pendientes' },
            { val: 'aprobado',  lbl: 'Aprobados' },
            { val: 'rechazado', lbl: 'Rechazados' },
          ].map(({ val, lbl }) => (
            <FilterChip key={val} selected={filter === val}
              onClick={() => { setPage(1); setFilter(val); }}>
              {lbl}
            </FilterChip>
          ))}
        </div>
      )}

      {/* Lista de reportes */}
      {loading ? <Spinner /> : reports.length === 0 ? (
        <div className="panel-empty text-center">
          <div className="text-center">
            <p className="font-medium text-16 text-bg">Sin reportes</p>
            <p className="text-14 text-bg/65 mt-1">
              {filter ? `No hay reportes con estado "${filter}".` : 'Crea el primero con el botón de arriba.'}
            </p>
          </div>
        </div>
      ) : (
        <div className="panel-list">
          {reports.map(r => {
            const st = STATUS_CONFIG[r.status] || STATUS_CONFIG.pendiente;
            const open = expanded === r.ID;
            return (
              <div key={r.ID}>

                {/* Accordion trigger */}
                <button onClick={() => setExpanded(open ? null : r.ID)}
                  className="w-full text-left flex items-start gap-4 py-5 ">

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      {r.cell_code && (
                        <span className="order-1 text-14 text-bg/65">{r.cell_code}</span>
                      )}
                      <span className="font-medium text-16 text-bg">{r.cell_name}</span>
                      <Chip color={st.color} icon={st.icon}>{st.label}</Chip>
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-14 text-bg/65">
                      {isAdmin && r.leader_name && (
                        <span>{r.leader_name}</span>
                      )}
                      <span>
                        {r.meeting_date ? new Date(r.meeting_date + 'T12:00').toLocaleDateString('es-ES', {
                          day: '2-digit', month: 'short', year: 'numeric'
                        }) : '—'}
                      </span>
                      <span>{r.total_attendees ?? 0} asist.</span>
                      {((r.converts ?? 0) + (r.reconciled ?? 0)) > 0 && (
                        <span className="text-bg">
                          {(r.converts || 0) + (r.reconciled || 0)} nuevos
                        </span>
                      )}
                    </div>
                  </div>

                  <span className="text-14 text-bg/65 shrink-0 mt-1 whitespace-nowrap">
                    {open ? 'Ver menos' : 'Ver más'}
                  </span>
                </button>

                {/* Detalle expandido */}
                {open && (
                  <div className="border-t border-bg/10 p-5 space-y-5 bg-bg/4">

                    {/* Números */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {[
                        { label: 'Asistentes',    value: r.total_attendees ?? 0 },
                        { label: 'Convertidos',   value: r.converts ?? 0 },
                        { label: 'Reconciliados', value: r.reconciled ?? 0 },
                        { label: 'Ofrenda',       value: `Q${Number(r.offering ?? 0).toFixed(0)}` },
                      ].map(({ label, value }) => (
                        <div key={label} className="glass-light rounded-2xl card-spring p-4 flex flex-col gap-2">
                          <div>
                            <p className="text-12 text-bg/65">{label}</p>
                            <p className="text-24 text-bg">{value}</p>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Info adicional */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-14">
                      {[
                        r.pastor_name && { label: 'Pastor', value: r.pastor_name },
                        r.topic       && { label: 'Tema',   value: r.topic },
                        r.host_name   && { label: 'Anfitrión', value: `${r.host_name}${r.host_phone ? ` · ${r.host_phone}` : ''}` },
                        r.address     && { label: 'Dirección', value: r.address },
                      ].filter(Boolean).map(({ label, value }) => (
                        <div key={label} className="flex gap-1.5">
                          <span className="text-bg/65 shrink-0">{label}:</span>
                          <span className="text-bg">{value}</span>
                        </div>
                      ))}
                    </div>

                    {r.photo_url && (
                      <img src={r.photo_url} alt="Foto de la reunión"
                        className="w-full max-h-60 object-cover rounded-2xl border border-bg/10" />
                    )}

                    {r.notes && (
                      <div className="glass-light rounded-[20px] card-spring px-4 py-3">
                        <p className="text-14 text-bg/65 leading-relaxed">{r.notes}</p>
                      </div>
                    )}

                    {/* Botones aprobación */}
                    {isAdmin && r.status === 'pendiente' && (
                      <div className="flex gap-3 pt-2">
                        <Button variant="filled" onClick={() => approve(r.ID, 'aprobado')} disabled={!!approving}>
                          {approving === r.ID + 'aprobado' ? 'Aprobando…' : 'Aprobar'}
                        </Button>
                        <Button variant="outlined" onClick={() => approve(r.ID, 'rechazado')} disabled={!!approving}
                          className="border-rose text-rose before:bg-rose hover:before:opacity-[.08]">
                          {approving === r.ID + 'rechazado' ? 'Rechazando…' : 'Rechazar'}
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {!loading && <Paginator meta={meta} onPage={setPage} />}
    </div>
  );
}
