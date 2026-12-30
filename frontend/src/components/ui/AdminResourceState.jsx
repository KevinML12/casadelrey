import Button from './Button';

export default function AdminResourceState({ loading, error, onRetry, empty }) {
  return <div className={error ? 'glass-light p-6' : 'panel-empty'} role={error ? 'alert' : 'status'}>
    <p className="text-14 text-bg">{loading ? 'Cargando…' : error || empty}</p>
    {error && onRetry && <Button type="button" variant="outlined" className="mt-4" onClick={onRetry}>Reintentar</Button>}
  </div>;
}
