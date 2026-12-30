import PanelShell from './PanelShell';
import { ADMIN_NAV } from '../../lib/panelNav';

export default function AdminLayout() {
  return <PanelShell nav={ADMIN_NAV} home="/admin" title="Administración" menuLabel="Menú de administración" />;
}
