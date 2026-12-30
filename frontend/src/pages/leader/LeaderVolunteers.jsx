import Paginator from "../../components/ui/Paginator";
import AdminPageHeader from '../../components/ui/AdminPageHeader';
import { useCallback, useEffect, useState } from "react";
import apiClient from "../../lib/apiClient";
import toast from "react-hot-toast";
import Chip from "../../components/ui/Chip";
import Input from "../../components/ui/Input";
import Button from "../../components/ui/Button";
import { useVolunteerAreas } from "../../lib/volunteerAreas";
import ModalWrapper from "../../components/ui/ModalWrapper";

const STATUS = { pendiente: "Pendiente", asignado: "Asignado", activo: "Activo", usuario_creado: "Usuario creado" };

const Spinner = () => (
  <div className="flex justify-center py-16">
    <div className="w-6 h-6 rounded-full border-2 border-bg/10 border-t-pri animate-spin" />
  </div>
);

export default function LeaderVolunteers() {
  const areas = useVolunteerAreas();
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState(null);
  const [volunteers, setVolunteers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [createModal, setCreateModal] = useState(null);
  const [password, setPassword] = useState("");
  const [creating, setCreating] = useState(false);

  const load = useCallback(
    () =>
      apiClient
        .get(`/admin/volunteers?page=${page}`)
        .then((r) => {
          setVolunteers(r.data?.data || r.data || []);
          setMeta(r.data?.meta || null);
          if (r.data?.meta?.pages && page > r.data.meta.pages)
            setPage(r.data.meta.pages);
        })
        .catch(() => toast.error("Error al cargar voluntarios"))
        .finally(() => setLoading(false)),
    [page],
  );

  useEffect(() => {
    load();
  }, [load]);

  const handleCreateUser = async () => {
    if (!createModal || password.length < 10) {
      toast.error("Contraseña mínimo 10 caracteres");
      return;
    }
    setCreating(true);
    try {
      await apiClient.post(`/admin/volunteers/${createModal}/create-user`, {
        password,
      });
      toast.success("Usuario creado. El aviso de verificación quedó en cola.");
      setCreateModal(null);
      setPassword("");
      load();
    } catch (e) {
      toast.error(e.response?.data?.error || "Error al crear usuario");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div>
      <AdminPageHeader title="Voluntarios" meta="Los que te asignaron" />

      {loading ? (
        <Spinner />
      ) : volunteers.length === 0 ? (
        <div className="panel-empty text-center">
          <p className="text-14 text-bg/65">
            No tienes voluntarios asignados.
          </p>
        </div>
      ) : (
        <div className="panel-list">
          {volunteers.map((v) => {
            const deptLabel =
              areas.find((a) => a.value === v.department)?.title ||
              (v.department || v.area || "").replaceAll("_", " ");
            return (
              <div
                key={v.ID}
                className="py-5"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="mb-1 flex flex-wrap items-center gap-x-4 gap-y-1">
                      <span className="font-medium text-16 text-bg">
                        {v.name}
                      </span>
                      <Chip>{STATUS[v.status] || STATUS.pendiente}</Chip>
                    </div>
                    <p className="text-14 text-bg/65">{v.email}</p>
                    {v.phone && (
                      <p className="text-14 text-bg/65">{v.phone}</p>
                    )}
                    {deptLabel && (
                      <p className="text-14 text-bg/65">{deptLabel}</p>
                    )}
                    {v.message && (
                      <p className="text-14 text-bg/65 mt-1 line-clamp-2">
                        {v.message}
                      </p>
                    )}
                  </div>
                  {v.status !== "usuario_creado" && (
                    <Button variant="tonal" size="sm" className="self-start" onClick={() => setCreateModal(v.ID)}>Crear usuario</Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {!loading && <Paginator meta={meta} onPage={setPage} />}
      {/* Modal */}
      {createModal && (
        <ModalWrapper
          ariaLabel="Crear usuario voluntario"
          busy={creating}
          onClose={() => {
            if (!creating) {
              setCreateModal(null);
              setPassword("");
            }
          }}
        >
          <h3 className="font-medium text-18 text-bg mb-2">Crear usuario</h3>
          <p className="text-14 text-bg/65 mb-4 leading-relaxed">
            Define una contraseña temporal. El voluntario recibirá un correo
            para verificar su cuenta.
          </p>
          <Input
            label="Contraseña temporal"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            helperText="Mínimo 10 caracteres"
            autoFocus
          />
          <div className="flex gap-2 mt-6">
            <Button
              variant="outlined"
              className="flex-1"
              disabled={creating}
              onClick={() => {
                setCreateModal(null);
                setPassword("");
              }}
            >
              Cancelar
            </Button>
            <Button
              variant="filled"
              className="flex-1"
              onClick={handleCreateUser}
              disabled={creating || password.length < 10}
            >
              {creating ? "Creando…" : "Crear usuario"}
            </Button>
          </div>
        </ModalWrapper>
      )}
    </div>
  );
}
