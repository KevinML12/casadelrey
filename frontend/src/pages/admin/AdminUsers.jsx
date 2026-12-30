import { useEffect, useState } from "react";
import apiClient from "../../lib/apiClient";
import toast from "react-hot-toast";
import Button, { IconButton } from "../../components/ui/Button";
import { Select } from "../../components/ui/Input";
import Paginator from "../../components/ui/Paginator";
import AdminResourceState from "../../components/ui/AdminResourceState";
import CellCodePicker from "../../components/ui/CellCodePicker";
import CreateUserDialog from "../../components/sections/CreateUserDialog";

const ROLES = ["member", "leader", "volunteer", "admin"];

const ROLE_CONFIG = {
  admin: { label: "Admin", color: "error" },
  leader: { label: "Líder", color: "primary" },
  volunteer: { label: "Voluntario", color: "secondary" },
  member: { label: "Miembro", color: "default" },
};

// Modal para editar el código de célula de un líder
function CellModal({ user, onClose, onSaved }) {
  const [cellCode, setCellCode] = useState(user.cell_code || "");
  const [cellType, setCellType] = useState(user.cell_type || "");
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await apiClient.put(`/admin/users/${user.ID}/cell`, {
        cell_code: cellCode,
        cell_type: cellType,
      });
      toast.success("Código de célula actualizado");
      onSaved(user.ID, cellCode, cellType);
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.error || "Error al actualizar");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-bg/40" onClick={onClose} />
      <div className="relative glass-light rounded-2xl w-full max-w-md p-6 animate-fade-in">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="text-title-l text-bg font-bold">Código de célula</h3>
            <p className="text-body-s text-bg/50 mt-0.5">{user.name}</p>
          </div>
          <IconButton
            onClick={onClose}
            className="text-20 leading-none"
            aria-label="Cerrar"
          >
            ×
          </IconButton>
        </div>

        <CellCodePicker
          cellCode={cellCode}
          cellType={cellType}
          onChange={({ cell_code, cell_type }) => {
            setCellCode(cell_code);
            setCellType(cell_type);
          }}
        />

        <div className="flex gap-3 mt-6 pt-4 border-t border-bg/10">
          <Button
            variant="filled"
            onClick={handleSave}
            disabled={saving}
            className="flex-1 justify-center"
          >
            {saving ? "Guardando…" : "Guardar"}
          </Button>
          <Button variant="text" onClick={onClose}>
            Cancelar
          </Button>
        </div>
      </div>
    </div>
  );
}

function RoleSelect({ userId, name, currentRole, onUpdated }) {
  const [saving, setSaving] = useState(false);

  const change = async (e) => {
    const role = e.target.value;
    setSaving(true);
    try {
      await apiClient.put(`/admin/users/${userId}/role`, { role });
      toast.success("Rol actualizado");
      onUpdated(userId, role);
    } catch (err) {
      toast.error(err.response?.data?.error || "Error al actualizar");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Select
      aria-label={`Rol de ${name}`}
      value={currentRole}
      onChange={change}
      disabled={saving}
      options={ROLES.map((r) => ({
        value: r,
        label: ROLE_CONFIG[r]?.label || r,
      }))}
      className="text-label-m"
    />
  );
}

function UserAvatar({ name }) {
  const initials = (name || "?")
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || "")
    .join("");
  return (
    <div className="w-10 h-10 rounded-xl bg-bg/6 border border-bg/10 flex items-center justify-center shrink-0">
      <span className="text-label-l text-bg/70 font-bold">
        {initials || "?"}
      </span>
    </div>
  );
}

