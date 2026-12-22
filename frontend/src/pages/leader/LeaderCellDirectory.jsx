import { useEffect, useState } from 'react';
import apiClient from '../../lib/apiClient';
import { CELL_TYPES } from '../../lib/cellCodes';

// Los mismos tipos que ofrece el selector de «Células» y «Usuarios».
const typeLabel = value => CELL_TYPES.find(type => type.value === value)?.label || value;

// El servidor arma esta lista con la célula asignada al líder en «Células»
// (y, si no tiene, con el código heredado de «Usuarios»). Antes solo miraba
// ese código heredado y aquí salía «Sin células asignadas» aunque «Mi célula»
// funcionara.
export default function LeaderCellDirectory() {
  const [cells, setCells]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    apiClient.get('/leader/cell-directory')
      .then(r => setCells(Array.isArray(r.data) ? r.data : []))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="flex items-center gap-4 mb-8">
        <div>
          <h1 className="text-headline-s text-bg font-black leading-tight">Directorio de Células</h1>
          <p className="text-body-s text-bg/50 mt-0.5">Tu célula asignada</p>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-6 h-6 rounded-full border-2 border-bg/10 border-t-pri animate-spin" />
        </div>
      ) : error ? (
        <div role="alert" className="border border-rose/30 p-4 rounded-xl">No se pudo cargar el directorio. Recarga la página para volver a intentarlo.</div>
      ) : cells.length === 0 ? (
        <div className="glass-light rounded-[24px] card-spring flex flex-col items-center text-center py-20 px-6 gap-2 text-bg/50">
          <p className="text-body-l text-bg font-medium">Sin células asignadas</p>
          <p className="text-body-s">Un administrador te asigna una célula desde «Células», eligiéndote como líder.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {cells.map(cell => (
            <div key={cell.id} className="glass-light rounded-[24px] card-spring p-5">
              <div className="mb-4">
                {cell.cell_name && <p className="text-title-s text-bg font-bold mb-1">{cell.cell_name}</p>}
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={cell.cell_name ? 'text-label-l font-mono font-bold text-bg' : 'text-title-s text-bg font-bold'}>{cell.cell_code}</span>
                  {cell.cell_type && <span className="text-label-s text-bg/50 px-2 py-0.5 rounded-full bg-bg/8">{typeLabel(cell.cell_type)}</span>}
                </div>
                <p className="text-body-s text-bg/50 mt-1">{cell.member_count} miembro{cell.member_count !== 1 ? 's' : ''}</p>
              </div>
              <div className="space-y-2 text-body-s text-bg/50">
                <p className="text-bg">{cell.name}</p>
                <p>{cell.email}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
