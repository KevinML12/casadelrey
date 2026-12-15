import { ResponsiveContainer, ComposedChart, Area, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';

const fmtShortDate = (iso) => {
  const d = new Date(iso + 'T12:00:00');
  return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
};

function TrendTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const amount = payload.find(p => p.dataKey === 'donations_amount')?.value ?? 0;
  const users = payload.find(p => p.dataKey === 'new_users')?.value ?? 0;
  return (
    <div className="glass-light rounded-[14px] px-3.5 py-2.5 shadow-card-lg">
      <p className="text-11 text-bg/50 font-semibold uppercase tracking-widest mb-1">{fmtShortDate(label)}</p>
      <p className="text-13 text-bg font-bold">Q{Number(amount).toFixed(0)} recaudado</p>
      {users > 0 && <p className="text-12 text-bg/60 mt-0.5">{users} usuario{users !== 1 ? 's' : ''} nuevo{users !== 1 ? 's' : ''}</p>}
    </div>
  );
}

// Tendencia de los ultimos N dias — pensada como el "objeto" visual que le
// faltaba al dashboard (antes solo tenia grillas de numeros). Area = plata
// recaudada por dia (eje izq), linea punteada = usuarios nuevos (eje der,
// escala independiente porque las magnitudes no son comparables).
export default function TrendChart({ data, loading }) {
  const totalAmount = data.reduce((s, d) => s + (d.donations_amount || 0), 0);
  const totalUsers  = data.reduce((s, d) => s + (d.new_users || 0), 0);
  const avgDaily    = data.length ? totalAmount / data.length : 0;

  return (
    <div className="glass-light rounded-[16px] p-6 md:p-7 lg:col-span-2 min-w-0">
      <div className="flex items-center justify-between mb-1 flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <p className="text-13 text-bg/45 font-semibold uppercase tracking-widest">Tendencia · últimos 30 días</p>
        </div>
        <div className="flex items-center gap-4 text-13">
          <span className="text-bg/50">Total <strong className="text-bg font-bold">Q{totalAmount.toFixed(0)}</strong></span>
          <span className="text-bg/50">Promedio/día <strong className="text-bg font-bold">Q{avgDaily.toFixed(0)}</strong></span>
          <span className="text-bg/50">Usuarios nuevos <strong className="text-bg font-bold">{totalUsers}</strong></span>
        </div>
      </div>

      {loading ? (
        <div className="h-[240px] flex items-center justify-center">
          <div className="w-6 h-6 rounded-full border-2 border-bg/12 border-t-acento animate-spin" />
        </div>
      ) : (
        <div className="h-[240px] mt-3 -ml-2">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--acento)" stopOpacity={0.28} />
                  <stop offset="100%" stopColor="var(--acento)" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="var(--bg)" strokeOpacity={0.08} />
              <XAxis
                dataKey="date" tickFormatter={fmtShortDate}
                tick={{ fill: 'var(--bg)', fillOpacity: 0.4, fontSize: 11 }}
                axisLine={false} tickLine={false} minTickGap={28}
              />
              <YAxis yAxisId="amount" hide />
              <YAxis yAxisId="users" orientation="right" hide />
              <Tooltip content={<TrendTooltip />} cursor={{ stroke: 'var(--bg)', strokeOpacity: 0.15 }} />
              <Area
                yAxisId="amount" type="monotone" dataKey="donations_amount"
                stroke="var(--acento)" strokeWidth={2.5} fill="url(#trendFill)"
              />
              <Line
                yAxisId="users" type="monotone" dataKey="new_users"
                stroke="var(--bg)" strokeWidth={2} strokeDasharray="4 3" dot={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
