import { useEffect, useState } from 'react';
import AdminPageHeader from '../../components/ui/AdminPageHeader';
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
    <div>
      <AdminPageHeader title="Directorio" />

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-6 h-6 rounded-full border-2 border-bg/10 border-t-pri animate-spin" />
        </div>
      ) : error ? (
        <div role="alert" className="border border-rose/30 p-4 rounded-xl">No se pudo cargar el directorio. Recarga la página para volver a intentarlo.</div>
      ) : cells.length === 0 ? (
        <div className="glass-light rounded-2xl card-spring flex flex-col items-center text-center py-20 px-6 gap-2 text-bg/65">
          <p className="font-medium text-16 text-bg">Sin células asignadas</p>
          <p className="text-14">Un administrador te asigna una célula desde «Células», eligiéndote como líder.</p>
        </div>
      ) : (
        <div className="panel-list">
          {cells.map(cell => (
            <div key={cell.id} className="flex flex-col gap-3 py-5 sm:flex-row sm:justify-between sm:gap-6">
              <div>
                {cell.cell_name && <p className="font-medium text-16 text-bg mb-1">{cell.cell_name}</p>}
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={cell.cell_name ? 'text-14 text-bg/65' : 'text-16 font-medium text-bg'}>{cell.cell_code}</span>
                  {cell.cell_type && <span className="text-14 text-bg/65">{typeLabel(cell.cell_type)}</span>}
                </div>
                <p className="text-14 text-bg/65 mt-1">{cell.member_count} miembro{cell.member_count !== 1 ? 's' : ''}</p>
              </div>
              <div className="text-14 text-bg/65 sm:text-right">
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
