// ============================================================
//  ProfilePage — el perfil de quien inició sesión: quién es y sus metas.
//  En la página, sin tarjetas: el nombre, y las metas en renglones.
// ============================================================
import { useEffect, useState } from 'react';
import { useAuth } from '../../context/useAuth';
import toast from 'react-hot-toast';
import apiClient from '../../lib/apiClient';
import Apertura from '../../components/ui/Apertura';
import Foto from '../../components/ui/Foto';
import Brote, { BroteLista, BroteItem, Pieza } from '../../components/ui/Brote';
import { Campo } from '../../components/ui/Campo';
import { useSitePhoto } from '../../lib/feed';
import { useVida } from '../../lib/vida';

const RESPALDO = '/images/bg-hero.jpg';

export default function ProfilePage() {
  const { user } = useAuth();
  const portada = useSitePhoto('hero_perfil', RESPALDO);
  const vida = useVida(14, [portada]);
  const [goals,    setGoals]    = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [newTitle, setNewTitle] = useState('');
  const [adding,   setAdding]   = useState(false);

  const loadGoals = () => {
    apiClient.get('/profile/goals')
      .then(r => setGoals(r.data || []))
      .catch(() => setGoals([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadGoals(); }, []);

  const addGoal = async (e) => {
    e?.preventDefault();
    if (!newTitle.trim()) return;
    setAdding(true);
    try {
      await apiClient.post('/profile/goals', { title: newTitle.trim() });
      setNewTitle('');
      loadGoals();
      toast.success('Meta agregada');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error al agregar');
    } finally { setAdding(false); }
  };

  const toggleGoal = async (g) => {
    try {
      await apiClient.put(`/profile/goals/${g.ID}`, { completed: !g.completed });
      loadGoals();
    } catch { toast.error('Error al actualizar'); }
  };

  const deleteGoal = async (id) => {
    try {
      await apiClient.delete(`/profile/goals/${id}`);
      loadGoals();
      toast.success('Meta eliminada');
    } catch { toast.error('Error al eliminar'); }
  };

  return (
    <main>
      <Apertura forma="baja" foto={portada} respaldo={RESPALDO} titulo="Mi Perfil" />
      <div className="s-ancho s-malla s-junto">
        <Brote className="s-junto__form">
          <div className="s-perfil__quien">
            <h2 className="s-h2">{user?.name || 'Sin nombre'}</h2>
            <p className="s-nota">{user?.email}</p>
            <p className="s-nota capitalize">{user?.role || 'usuario'} · cuenta activa</p>
          </div>

          <section aria-label="Mis metas" className="s-perfil__metas">
            <h2 className="s-h3">Mis metas</h2>
            <form onSubmit={addGoal} className="s-perfil__nueva">
              <Campo aria-label="Nueva meta" value={newTitle} onChange={e => setNewTitle(e.target.value)} placeholder="Nueva meta…" />
              <button type="submit" disabled={adding || !newTitle.trim()} aria-label="Agregar meta" className="s-cap s-cap--grande focus-ring">Agregar</button>
            </form>

            {loading ? (
              <div role="status" aria-label="Cargando metas" className="s-cargando mt-5"><i /><i /><i /></div>
            ) : goals.length === 0 ? (
              <p className="s-estado mt-3">Aún no tienes metas. ¡Agrega una!</p>
            ) : (
              <BroteLista className="s-filas s-perfil__lista">
                {goals.map(g => (
                  <BroteItem key={g.ID} data-hecha={Boolean(g.completed)}>
                    <div>
                      <p className="s-filas__nombre">{g.title}</p>
                      {g.target_date && <p className="s-filas__dato">Para: {g.target_date}</p>}
                    </div>
                    <div className="s-perfil__acciones">
                      <button type="button" onClick={() => toggleGoal(g)} aria-label={g.completed ? 'Marcar como pendiente' : 'Marcar como completada'} className="s-texto-boton focus-ring">{g.completed ? 'Reabrir' : 'Hecha'}</button>
                      <button type="button" onClick={() => deleteGoal(g.ID)} aria-label="Eliminar meta" className="s-texto-boton s-texto-boton--tinta focus-ring">Eliminar</button>
                    </div>
                  </BroteItem>
                ))}
              </BroteLista>
            )}
          </section>
        </Brote>
        <div className="s-junto__fotos">
          <Pieza fuerza={14} desde="abajo"><Foto src={vida(0)} sizes="(max-width: 720px) 70vw, 420px" /></Pieza>
          <Pieza fuerza={34} delay={0.25} desde="izquierda" className="s-montada s-junto__chica"><Foto src={vida(1)} sizes="(max-width: 720px) 40vw, 220px" /></Pieza>
        </div>
      </div>
    </main>
  );
}
