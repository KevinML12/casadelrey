import ModalWrapper from '../../components/ui/ModalWrapper';
import { useCallback, useEffect, useState } from 'react';
import apiClient from '../../lib/apiClient';
import useLatestRequest from '../../hooks/useLatestRequest';
import toast from 'react-hot-toast';
import Chip, { FilterChip } from '../../components/ui/Chip';
import ReceiptFile from '../../components/sections/ReceiptFile';
import Paginator from '../../components/ui/Paginator';
import { Link } from 'react-router-dom';

const STATUS = {
  pendiente:  { label: 'Pendiente',  color: 'default' },
  verificado: { label: 'Verificado', color: 'tertiary' },
  rechazado:  { label: 'Rechazado', color: 'error' },
};

function RevertSection({ receipt, onDone, onClose }) {
  const [confirm, setConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [reason,setReason]=useState('');

  const revert = async () => {
    setLoading(true);
    try {
      await apiClient.put(`/admin/receipts/${receipt.ID}/revert`,{reason:reason.trim()});
      toast.success('Comprobante revertido a pendiente');
      onDone();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error al revertir');
    } finally { setLoading(false); }
  };

  if (!confirm) return (
    <button onClick={() => setConfirm(true)}
      className="w-full flex items-center justify-center gap-2 h-10 rounded-xl border border-bg/10 text-label-l text-bg/50 hover:bg-bg/8 transition-colors">
      Revertir a pendiente
    </button>
  );

  return (
    <div className="glass-light rounded-[24px] card-spring p-4 space-y-3 animate-fade-in">
      <p className="text-body-s text-bg font-semibold">¿Revertir este comprobante a pendiente?</p>
      <p className="text-body-s text-bg/50">Volverá a aparecer en la cola de verificación y deberás revisarlo nuevamente.</p>
      <label className="block text-14 font-semibold">Motivo de la revisión<textarea value={reason} onChange={event=>setReason(event.target.value)} maxLength={255} className="input-light mt-2" rows={2} required /></label>
      <div className="flex gap-2">
        <button onClick={revert} disabled={loading || !reason.trim()}
          className="flex-1 flex items-center justify-center gap-2 h-10 rounded-xl bg-bg text-white text-label-l font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity">
          {loading ? 'Revirtiendo…' : 'Sí, revertir'}
        </button>
        <button onClick={() => setConfirm(false)}
          className="flex-1 h-10 rounded-xl border border-bg/10 text-label-l text-bg/50 hover:bg-bg/8 transition-colors">
          Cancelar
        </button>
      </div>
    </div>
  );
}

function VerifyModal({ receipt, onClose, onDone }) {
  const [status,   setStatus]   = useState('verificado');
  const [reason,   setReason]   = useState('');
  const [loading,  setLoading]  = useState(false);
  // Doble confirmación: solo se activa al intentar rechazar
  const [confirmStep, setConfirmStep] = useState(false);

  const handleAction = () => {
    // Si va a rechazar → pedir doble confirmación
    if (status === 'rechazado' && !confirmStep) {
      setConfirmStep(true);
      return;
    }
    submit();
  };

  const submit = async () => {
    setLoading(true);
    try {
      await apiClient.put(`/admin/receipts/${receipt.ID}/verify`, {
        status,
        rejection_reason: reason,
      });
      toast.success(status === 'verificado' ? 'Comprobante verificado' : 'Comprobante rechazado');
      onDone();
      onClose();
    } catch (err) { toast.error(err.response?.data?.error || 'Error al verificar'); }
    finally { setLoading(false); }
  };

  return (
    <ModalWrapper onClose={onClose} ariaLabel="Revisión de comprobante" wide>
      <div className="grid md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] gap-5">

        <div className="md:col-span-2 border-b border-bg/15 pb-4">
          <h3 className="text-title-l text-bg font-bold">Verificar comprobante</h3>
          <Link className="inline-flex min-h-11 items-center text-14 font-semibold underline focus-ring" to={`/admin/activity-log?resource=receipt&resource_id=${receipt.ID}`}>Ver historial de decisiones</Link>

        </div>

        {/* Foto del comprobante */}
        {receipt.receipt_image_url && (
          <div className="px-6 pt-5">
            <ReceiptFile receipt={receipt} />
            <p className="text-label-s text-bg/50 mt-1.5 text-center">Toca la imagen para verla en tamaño completo</p>
          </div>
        )}

        <div className="min-w-0">
        <div className="py-4 space-y-2">
          {[
            { label: 'Pagador',    value: receipt.payer_name },
            { label: 'Teléfono',   value: receipt.payer_phone || '—' },
            { label: 'Monto',      value: `Q${Number(receipt.amount).toFixed(2)}` },
            { label: 'Banco',      value: receipt.bank_name || '—' },
            { label: 'Referencia', value: receipt.reference_number || '—' },
            { label: 'Propósito',  value: receipt.purpose || '—' },
          ].map(({ label, value }) => (
            <div key={label} className="flex gap-2 text-body-s">
              <span className="text-bg/50 w-24 shrink-0">{label}</span>
              <span className="text-bg font-medium">{value}</span>
            </div>
          ))}
        </div>

        {/* Decisión */}
        <div className="pb-3 space-y-3 border-t border-bg/10 pt-4">

          {/* Solo mostrar selección si el comprobante está pendiente */}
          {receipt.status === 'pendiente' && !confirmStep && (
            <>
              <div className="flex gap-3">
                {['verificado', 'rechazado'].map(s => (
                  <button key={s} onClick={() => { setStatus(s); setConfirmStep(false); }}
                    className={`flex-1 flex items-center justify-center gap-2 h-10 rounded-xl text-label-l font-semibold transition-colors ${
                      status === s
                        ? s === 'verificado' ? 'bg-ter-con text-on-ter-con' : 'bg-err-con text-err'
                        : 'border border-bg/10 text-bg/50 hover:bg-bg/8'
                    }`}>
                    {s === 'verificado' ? 'Aprobar' : 'Rechazar'}
                  </button>
                ))}
              </div>
              {status === 'rechazado' && (
                <textarea rows={2} value={reason} onChange={e => setReason(e.target.value)}
                  aria-label="Motivo del rechazo" maxLength={255} placeholder="Explica qué debe corregirse…"
                  className="w-full px-4 py-2.5 rounded-xl border border-bg/10 bg-transparent text-body-s text-bg placeholder:text-bg/50 focus:outline-none focus:border-pri resize-none" />
              )}
              <button onClick={handleAction} disabled={loading || (status === 'rechazado' && !reason.trim())}
                className={`w-full flex items-center justify-center gap-2 h-11 rounded-xl text-label-l font-semibold transition-opacity disabled:opacity-50 ${
                  status === 'rechazado' ? 'bg-err text-ink hover:opacity-90' : 'bg-bg text-white hover:opacity-90'
                }`}>
                {loading ? 'Guardando…' : status === 'rechazado' ? 'Rechazar comprobante' : 'Aprobar comprobante'}
              </button>
            </>
          )}

          {/* Doble confirmación de rechazo */}
          {confirmStep && (
            <div className="rounded-2xl border-2 border-err bg-err-con/20 p-4 space-y-3 animate-fade-in">
              <p className="text-body-s text-bg font-semibold">¿Confirmas el rechazo?</p>
              <p className="text-body-s text-bg/50">
                Esta acción guarda el rechazo y prepara un correo con un enlace seguro para corregir el comprobante.
                Puedes revertirla después si cometiste un error.
              </p>
              {reason && <p className="text-label-s text-err">Razón: {reason}</p>}
              <div className="flex gap-2">
                <button onClick={submit} disabled={loading}
                  className="flex-1 flex items-center justify-center gap-2 h-10 rounded-xl bg-err text-ink text-label-l font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity">
                  {loading ? 'Rechazando…' : 'Sí, rechazar'}
                </button>
                <button onClick={() => setConfirmStep(false)}
                  className="flex-1 h-10 rounded-xl border border-bg/10 text-label-l text-bg/50 hover:bg-bg/8 transition-colors">
                  Volver
                </button>
              </div>
            </div>
          )}

          {/* Revertir — visible si ya fue procesado */}
          {receipt.status !== 'pendiente' && !confirmStep && (
            <RevertSection receipt={receipt} onDone={onDone} onClose={onClose} />
          )}
        </div>
        </div>
      </div>
    </ModalWrapper>
  );
}

export default function AdminReceipts() {
  const [receipts, setReceipts] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [filter,   setFilter]   = useState('');
  const [selected, setSelected] = useState(null);
  const [error,setError]=useState('');
  // El servidor entrega 20 por página: sin paginador solo se veían los 20
  // comprobantes más recientes.
  const [page,     setPage]     = useState(1);
  const [meta,     setMeta]     = useState(null);

  const latest = useLatestRequest();
  const load = useCallback(() => {
    // Solo la última consulta pedida toca la pantalla: la respuesta atrasada
    // de un filtro o una página anterior se descarta.
    const current = latest();
    setError('');
    setLoading(true);
    const params = { page };
    if (filter) params.status = filter;
    apiClient.get('/admin/receipts', { params })
      .then(r => {
        if (!current()) return;
        setReceipts(r.data?.data || []);
        setMeta(r.data?.meta || null);
        if (r.data?.meta?.pages && page > r.data.meta.pages) setPage(r.data.meta.pages);
      })
      .catch(() => { if (current()) setError('No se pudieron cargar los comprobantes. Vuelve a intentarlo.'); })
      .finally(() => { if (current()) setLoading(false); });
  },[filter, page, latest]);

  useEffect(() => { load(); }, [load]);

  // Solo cuenta la página a la vista; el total real lo da el servidor.
  const pending   = receipts.filter(r => r.status === 'pendiente').length;
  const total     = meta?.total ?? receipts.length;
  const pick      = value => { setPage(1); setFilter(value); };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      {selected && <VerifyModal receipt={selected} onClose={() => setSelected(null)} onDone={load} />}

      {error && <div role="alert" className="border border-rose/30 p-4 mb-5 rounded-xl">{error}<button type="button" className="min-h-11 ml-3 underline focus-ring" onClick={load}>Reintentar</button></div>}
      {/* Header */}
      <div className="flex items-start justify-between mb-8 gap-4 flex-wrap">
        <div>
          <h1 className="text-headline-s text-bg font-black">Comprobantes</h1>
          <p className="text-body-s text-bg/50 mt-0.5">
            {filter === 'pendiente'
              ? <><span className="text-bg font-semibold">{total}</span> pendiente{total !== 1 ? 's' : ''} de verificar</>
              : <>{total} registros · En esta página: <span className="text-bg font-semibold">{pending}</span> pendiente{pending !== 1 ? 's' : ''} de verificar</>}
          </p>
        </div>
      </div>

      {/* Filtros */}
      <div className="flex gap-2 mb-6 flex-wrap">
        <FilterChip selected={filter === ''} onClick={() => pick('')}>Todos</FilterChip>
        <FilterChip selected={filter === 'pendiente'}  onClick={() => pick('pendiente')}>Pendientes</FilterChip>
        <FilterChip selected={filter === 'verificado'} onClick={() => pick('verificado')}>Verificados</FilterChip>
        <FilterChip selected={filter === 'rechazado'}  onClick={() => pick('rechazado')}>Rechazados</FilterChip>
      </div>

      {/* Lista */}
      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-6 h-6 rounded-full border-2 border-bg/10 border-t-pri animate-spin" />
        </div>
      ) : receipts.length === 0 ? (
        <div className="glass-light rounded-[24px] card-spring flex flex-col items-center py-20 gap-4 text-bg/50">
          <p className="text-body-l text-bg font-medium">Sin comprobantes</p>
          <p className="text-body-s">Los comprobantes enviados por los usuarios aparecerán aquí.</p>
        </div>
      ) : (
        <div className="glass-light rounded-[24px] card-spring overflow-hidden divide-y divide-bg/8">
          {receipts.map(r => {
            const st = STATUS[r.status] || STATUS.pendiente;
            return (
              <div key={r.ID} className="flex items-start gap-4 p-5 hover:bg-bg/8 transition-colors">

                {/* Miniatura */}
                {r.receipt_image_url ? (
                  <ReceiptFile receipt={r} thumbnail onClick={() => setSelected(r)} />
                ) : (
                  <div className="w-14 h-14 rounded-xl bg-bg/8 shrink-0" />
                )}

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span className="text-body-l text-bg font-medium">{r.payer_name}</span>
                    <Chip color={st.color}>{st.label}</Chip>
                    <span className="text-label-l text-bg font-bold">Q{Number(r.amount).toFixed(2)}</span>
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-body-s text-bg/50">
                    {r.bank_name && <span>{r.bank_name}</span>}
                    {r.reference_number && <span>{r.reference_number}</span>}
                    {r.payer_phone && <span>{r.payer_phone}</span>}
                    {r.purpose && <span>{r.purpose}</span>}
                  </div>
                  {r.rejection_reason && (
                    <p className="text-label-s text-err mt-1.5">Rechazo: {r.rejection_reason}</p>
                  )}
                </div>

                {/* Fecha + acción */}
                <div className="flex items-center gap-2 shrink-0">
                  <p className="text-label-s text-bg/50 hidden sm:block">
                    {r.CreatedAt ? new Date(r.CreatedAt).toLocaleDateString('es-ES', { day: '2-digit', month: 'short' }) : '—'}
                  </p>
                  {r.status === 'pendiente' && (
                    <button onClick={() => setSelected(r)}
                      className="flex items-center gap-1.5 px-3 h-8 rounded-lg bg-bg text-white text-label-m font-semibold hover:opacity-90 transition-opacity">
                      Verificar
                    </button>
                  )}
                  {r.status !== 'pendiente' && (
                    <button onClick={() => setSelected(r)} className="text-13 font-semibold text-bg/55 hover:text-bg transition-colors">
                      Ver detalle
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {!loading && <Paginator meta={meta} onPage={setPage} />}
    </div>
  );
}
