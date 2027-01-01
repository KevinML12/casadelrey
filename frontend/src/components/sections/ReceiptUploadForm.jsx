import { useEffect, useRef, useState } from "react";
import apiClient from "../../lib/apiClient";
import { Campo, Opciones, Aviso } from "../ui/Campo";
import useFilePreview from "../../hooks/useFilePreview";
import { useDonationPurposeResource } from "../../lib/donationPurposes";
import { submissionKey, clearSubmissionKey } from "../../lib/submissionKey";

export default function ReceiptUploadForm({
  eventId = null,
  purpose = "donacion",
  defaultAmount = "",
  defaultName = "",
  defaultEmail = "",
  defaultPhone = "",
  onSuccess,
  onSubmitReceipt,
  correction = null,
  lockIdentity = false,
}) {
  const purposeResource = useDonationPurposeResource();
  const purposes = purposeResource.purposes;
  const uploadController = useRef(null);
  useEffect(
    () => () => {
      uploadSequence.current++;
      uploadController.current?.abort();
    },
    [],
  );
  const [form, setForm] = useState({
    payer_name: defaultName,
    payer_email: defaultEmail,
    payer_phone: defaultPhone,
    amount: defaultAmount,
    bank_name: "",
    reference_number: "",
    receipt_image_url: "",
    donation_purpose: "",
  });
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [receiptID, setReceiptID] = useState(null);
  const [resultMessage, setResultMessage] = useState("");
  const busy = useRef(false);
  const uploadSequence = useRef(0);
  const { preview, showFile } = useFilePreview();
  const set = (key) => (event) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));
  const upload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const sequence = ++uploadSequence.current;
    setError("");
    if (
      file.size > 10 * 1024 * 1024 ||
      ![
        "image/jpeg",
        "image/png",
        "image/webp",
        "image/gif",
        "application/pdf",
      ].includes(file.type)
    ) {
      setError("Selecciona una imagen o PDF de hasta 10 MB.");
      return;
    }
    setUploading(true);
    uploadController.current?.abort();
    const controller = new AbortController();
    uploadController.current = controller;
    try {
      const data = new FormData();
      data.append("file", file);
      const result = await apiClient.post("/receipts/upload", data, {
        signal: controller.signal,
      });
      if (sequence !== uploadSequence.current) return;
      setForm((current) => ({
        ...current,
        receipt_image_url: result.data.url,
      }));
      showFile(file);
    } catch (err) {
      if (sequence === uploadSequence.current)
        setError(
          err.response?.data?.error ||
            "No se pudo subir el archivo. Tus datos siguen aquí.",
        );
    } finally {
      if (sequence === uploadSequence.current) setUploading(false);
    }
  };
  const submit = async (event) => {
    event.preventDefault();
    if (busy.current || uploading) return;
    setError("");
    if (!correction && purpose === "donacion" && !purposes.length) {
      setError("Espera a que el equipo publique un destino disponible.");
      return;
    }
    if (!form.receipt_image_url) {
      setError("Sube el comprobante antes de continuar.");
      return;
    }
    const data = {
      ...form,
      event_id: eventId,
      purpose,
      amount: Number(form.amount),
      donation_purpose: form.donation_purpose || purposes[0]?.value || "",
    };
    if (
      !correction &&
      (!Number.isFinite(data.amount) ||
        data.amount <= 0 ||
        !form.payer_email.trim())
    ) {
      setError("Revisa el monto y tu correo electrónico.");
      return;
    }
    busy.current = true;
    setSubmitting(true);
    try {
      let result;
      if (correction)
        result = await apiClient.put(`/receipts/${correction.id}/resubmit`, {
          token: correction.token,
          receipt_image_url: form.receipt_image_url,
          bank_name: form.bank_name,
          reference_number: form.reference_number,
        });
      else if (onSubmitReceipt) result = await onSubmitReceipt(data);
      else {
        const key = await submissionKey("receipt", data);
        result = await apiClient.post("/receipts", data, {
          headers: { "Idempotency-Key": key },
        });
        clearSubmissionKey("receipt");
      }
      setReceiptID(result?.data?.id);
      setResultMessage(
        result?.data?.message ||
          "El equipo revisará el comprobante y te notificará por correo.",
      );
      setSent(true);
      onSuccess?.(result?.data);
    } catch (err) {
      setError(
        err.response?.data?.error ||
          err.message ||
          "No se pudo enviar. Conservamos tus datos para reintentar.",
      );
    } finally {
      busy.current = false;
      setSubmitting(false);
    }
  };
  if (sent)
    return (
      <div className="s-junto__hecho" role="status">
        <h3 className="s-h2">Comprobante recibido</h3>
        <p className="s-texto">{resultMessage}</p>
        {receiptID && <p className="s-nota mt-2">Referencia de seguimiento: {receiptID}</p>}
      </div>
    );
  const sinDestinos = !correction && purpose === "donacion" && (purposeResource.loading || purposeResource.error || !purposes.length);
  return (
    <form onSubmit={submit} className="s-form">
      {error && <Aviso>{error}</Aviso>}
      {!correction && (
        <>
          <p className="s-form__grupo">Tus datos</p>
          <div className="s-form__par">
            <Campo label="Nombre completo *" value={form.payer_name} onChange={set("payer_name")} autoComplete="name" maxLength={100} readOnly={lockIdentity} required />
            <Campo label="Teléfono" value={form.payer_phone} onChange={set("payer_phone")} autoComplete="tel" type="tel" maxLength={30} />
          </div>
          <Campo label="Correo electrónico *" type="email" value={form.payer_email} onChange={set("payer_email")} autoComplete="email" readOnly={lockIdentity} required />
        </>
      )}
      {/* Los destinos publicados van a la vista y en texto: Safari pinta un
          <select> con su propio control del sistema. El primero viene elegido,
          como antes. Sin destinos publicados, el aviso de abajo lo explica. */}
      {!correction && purpose === "donacion" && purposes.length > 0 && (
        <Opciones
          name="donation_purpose"
          label="Destino de la donación *"
          value={form.donation_purpose || purposes[0]?.value || ""}
          onChange={set("donation_purpose")}
          options={purposes.map((item) => ({ value: item.value, label: item.title }))}
          required
        />
      )}
      {sinDestinos && (
        <div role={purposeResource.loading ? "status" : "alert"} className="s-aviso s-aviso--nota">
          <p>
            {purposeResource.loading
              ? "Cargando destinos…"
              : purposeResource.error
                ? "No se pudieron cargar los destinos."
                : "Todavía no hay destinos publicados para recibir este aporte."}
          </p>
          {purposeResource.error && (
            <button type="button" onClick={purposeResource.retry} className="s-texto-boton focus-ring">Reintentar destinos</button>
          )}
        </div>
      )}
      <p className="s-form__grupo">Datos del depósito</p>
      <div className="s-form__par">
        <Campo
          label="Monto depositado (Q) *"
          type="number"
          min={purpose === "donacion" ? 10 : defaultAmount || 0.01}
          max={10000000}
          step="0.01"
          value={form.amount}
          onChange={set("amount")}
          readOnly={!!correction}
          required
        />
        <Campo label="Banco" value={form.bank_name} onChange={set("bank_name")} maxLength={100} placeholder="Banco del depósito" />
      </div>
      <Campo label="Número de referencia / No. de boleta" value={form.reference_number} onChange={set("reference_number")} maxLength={100} />
      <p className="s-form__grupo">Comprobante privado</p>
      {form.receipt_image_url && (
        <div>
          {preview?.type.startsWith("image/") ? (
            <img src={preview.url} alt="Vista previa del comprobante" className="s-vista-previa" />
          ) : (
            <p className="s-texto">PDF cargado. Se abrirá completo para revisión.</p>
          )}
          <p className="s-nota mt-2.5">El archivo se comparte únicamente con el equipo autorizado de revisión.</p>
        </div>
      )}
      <label className="s-archivo s-archivo--nativo">
        <b>{uploading ? "Subiendo…" : form.receipt_image_url ? "Cambiar archivo" : "Seleccionar foto o PDF"}</b>
        <input
          aria-label="Archivo del comprobante"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif,application/pdf"
          onChange={upload}
          disabled={uploading || submitting}
        />
        <span>JPG, PNG, WebP, GIF o PDF · Hasta 10 MB · Conservamos la calidad del archivo.</span>
      </label>
      <button
        type="submit"
        disabled={submitting || uploading || !form.receipt_image_url || (!correction && purpose === "donacion" && !purposes.length)}
        className="s-cap s-cap--ancha s-cap--grande focus-ring"
      >
        {submitting ? "Enviando…" : correction ? "Enviar corrección" : onSubmitReceipt ? "Enviar comprobante y registrar" : "Enviar comprobante"}
      </button>
      <p className="s-form__pie">Subir un archivo no confirma el pago. El equipo verifica el depósito antes de aprobarlo.</p>
    </form>
  );
}