const Spinner = () => (
  <div className="flex items-center justify-center py-16">
    <div className="w-6 h-6 rounded-full border-2 border-bg/10 border-t-acento animate-spin" />
  </div>
);

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");
  const [cellModal, setCellModal] = useState(null); // user object o null
  const [creating, setCreating] = useState(false);
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState(null);
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setLoading(true);
    setError("");
    const timer = setTimeout(
      () => {
        const params = new URLSearchParams({ page, q: search, role: filter });
        apiClient
          .get(`/admin/users?${params}`, { signal: controller.signal })
          .then(({ data }) => {
            if (active) {
              setUsers(data.data || data || []);
              setMeta(data.meta || null);
              if (data.meta?.pages && page > data.meta.pages)
                setPage(data.meta.pages);
            }
          })
          .catch((failure) => {
            if (active && failure.code !== "ERR_CANCELED")
              setError("No se pudieron cargar los usuarios.");
          })
          .finally(() => {
            if (active) setLoading(false);
          });
      },
      search ? 250 : 0,
    );
    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [page, search, filter, revision]);

  const updateRole = (id, role) =>
    setUsers((prev) => prev.map((u) => (u.ID === id ? { ...u, role } : u)));

  const updateCell = (id, cell_code, cell_type) =>
    setUsers((prev) =>
      prev.map((u) => (u.ID === id ? { ...u, cell_code, cell_type } : u)),
    );

  const filtered = users;

  return (
    <div className="mx-auto max-w-4xl">
      {creating && (
        <CreateUserDialog
          onClose={() => setCreating(false)}
          onCreated={() => {
            setPage(1);
            setRevision((value) => value + 1);
          }}
        />
      )}
      {cellModal && (
        <CellModal
          user={cellModal}
          onClose={() => setCellModal(null)}
          onSaved={updateCell}
        />
      )}

      {/* Encabezado editorial */}
      <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-d3 text-bg">Usuarios</h1>
          <p className="mt-1 text-14 text-bg/45">
            {meta?.total ?? users.length} personas
          </p>
        </div>
        <Button onClick={() => setCreating(true)}>Crear cuenta</Button>
      </header>

      {/* Buscar — campo con hairline, sin caja */}
      <div className="mb-6 border-b border-bg/15 transition-colors focus-within:border-bg/45">
        <input
          type="search"
          value={search}
          onChange={(e) => {
            setPage(1);
            setSearch(e.target.value);
          }}
          aria-label="Buscar usuarios"
          placeholder="Buscar por nombre o correo"
          className="w-full bg-transparent py-3 text-16 text-bg placeholder:text-bg/35 focus:outline-none"
        />
      </div>

      {/* Filtros — pestañas con subrayado activo */}
      <div className="mb-3 flex flex-wrap gap-x-6 border-b border-bg/10">
        {[
          { value: "", label: "Todos" },
          ...ROLES.map((r) => ({ value: r, label: ROLE_CONFIG[r].label })),
        ].map(({ value, label }) => (
          <button
            key={value || "all"}
            type="button"
            onClick={() => {
              setPage(1);
              setFilter(value);
            }}
            className={`-mb-px border-b-2 pb-2.5 pt-1 text-14 transition-colors ${filter === value ? "border-bg font-semibold text-bg" : "border-transparent text-bg/40 hover:text-bg/70"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Lista abierta sobre el canvas, sin card */}
      {error ? (
        <AdminResourceState
          error={error}
          onRetry={() => setRevision((value) => value + 1)}
        />
      ) : loading ? (
        <Spinner />
      ) : filtered.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-16 text-bg">Sin resultados</p>
          <p className="mt-1 text-14 text-bg/45">
            {search
              ? `No hay usuarios que coincidan con “${search}”.`
              : "No hay usuarios con ese rol."}
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-bg/8">
          {filtered.map((u) => (
            <li
              key={u.ID}
              className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:gap-4"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <UserAvatar name={u.name} />
                <div className="min-w-0">
                  <span className="block truncate text-16 text-bg">
                    {u.name || "(sin nombre)"}
                  </span>
                  <p className="truncate text-13 text-bg/45">{u.email}</p>
                  {u.cell_type && (
                    <p className="mt-0.5 text-12 capitalize text-bg/40">
                      {u.cell_type}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3 pl-[52px] sm:shrink-0 sm:pl-0">
                {u.role === "leader" && (
                  <button
                    onClick={() => setCellModal(u)}
                    className="h-10 shrink-0 rounded-lg px-2.5 font-mono text-13 text-bg/45 transition-colors hover:text-bg"
                    title="Editar código de célula"
                  >
                    {u.cell_code || "Sin código"}
                  </button>
                )}
                <div className="w-40 shrink-0">
                  <RoleSelect
                    userId={u.ID}
                    name={u.name}
                    currentRole={u.role}
                    onUpdated={updateRole}
                  />
                </div>
                <p className="hidden shrink-0 text-12 text-bg/40 lg:block">
                  {u.CreatedAt
                    ? new Date(u.CreatedAt).toLocaleDateString("es-ES", {
                        day: "2-digit",
                        month: "short",
                        year: "2-digit",
                      })
                    : "—"}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
      {!loading && !error && <Paginator meta={meta} onPage={setPage} />}
    </div>
  );
}
