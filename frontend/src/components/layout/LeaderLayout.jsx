import PanelShell from './PanelShell';
import { LEADER_NAV } from '../../lib/panelNav';

export default function LeaderLayout() {
  return <PanelShell nav={LEADER_NAV} home="/leader" title="Panel Líder" menuLabel="Menú de líder" />;
}
