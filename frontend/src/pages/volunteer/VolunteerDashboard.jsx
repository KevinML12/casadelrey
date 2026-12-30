import { useEffect, useState } from 'react';
import { useAuth } from '../../context/useAuth';
import { saludo } from '../../lib/greeting';
import AdminPageHeader from '../../components/ui/AdminPageHeader';
import apiClient from '../../lib/apiClient';
import toast from 'react-hot-toast';
import Input, { Textarea } from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { useVolunteerAreas } from '../../lib/volunteerAreas';
import { whatsappNumber } from '../../lib/whatsapp';
import VolunteerReportForm from '../../components/sections/VolunteerReportForm';
import ModalWrapper from '../../components/ui/ModalWrapper';
import VolunteerReports from '../../components/sections/VolunteerReports';
const Spinner = () => (
  <div className="flex items-center justify-center py-12">
    <div className="w-6 h-6 rounded-full border-2 border-bg/10 border-t-acento animate-spin" />
  </div>
);

function GoalCard({ goal, onToggle, onDelete }) {
  return (
    <div className={`flex items-start gap-4 py-4 ${goal.completed ? 'opacity-60' : ''}`}>
      <button
        onClick={() => onToggle(goal)}
        className={`mt-0.5 w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
          goal.completed ? 'bg-acento-soft border-transparent' : 'border-bg/10 hover:border-acento'
        }`}
      />
      <div className="flex-1 min-w-0">
        <p className={`text-14 ${goal.completed ? 'line-through text-bg/65' : 'text-bg'}`}>
          {goal.title}
        </p>
        {goal.description && (
          <p className="text-14 text-bg/65 mt-1 leading-relaxed">{goal.description}</p>
        )}
        {goal.target_date && (
          <p className="text-12 text-bg/65 mt-2">
            {new Date(goal.target_date + 'T12:00').toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' })}
          </p>
        )}
      </div>
      <button
        onClick={() => onDelete(goal.ID)}
        className="shrink-0 text-14 text-bg/65 hover:text-rose transition-colors"
      >
        Eliminar
      </button>
    </div>
  );
}

function NewGoalForm({ onSave, onCancel }) {
  const [form, setForm] = useState({ title: '', description: '', target_date: '' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) { toast.error('El título es obligatorio'); return; }
    setLoading(true);
    try {
      await apiClient.post('/profile/goals', form);
      toast.success('Meta creada');
      onSave();
    } catch { toast.error('Error al crear la meta'); }
    finally { setLoading(false); }
  };

  return (
    <form onSubmit={handleSubmit} className="glass-light rounded-2xl card-spring space-y-3 p-4">
      <Input
        value={form.title}
        onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
        placeholder="¿Cuál es tu meta?"
        required
        autoFocus
      />
      <Textarea
        rows={2}
        value={form.description}
        onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
        placeholder="Descripción (opcional)"
      />
      <Input
        type="date"
        value={form.target_date}
        onChange={e => setForm(p => ({ ...p, target_date: e.target.value }))}
      />
      <div className="flex gap-2 pt-1">
        <Button type="submit" variant="filled" disabled={loading}>
          {loading ? 'Guardando…' : 'Guardar'}
        </Button>
        <Button type="button" variant="text" onClick={onCancel}>Cancelar</Button>
      </div>
    </form>
  );
}

export default function VolunteerDashboard() {
  const { user } = useAuth();
  // Departamentos reales (DB, editable desde /admin/volunteer-areas) --
  // antes este dashboard tenia su PROPIA copia hardcodeada (DEPT_INFO)
  // con iconos y descripciones que podian desincronizarse de las que ve
  // el publico.
  const areas = useVolunteerAreas();
  const [volunteer, setVolunteer] = useState(null);
  const [leaders,   setLeaders]   = useState([]);
  const [goals,     setGoals]     = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [showForm,  setShowForm]  = useState(false);
  const [showReportForm, setShowReportForm] = useState(false);
  const [reportRevision, setReportRevision] = useState(0);

  const loadData = async () => {
    setLoading(true);
    try {
      const [goalsRes, volRes, leadersRes] = await Promise.allSettled([
        apiClient.get('/profile/goals'),
        apiClient.get('/volunteer/me'),
        apiClient.get('/leaders'),
      ]);
      if (goalsRes.status === 'fulfilled')   setGoals(goalsRes.value.data || []);
      if (volRes.status === 'fulfilled')     setVolunteer(volRes.value.data);
      if (leadersRes.status === 'fulfilled') setLeaders(leadersRes.value.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const toggleGoal = async (goal) => {
    try {
      await apiClient.put(`/profile/goals/${goal.ID}`, { ...goal, completed: !goal.completed });
      setGoals(prev => prev.map(g => g.ID === goal.ID ? { ...g, completed: !g.completed } : g));
    } catch { toast.error('Error al actualizar meta'); }
  };

  const deleteGoal = async (id) => {
    if (!confirm('¿Eliminar esta meta?')) return;
    try {
      await apiClient.delete(`/profile/goals/${id}`);
      setGoals(prev => prev.filter(g => g.ID !== id));
      toast.success('Meta eliminada');
    } catch { toast.error('Error al eliminar'); }
  };

  const deptArea = volunteer?.department ? areas.find(a => a.value === volunteer.department) : null;
  const dept = deptArea ? { label: deptArea.title, desc: deptArea.desc } : null;

  // "Tu líder": cruza el nombre del líder asignado con el directorio
  // público (/leaders, curado en /admin/leaders) para foto y contacto.
  const normName = (x) => (x || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
  const myLeader = volunteer?.assigned_leader_name
    ? leaders.find(l => normName(l.name) === normName(volunteer.assigned_leader_name))
    : null;
  const pending   = goals.filter(g => !g.completed).length;
  const completed = goals.filter(g => g.completed).length;

  return (
    <div className="space-y-10">
      <div>
        <AdminPageHeader title={`${saludo()}, ${(user?.name || 'bienvenido').split(' ')[0]}`} meta={dept?.label} />
        {dept && <p className="-mt-4 max-w-2xl text-14 leading-relaxed text-bg/65">{dept.desc}</p>}
      </div>

      {/* Tu líder — comunicación directa (directorio /admin/leaders) */}
      {volunteer?.assigned_leader_name ? (
        <section>
          <h2 className="mb-3 text-18 font-medium text-bg">Tu líder</h2>
          <div className="flex flex-wrap items-center gap-4">
            {myLeader?.photo_url ? (
              <img src={myLeader.photo_url} alt={volunteer.assigned_leader_name}
                className="w-14 h-14 rounded-full object-cover border border-bg/10 shrink-0" />
            ) : (
              <div className="font-medium w-14 h-14 rounded-full bg-bg/8 border border-bg/10 grid place-items-center shrink-0 text-18 text-bg/65">
                {(volunteer.assigned_leader_name || '?')[0].toUpperCase()}
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="font-medium text-16 text-bg truncate">{volunteer.assigned_leader_name}</p>
              {myLeader?.area && <p className="text-14 text-bg/65 truncate">{myLeader.area}</p>}
            </div>
            <div className="flex min-w-0 flex-wrap gap-2">
              {whatsappNumber(myLeader?.phone) && (
                <a
                  href={`https://wa.me/${whatsappNumber(myLeader.phone)}?text=${encodeURIComponent(`Hola ${volunteer.assigned_leader_name.split(' ')[0]}, soy ${user?.name || 'voluntario'} de ${dept?.label || 'voluntariado'}.`)}`}
                  target="_blank" rel="noopener noreferrer"
                  className="focus-ring inline-flex min-h-11 items-center rounded-xl bg-bg px-5 text-14 font-medium text-white transition-opacity hover:opacity-90"
                >
                  WhatsApp
                </a>
              )}
              {myLeader?.email && (
                <a href={`mailto:${myLeader.email}`} title={myLeader.email}
                  className="focus-ring inline-flex min-h-11 max-w-full items-center break-all rounded-xl border border-bg/15 px-5 text-14 text-bg transition-colors hover:bg-bg/5">
                  {myLeader.email}
                </a>
              )}
            </div>
          </div>
          {!myLeader && (
            <p className="text-14 text-bg/65 mt-3">
              Tu líder aún no tiene contacto en el directorio — pídele al equipo que lo agregue en el panel.
            </p>
          )}
        </section>
      ) : volunteer && (
        <section>
          <p className="text-14 text-bg/65">
            Aún no te asignan líder. El equipo se comunicará contigo pronto.
          </p>
        </section>
      )}

      {showReportForm && (
        <ModalWrapper onClose={() => setShowReportForm(false)} ariaLabel="Reporte de servicio">
          <VolunteerReportForm onSuccess={() => setReportRevision(value => value + 1)} />
        </ModalWrapper>
      )}

      <VolunteerReports revision={reportRevision} action={<Button onClick={() => setShowReportForm(true)}>Nuevo Reporte</Button>} />

      {/* Mis metas */}
      <section>
        <div className="mb-3 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-18 font-medium text-bg">Mis metas</h2>
            {goals.length > 0 && <p className="text-14 text-bg/65">{pending} por hacer · {completed} completadas</p>}
          </div>
          <Button variant="outlined" onClick={() => setShowForm(s => !s)}>
            {showForm ? 'Cancelar' : 'Nueva meta'}
          </Button>
        </div>

        {showForm && (
          <div className="mb-4">
            <NewGoalForm
              onSave={() => { setShowForm(false); loadData(); }}
              onCancel={() => setShowForm(false)}
            />
          </div>
        )}

        {loading ? <Spinner /> : goals.length === 0 ? (
          <div className="panel-list"><div className="panel-empty text-center text-14 text-bg/65">Aún no tienes metas registradas.</div></div>
        ) : (
          <div className="panel-list">
            {/* Pendientes primero */}
            {goals.filter(g => !g.completed).map(g => (
              <GoalCard key={g.ID} goal={g} onToggle={toggleGoal} onDelete={deleteGoal} />
            ))}
            {/* Completadas abajo */}
            {goals.filter(g => g.completed).map(g => (
              <GoalCard key={g.ID} goal={g} onToggle={toggleGoal} onDelete={deleteGoal} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
