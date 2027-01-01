// ============================================================
//  DonationCard — la donación en cuatro pasos (Monto → Destino → Pago →
//  Confirmar), como renglones de una lista y no como tarjetas apiladas: el
//  paso en curso se despliega, los hechos quedan en un renglón mostrando
//  lo elegido (tocar = editar) y los que faltan esperan apagados.
//  Intención y comprobante se registran juntos; la verificación confirma
//  el importe.
// ============================================================
import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import apiClient from '../../lib/apiClient';
import toast from 'react-hot-toast';
import { Campo } from '../ui/Campo';
import BankDetails from './BankDetails';
import { useBankInfo } from '../../lib/useBankInfo';
import { useDonationPurposeResource } from '../../lib/donationPurposes';
import { RESORTE, RESORTE_VIVO } from '../../lib/motion';
import { submissionKey, clearSubmissionKey } from '../../lib/submissionKey';
import useFilePreview from '../../hooks/useFilePreview';

const AMOUNTS  = [50, 100, 250, 500];

const PAYMENT_METHODS = [
  { label: 'Transferencia bancaria', sub: 'Sube tu boleta y la verificamos', value: 'transferencia' },
  { label: 'En persona',             sub: 'Coordina la entrega con el equipo',        value: 'presencial' },
];


export default function DonationCard() {
  const [step,    setStep]    = useState(0);
  const [amount,  setAmount]  = useState(100);
  const [custom,  setCustom]  = useState('');
  const purposeResource = useDonationPurposeResource();
  const purposes = purposeResource.purposes;
  const { bankName } = useBankInfo();
  const [chosenPurpose, setPurpose] = useState('');
  const purpose = purposes.some(item => item.value === chosenPurpose) ? chosenPurpose : purposes[0]?.value || '';
  const [method,  setMethod]  = useState('transferencia');
  const [name,    setName]    = useState('');
  const [email,   setEmail]   = useState('');
  const [phone,   setPhone]   = useState('');

  const [receiptUrl, setReceiptUrl] = useState('');
  const { preview, showFile } = useFilePreview();
  const [referenceNumber, setReferenceNumber] = useState('');
  const [uploading, setUploading] = useState(false);

  const [sent,    setSent]    = useState(false);
  const [loading, setLoading] = useState(false);
  const submitting = useRef(false);
  const upload = useRef(null);
  useEffect(() => () => upload.current?.abort(), []);

  const finalAmount = custom ? parseFloat(custom) : amount;
  const purposeLabel = purposes.find(p => p.value === purpose)?.title || '';
  const methodLabel  = PAYMENT_METHODS.find(m => m.value === method)?.label || '';
  const isTransfer = method === 'transferencia';

  const handlePhoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    upload.current?.abort();
    const controller = new AbortController();
    upload.current = controller;
    setReceiptUrl('');
    showFile(null);
    setUploading(true);
    try {
      if(file.size>10*1024*1024)throw new Error('El archivo supera 10 MB');
      const fd = new FormData();
      fd.append('file', file);
      const res = await apiClient.post('/receipts/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      setReceiptUrl(res.data.url);
      showFile(file);
      toast.success('Comprobante cargado');
    } catch (err) {
      if (!controller.signal.aborted) toast.error(err.response?.data?.error || err.message || 'Error al subir el archivo');
    } finally {
      if (!controller.signal.aborted) setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting.current) return;
    if (!finalAmount || finalAmount < 10) { toast.error('El monto mínimo es Q10'); return; }
    if (!purpose) { toast.error('Selecciona un destino disponible'); return; }
    if (!name.trim())                      { toast.error('Por favor ingresa tu nombre'); return; }
    if (isTransfer && !email.trim()) { toast.error('Ingresa tu correo para recibir el resultado de revisión'); return; }
    if (isTransfer && !receiptUrl)         { toast.error('Sube tu comprobante de transferencia'); return; }

    submitting.current = true;
    setLoading(true);
    try {
      const payload = {
        name, email,
        amount: finalAmount,
        currency: 'GTQ',
        donation_purpose: purpose,
        payment_method: method,
        receipt: isTransfer ? {
          payer_phone: phone, bank_name: bankName, reference_number: referenceNumber,
          receipt_image_url: receiptUrl,
        } : null,
      };
      // Keep the same credential after an ambiguous network failure or reload.
      // Store only a digest and random key, never donor details.
      const key=await submissionKey('donation',payload);
      await apiClient.post('/donations/register',payload,{headers:{'Idempotency-Key':key}});
      clearSubmissionKey('donation');

      setSent(true);
      toast.success('¡Donación registrada! Gracias.');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error al registrar la donación.');
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  };

  const resetForm = () => {
    clearSubmissionKey('donation');
    setSent(false);
    setStep(0);
    setCustom('');
    setName('');
    setEmail('');
    setPhone('');
    setReceiptUrl('');
    showFile(null);
    setReferenceNumber('');
    setAmount(100);
    setPurpose('');
    setMethod('transferencia');
  };

  const next = () => {
    if (step === 0 && (!finalAmount || finalAmount < 10)) { toast.error('El monto mínimo es Q10'); return; }
    if (step === 2 && isTransfer && !receiptUrl) { toast.error('Sube tu comprobante para continuar'); return; }
    // Ignore a second activation from a step that is already animating out.
    setStep(current => current === step ? Math.min(current + 1, 3) : current);
  };

  // Qué necesita cada paso para dejar avanzar
  const canContinue =
    step === 1 ? !!purpose :
    step === 0 ? finalAmount >= 10 :
    step === 2 ? (!isTransfer || (receiptUrl && !uploading)) :
    true;

  if (purposeResource.loading || purposeResource.error || !purposes.length) return (
    <div>
      <h2 className="s-h2">Donar</h2>
      <p role={purposeResource.loading ? 'status' : 'alert'} className="s-texto mt-3">{purposeResource.loading ? 'Cargando los destinos…' : purposeResource.error ? 'No se pudieron cargar los destinos de donación.' : 'El equipo todavía no ha publicado destinos de donación.'}</p>
      {purposeResource.error && <button type="button" onClick={purposeResource.retry} className="s-texto-boton focus-ring mt-2">Reintentar</button>}
    </div>
  );

  // ── Hecho ──────────────────────────────────────────────────────
  if (sent) {
    return (
      <motion.div className="s-junto__hecho" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={RESORTE}>
        <h3 className="s-h2">¡Gracias por sembrar!</h3>
        {isTransfer ? (
          <>
            <p className="s-texto">Registramos tu solicitud de <strong>Q{finalAmount}</strong> para <strong>{purposeLabel}</strong>.</p>
            <p className="s-nota mt-2">El pago sigue pendiente. Te avisaremos por correo cuando el equipo revise el comprobante.</p>
          </>
        ) : (
          <>
            <p className="s-texto">Anotamos tu intención de <strong>Q{finalAmount}</strong> para <strong>{purposeLabel}</strong>.</p>
            <p className="s-nota mt-2">El importe permanece pendiente hasta que el equipo registre su recepción.</p>
          </>
        )}
        <div className="s-botones"><button type="button" onClick={resetForm} className="s-cap s-cap--linea focus-ring">Hacer otra donación</button></div>
      </motion.div>
    );
  }

  // Resumen de cada paso ya hecho
  const summaries = [
    `Q${finalAmount || '—'}`,
    purposeLabel,
    `${methodLabel}${isTransfer && receiptUrl ? ' · con boleta' : ''}`,
    '',
  ];

  const stepDefs = [
    { label: 'Monto',     question: '¿Cuánto quieres sembrar?' },
    { label: 'Destino',   question: '¿A dónde va tu siembra?' },
    { label: 'Pago',      question: '¿Cómo quieres darlo?' },
    { label: 'Confirmar', question: 'Últimos datos y listo.' },
  ];

  const ContinueBtn = ({ children = 'Continuar' }) => (
    <motion.button whileTap={{ scale: 0.975 }} transition={RESORTE_VIVO} type="button" onClick={next} disabled={!canContinue} className="s-cap s-cap--ancha s-cap--grande focus-ring">
      {children}
    </motion.button>
  );

  // ── Pasos ──────────────────────────────────────────────────────
  return (
    <form onSubmit={handleSubmit}>
      <ol className="s-pasos">
        {stepDefs.map((def, i) => {
          const done    = i < step;
          const current = i === step;
          return (
            <li key={def.label} className={current ? 's-paso--actual' : done ? 's-paso--hecho' : 's-paso--espera'}>
              {/* Encabezado del paso: plegado, muestra lo elegido */}
              <button type="button" disabled={!done} onClick={() => done && setStep(i)} className="s-paso__cab focus-ring">
                <span className="s-paso__n">{i + 1}</span>
                <span className="s-paso__nombre">{def.label}</span>
                {done && (
                  <span className="s-paso__resumen">
                    <span>{summaries[i]}</span>
                    <span className="s-paso__editar">Editar</span>
                  </span>
                )}
              </button>

              {/* Cuerpo: se despliega hacia abajo */}
              <AnimatePresence initial={false}>
                {current && (
                  <motion.div key="body" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ type: 'spring', stiffness: 210, damping: 28 }} className="overflow-hidden">
                    <div className="s-paso__cuerpo">
                      <p className="s-paso__pregunta">{def.question}</p>

                      {/* ── Paso 1 · Monto ── */}
                      {i === 0 && (
                        <>
                          <div className="grid grid-cols-2 gap-2.5">
                            {AMOUNTS.map(a => (
                              <motion.button key={a} type="button" whileTap={{ scale: 0.96 }} transition={RESORTE_VIVO} aria-pressed={amount === a && !custom} onClick={() => { setAmount(a); setCustom(''); }} className="s-elige s-elige--grande focus-ring">
                                Q{a}
                              </motion.button>
                            ))}
                          </div>
                          <Campo type="number" min="10" aria-label="Otro monto" placeholder="Otro monto (mínimo Q10)" value={custom} onChange={e => { setCustom(e.target.value); setAmount(null); }} />
                          <ContinueBtn />
                        </>
                      )}

                      {/* ── Paso 2 · Destino ── */}
                      {i === 1 && (
                        <>
                          <div className="s-opciones__lista">
                            {purposes.map(p => (
                              <motion.button key={p.value} type="button" whileTap={{ scale: 0.96 }} transition={RESORTE_VIVO} aria-pressed={purpose === p.value} onClick={() => setPurpose(p.value)} className="s-elige focus-ring">
                                {p.title}
                              </motion.button>
                            ))}
                          </div>
                          <ContinueBtn />
                        </>
                      )}

                      {/* ── Paso 3 · Pago ── */}
                      {i === 2 && (
                        <>
                          <div className="grid gap-2.5">
                            {PAYMENT_METHODS.map(m => (
                              <motion.button key={m.value} type="button" whileTap={{ scale: 0.985 }} transition={RESORTE_VIVO} aria-pressed={method === m.value} onClick={() => setMethod(m.value)} className="s-elige s-elige--renglon focus-ring">
                                <b>{m.label}</b>
                                <span>{m.sub}</span>
                              </motion.button>
                            ))}
                          </div>

                          {isTransfer && (
                            <>
                              <BankDetails />

                              {receiptUrl ? (
                                <div className="s-archivo s-archivo--lleno">
                                  {preview?.type.startsWith('image/') ? <img src={preview.url} alt="comprobante" /> : null}
                                  <div className="min-w-0">
                                    <b>{preview?.type.startsWith('image/') ? 'Comprobante cargado' : 'PDF cargado'}</b>
                                    <button type="button" onClick={() => setReceiptUrl('')} className="s-texto-boton focus-ring">Cambiar foto</button>
                                  </div>
                                </div>
                              ) : (
                                <label className="s-archivo" style={uploading ? { opacity: 0.6 } : undefined}>
                                  <div className="min-w-0">
                                    <b>{uploading ? 'Subiendo…' : 'Sube la foto de tu boleta *'}</b>
                                    <span>JPG, PNG o PDF · máx. 10 MB</span>
                                  </div>
                                  <input type="file" accept="image/*,.pdf" className="hidden" onChange={handlePhoto} disabled={uploading} />
                                </label>
                              )}
                            </>
                          )}
                          <ContinueBtn />
                        </>
                      )}

                      {/* ── Paso 4 · Confirmar ── */}
                      {i === 3 && (
                        <>
                          <div className="s-fila">
                            <div>
                              <p>{purposeLabel} · {methodLabel}</p>
                              <p className="s-nota">{isTransfer ? 'Con comprobante adjunto' : 'Entrega en persona'}</p>
                            </div>
                            <span className="s-cifra">Q{finalAmount}</span>
                          </div>

                          <div className="s-form__par">
                            <Campo label="Nombre *" type="text" autoComplete="name" value={name} onChange={e => setName(e.target.value)} required placeholder="Tu nombre" />
                            <Campo label={isTransfer ? 'Correo *' : 'Correo'} required={isTransfer} type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Para confirmación" />
                          </div>

                          {isTransfer && (
                            <div className="s-form__par">
                              <Campo label="Teléfono" type="tel" autoComplete="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="+502 …" />
                              <Campo label="No. de boleta" type="text" value={referenceNumber} onChange={e => setReferenceNumber(e.target.value)} placeholder="Opcional" />
                            </div>
                          )}

                          <motion.button whileTap={{ scale: 0.975 }} transition={RESORTE_VIVO} type="submit" disabled={loading || uploading || !name.trim()} className="s-cap s-cap--ancha s-cap--grande focus-ring">
                            {loading ? 'Procesando…' : isTransfer ? 'Enviar donación y comprobante' : 'Registrar donación'}
                          </motion.button>

                          <p className="s-form__pie">
                            {isTransfer
                              ? 'El pago sigue pendiente. Te avisaremos por correo cuando el equipo revise el comprobante.'
                              : 'El importe permanece pendiente hasta que el equipo lo reciba.'}
                          </p>
                        </>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </li>
          );
        })}
      </ol>
    </form>
  );
}
