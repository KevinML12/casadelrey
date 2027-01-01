import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import ReceiptUploadForm from "../../components/sections/ReceiptUploadForm";
import BankDetails from "../../components/sections/BankDetails";
import Apertura from "../../components/ui/Apertura";
import Foto from "../../components/ui/Foto";
import Brote, { Pieza } from "../../components/ui/Brote";
import { Plegable, Aviso } from "../../components/ui/Campo";
import { useVida } from "../../lib/vida";
import { useApiResource, useSitePhoto } from "../../lib/feed";
import apiClient from "../../lib/apiClient";

export default function ReceiptPage() {
  const [params] = useSearchParams();
  const eventID = Number(params.get("event_id")) || null;
  const receiptID = Number(params.get("receipt")) || null;
  const [token] = useState(
    () => new URLSearchParams(window.location.hash.slice(1)).get("token") || "",
  );
  const [replacement, setReplacement] = useState(null);
  const [loading, setLoading] = useState(!!receiptID);
  const [error, setError] = useState("");
  const events = useApiResource("/events");
  const event = events.data?.find?.(
    (item) => Number(item.ID ?? item.id) === eventID,
  );
  const background = useSitePhoto(
    "hero_comprobante",
    useSitePhoto("hero_donar", "/images/public_bg_donaciones.jpg"),
  );
  const vida = useVida(10, [background]);
  useEffect(() => {
    if (window.location.hash.includes("token="))
      window.history.replaceState(
        window.history.state,
        "",
        window.location.pathname + window.location.search,
      );
    if (!receiptID) return;
    const controller = new AbortController();
    if (!token) {
      setError(
        "Abre nuevamente el enlace de corrección que recibiste por correo.",
      );
      setLoading(false);
      return;
    }
    apiClient
      .post(
        `/receipts/${receiptID}/replacement`,
        { token },
        { signal: controller.signal },
      )
      .then(({ data }) => setReplacement(data))
      .catch((err) => {
        if (!controller.signal.aborted)
          setError(
            err.response?.data?.error ||
              "No se pudo validar el enlace. Vuelve a abrirlo desde tu correo.",
          );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [receiptID, token]);
  const requested = Number(params.get("amount"));
  const amount =
    replacement?.amount ??
    (Number.isFinite(requested) && requested > 0
      ? Math.max(requested, Number(event?.price_gtq) || 0)
      : event?.price_gtq || "");
  const unavailable =
    eventID &&
    !events.loading &&
    (!event || !event.requires_payment || event.is_full);
  return (
    <main>
      <Apertura
        forma="baja"
        foto={event?.cover_image || background}
        respaldo="/images/public_bg_donaciones.jpg"
        titulo={receiptID ? "Corrige tu comprobante." : "Tu depósito, con claridad."}
        bajada={event?.title || "Envía el comprobante de tu depósito para que el equipo pueda revisarlo."}
        nota="El archivo es privado. El pago permanece pendiente hasta que administración verifique el depósito."
      />
      <div className="s-ancho s-malla s-dar">
        <section aria-label={receiptID ? "Corrección de comprobante" : "Envío de comprobante"} className="s-dar__form">
          <Brote>
            <h2 className="s-h2 mb-7">{receiptID ? "Volver a revisión" : "Sube tu comprobante"}</h2>
            {loading || (!receiptID && eventID && events.loading) ? (
              <p role="status" className="s-estado">Cargando los datos del pago…</p>
            ) : error ? (
              <Aviso>{error}</Aviso>
            ) : eventID && events.error ? (
              <div role="alert" className="s-aviso">
                <p>No se pudieron cargar los datos del evento.</p>
                <button onClick={events.retry} className="s-texto-boton focus-ring">Reintentar</button>
              </div>
            ) : unavailable ? (
              <Aviso>Este evento no acepta comprobantes desde este enlace. Consulta el evento o contacta al equipo.</Aviso>
            ) : (
              <>
                {replacement?.rejection_reason && (
                  <p className="s-aviso s-aviso--nota mb-7">
                    <strong>Motivo de revisión:</strong> {replacement.rejection_reason}
                  </p>
                )}
                <ReceiptUploadForm
                  key={`${receiptID || eventID || "donation"}:${replacement ? "ready" : "new"}`}
                  eventId={eventID}
                  purpose={replacement?.purpose || (eventID ? "evento" : "donacion")}
                  defaultAmount={amount}
                  defaultName={replacement?.payer_name || ""}
                  defaultEmail={replacement?.payer_email || ""}
                  correction={replacement ? { id: receiptID, token } : null}
                />
                {eventID && (
                  <a href={`/events?id=${eventID}`} className="s-enlace focus-ring mt-4">
                    Volver al evento y completar la inscripción
                  </a>
                )}
              </>
            )}
          </Brote>
        </section>
        <aside className="s-dar__lado">
          <Pieza fuerza={16} desde="arriba" className="s-dar__foto"><Foto src={vida(0)} sizes="(max-width: 720px) 80vw, 360px" /></Pieza>
          {!receiptID && (
            <Brote>
              <Plegable titulo="Ver datos para depositar" className="s-plegable--fin">
                <BankDetails />
              </Plegable>
            </Brote>
          )}
        </aside>
      </div>
    </main>
  );
}
