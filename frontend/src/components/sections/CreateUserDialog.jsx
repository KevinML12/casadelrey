import { useState } from "react";
import { useAuth } from "../../context/useAuth";
import apiClient from "../../lib/apiClient";
import ModalWrapper from "../ui/ModalWrapper";
import Input, { Select } from "../ui/Input";
import Button from "../ui/Button";

const ROLE_LABEL = {
  member: "Miembro",
  leader: "Líder",
  volunteer: "Voluntario",
  admin: "Administrador",
};

export default function CreateUserDialog({ onClose, onCreated }) {
  const { isAdmin } = useAuth();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "member",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // Cuentas dadas de alta sin cerrar el diálogo (altas en serie).
  const [created, setCreated] = useState([]);
  // Remonta el formulario tras cada alta para devolver el foco a "Nombre".
  const [formKey, setFormKey] = useState(0);

  const change = (key) => (event) =>
    setForm((values) => ({ ...values, [key]: event.target.value }));
  const close = () => {
    if (!busy) onClose();
  };

  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    if (new TextEncoder().encode(form.password).length > 72) {
      setError("La contraseña admite hasta 72 bytes. Reduce su longitud.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const role = isAdmin ? form.role : "member";
      const { data } = await apiClient.post("/admin/users", {
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        role,
      });
      setCreated((list) => [{ ...data.user, role }, ...list]);
      // Conserva el rol elegido para seguir dando de alta; limpia el resto.
      setForm((values) => ({ ...values, name: "", email: "", password: "" }));
      setFormKey((key) => key + 1);
      onCreated?.(data.user);
    } catch (failure) {
      setError(
        failure.response?.data?.error ||
          "No se pudo crear la cuenta. Tus datos siguen aquí para reintentar.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModalWrapper ariaLabel="Crear cuentas de usuario" busy={busy} onClose={close}>
      <h2 className="text-24 font-bold">Crear cuentas</h2>
      <p className="mt-2 text-14 text-bg/65">
        Usa el correo de la persona y define una contraseña individual;
        compártela por el canal acordado. Puedes crear varias seguidas sin
        cerrar.
      </p>

      {created.length > 0 && (
        <div
          className="mt-4 rounded-[12px] border border-bg/10 bg-bg/5 p-3"
          role="status"
          aria-live="polite"
        >
          <p className="text-13 font-bold text-bg/60">
            {created.length === 1
              ? "1 cuenta creada"
              : `${created.length} cuentas creadas`}{" "}
            en esta sesión
          </p>
          <ul className="mt-2 space-y-1">
            {created.map((person) => (
              <li
                key={person.id || person.email}
                className="flex items-baseline justify-between gap-3 text-13"
              >
                <span className="min-w-0 truncate">
                  <span className="font-semibold">{person.name}</span>{" "}
                  <span className="text-bg/55">{person.email}</span>
                </span>
                <span className="shrink-0 text-bg/55">
                  {ROLE_LABEL[person.role] || person.role}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-12 text-bg/55">
            Cada una recibe un correo de verificación; deberán verificarlo antes
            de ingresar.
          </p>
        </div>
      )}

      <form key={formKey} className="mt-4 space-y-4" onSubmit={submit}>
        {error && (
          <p
            role="alert"
            className="rounded-[12px] border border-rose/30 p-3 text-14"
          >
            {error}
          </p>
        )}
        <fieldset disabled={busy} className="space-y-4">
          <Input
            label="Nombre completo"
            value={form.name}
            onChange={change("name")}
            maxLength={100}
            required
            autoComplete="off"
            autoFocus
          />
          <Input
            label="Correo de la persona"
            type="email"
            value={form.email}
            onChange={change("email")}
            maxLength={254}
            required
            autoComplete="off"
          />
          <Input
            label="Contraseña inicial"
            type="password"
            value={form.password}
            onChange={change("password")}
            minLength={10}
            maxLength={72}
            required
            autoComplete="new-password"
            helperText="Mínimo 10 caracteres. La persona podrá cambiarla desde Recuperar contraseña."
          />
          {isAdmin ? (
            <Select
              label="Rol de la cuenta"
              value={form.role}
              onChange={change("role")}
              options={[
                { value: "member", label: "Miembro" },
                { value: "leader", label: "Líder" },
                { value: "volunteer", label: "Voluntario" },
                { value: "admin", label: "Administrador" },
              ]}
              required
            />
          ) : (
            <p className="text-13 text-bg/65">
              Se creará una cuenta de miembro. Los otros roles los asigna un
              administrador.
            </p>
          )}
          <div className="flex flex-wrap gap-3 pt-1">
            <Button type="submit" disabled={busy}>
              {busy
                ? "Creando…"
                : created.length > 0
                  ? "Crear otra"
                  : "Crear cuenta"}
            </Button>
            <Button
              type="button"
              variant="text"
              onClick={close}
              disabled={busy}
            >
              {created.length > 0 ? "Terminar" : "Cancelar"}
            </Button>
          </div>
        </fieldset>
      </form>
    </ModalWrapper>
  );
}
