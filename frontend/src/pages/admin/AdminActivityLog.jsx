import { useCallback, useEffect, useState } from 'react';
import AdminPageHeader from '../../components/ui/AdminPageHeader';
import { useSearchParams } from 'react-router-dom';
import apiClient from '../../lib/apiClient';
import Paginator from '../../components/ui/Paginator';
import { Select } from '../../components/ui/Input';

const ACTIONS = { create: 'Creó', update: 'Cambió', delete: 'Eliminó', approve: 'Aprobó', login: 'Ingresó', payment_decision: 'Revisó un pago' };
const RESOURCES = { user: 'Usuarios', post: 'Blog', event: 'Eventos', boleta: 'Nuevos', cell_report: 'Reportes de célula', volunteer: 'Voluntarios', announcement: 'Anuncios', gallery: 'Galería', receipt: 'Comprobantes', donation: 'Donaciones' };
const options = (names) => Object.entries(names).map(([value, label]) => ({ value, label }));

function fmtDate(d) {
  return new Date(d).toLocaleString('es-ES', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

function detailsText(log) {
 if (log.action !== 'payment_decision') return log.details;
 try { const detail=JSON.parse(log.details); return `Revisión ${detail.revision}: ${detail.previous_state} → ${detail.state}${detail.reason ? '. Motivo: '+detail.reason : ''}`; } catch {return log.details;}
}
export default function AdminActivityLog() {
  const [query,setQuery]=useSearchParams();
  const [error,setError]=useState('');
  const [logs,    setLogs]    = useState([]);
  const [meta,    setMeta]    = useState(null);
  const [page,    setPage]    = useState(1);
  const [loading, setLoading] = useState(true);
  const actionF=query.get('action') || '';
  const setActionF=value=>{setPage(1);setQuery(previous=>{const next=new URLSearchParams(previous);if(value)next.set('action',value);else next.delete('action');return next;});};
  const resourceF=query.get('resource') || '';
  const resourceId=query.get('resource_id') || '';
  const setResourceF=value=>{setPage(1);setQuery(previous=>{const next=new URLSearchParams(previous);next.delete('resource_id');if(value)next.set('resource',value);else next.delete('resource');return next;});};

  const load = useCallback((p = page) => {
    setError('');
    setLoading(true);
    const params = new URLSearchParams({ page: p, limit: 30 });
    if (actionF) params.set('action', actionF);
    if (resourceF) params.set('resource', resourceF);
    if(resourceId)params.set('resource_id',resourceId);
    apiClient.get(`/admin/activity-log?${params}`)
      .then(r => { setLogs(r.data.data || []); setMeta(r.data.meta); })
      .catch(()=>setError('No se pudo consultar el historial.'))
      .finally(() => setLoading(false));
  },[page,actionF,resourceF,resourceId]);

  useEffect(() => { load(page); }, [page,load]);

  return (
    <div>
      {/* Header */}
      <AdminPageHeader title="Actividad" meta={`${meta?.total ?? 0} registros`} />

      <div className="mb-6 grid gap-4 sm:max-w-xl sm:grid-cols-2">
        <Select aria-label="Qué se hizo" value={actionF} onChange={event => setActionF(event.target.value)} options={options(ACTIONS)} placeholder="Toda la actividad" />
        <Select aria-label="Dónde" value={resourceF} onChange={event => setResourceF(event.target.value)} options={options(RESOURCES)} placeholder="Todos los apartados" />
      </div>

      {error && <div role="alert" className="rounded-xl border border-rose/30 p-4 mb-4"><p>{error}</p><button type="button" className="min-h-11 underline focus-ring" onClick={()=>load(page)}>Reintentar</button></div>}
      {/* List */}
      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-6 h-6 rounded-full border-2 border-bg/10 border-t-pri animate-spin" />
        </div>
      ) : logs.length === 0 ? (
        <div className="panel-empty text-center">
          <p className="font-medium text-16 text-bg">Sin actividad registrada</p>
        </div>
      ) : (
        <div className="panel-list">
          {logs.map(log => (
            <div key={log.ID} className="flex flex-col gap-1 py-4 sm:flex-row sm:justify-between sm:gap-6">
              <div className="min-w-0">
                <p className="text-16 text-bg">{log.user_name || `Usuario ${log.user_id}`}</p>
                <p className="text-14 text-bg/65 [overflow-wrap:anywhere]">
                  {ACTIONS[log.action] || log.action} · {RESOURCES[log.resource] || log.resource}{log.resource_id > 0 && ` ${log.resource_id}`}
                </p>
                {log.details && <p className="text-14 text-bg/65 [overflow-wrap:anywhere]">{detailsText(log)}</p>}
              </div>
              <p className="shrink-0 text-14 text-bg/65">{fmtDate(log.CreatedAt)}{log.ip_address && ` · ${log.ip_address}`}</p>
            </div>
          ))}
        </div>
      )}

      <Paginator meta={meta} onPage={setPage} />
    </div>
  );
}
