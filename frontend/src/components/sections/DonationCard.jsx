// ============================================================
//  DonationCard — ACORDEÓN en cascada (Monto → Destino → Pago →
//  Confirmar). Cada paso es su PROPIA card de cristal apilada:
//  el activo se despliega hacia abajo, los completados quedan
//  colapsados mostrando lo elegido (tocar = editar), los futuros
//  esperan atenuados. Submódulos que emulan los pasos de una
//  operación — la card refracta directamente la foto de la sección
//  (nada de cristal anidado: la guía lo prohíbe).
//  Intención y comprobante se registran juntos; la verificación confirma el importe.
// ============================================================
import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import apiClient from '../../lib/apiClient';
import toast from 'react-hot-toast';
import { FieldLight } from '../ui/Glass';
import BankDetails from './BankDetails';
import { useBankInfo } from '../../lib/useBankInfo';
import { useDonationPurposeResource } from '../../lib/donationPurposes';
import { PRESS_PRIMARY, PRESS_SECONDARY } from '../../lib/motion';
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

  if (purposeResource.loading || purposeResource.error || !purposes.length) return <div className="glass-light rounded-[16px] p-6 text-bg"><h2 className="text-24 font-bold">Donar</h2><p role={purposeResource.loading?'status':'alert'} className="mt-3 text-15">{purposeResource.loading?'Cargando los destinos…':purposeResource.error?'No se pudieron cargar los destinos de donación.':'El equipo todavía no ha publicado destinos de donación.'}</p>{purposeResource.error&&<button type="button" onClick={purposeResource.retry} className="mt-4 min-h-11 px-5 rounded-[12px] bg-bg text-white font-semibold focus-ring">Reintentar</button>}</div>;

  // ── Success state ──────────────────────────────────────────────
  if (sent) {
    return (
      <div className="glass-light liquid-shine rounded-[16px] p-8 text-center">
        <h3 className="text-d3 text-bg">
          ¡Gracias por sembrar!
        </h3>
        {isTransfer ? (
          <>
            <p className="mt-3 text-15 text-bg/70 leading-relaxed">
              Registramos tu solicitud de <strong className="text-bg">Q{finalAmount}</strong> para <strong className="text-bg">{purposeLabel}</strong>.
            </p>
            <p className="mt-1 text-14 text-bg/50">
              El pago sigue pendiente. Te avisaremos por correo cuando el equipo revise el comprobante.
            </p>
          </>
        ) : (
          <>
            <p className="mt-3 text-15 text-bg/70 leading-relaxed">
              Anotamos tu intención de <strong className="text-bg">Q{finalAmount}</strong> para <strong className="text-bg">{purposeLabel}</strong>.
            </p>
            <p className="mt-1 text-14 text-bg/50">
              El importe permanece pendiente hasta que el equipo registre su recepción.
            </p>
          </>
        )}
        <motion.button {...PRESS_SECONDARY} onClick={resetForm} className="mt-7 px-6 py-3.5 rounded-pill glass-light-nested text-bg font-bold text-14">
          Hacer otra donación
        </motion.button>
      </div>
    );
  }

  // Resumen colapsado de cada paso completado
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
    <motion.button
      {...PRESS_PRIMARY}
      type="button"
      onClick={next}
      disabled={!canContinue}
      className="w-full mt-5 inline-flex items-center justify-center gap-2.5 py-3.5 rounded-pill bg-bg text-white font-bold text-15 disabled:opacity-40 focus-ring"
    >
      {children}
    </motion.button>
  );

  // ── Acordeón en cascada ────────────────────────────────────────
  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {stepDefs.map((def, i) => {
        const done    = i < step;
        const current = i === step;
        return (
          <div
            key={def.label}
            className={`glass-light liquid-shine rounded-[16px] overflow-hidden transition-all duration-200 ${
              current ? 'border-bg/25' : ''
            } ${i > step ? 'opacity-40' : ''}`}
          >
            {/* Encabezado del paso — colapsado muestra lo elegido */}
            <button
              type="button"
              disabled={!done}
              onClick={() => done && setStep(i)}
              className={`w-full flex items-center gap-3.5 px-5 py-4 text-left focus-ring ${done ? 'cursor-pointer hover:bg-bg/5' : 'cursor-default'} transition-colors`}
            >
              <span className={`grid place-items-center w-8 h-8 rounded-full text-13 font-bold shrink-0 transition-colors ${
                current ? 'bg-bg text-white' : done ? 'bg-bg/70 text-white' : 'bg-bg/6 text-bg/40'
              }`}>
                {i + 1}
              </span>
              <span className={`text-15 font-bold ${current || done ? 'text-bg' : 'text-bg/40'}`}>
                {def.label}
              </span>
              {done && (
                <>
                  <span className="ml-auto text-14 font-semibold text-bg/60 truncate">{summaries[i]}</span>
                  <span className="text-12 font-bold text-bg/40 shrink-0">Editar</span>
                </>
              )}
            </button>

            {/* Cuerpo — se despliega hacia abajo */}
            <AnimatePresence initial={false}>
              {current && (
                <motion.div
                  key="body"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.18 }}
                  className="overflow-hidden"
                >
                  <div className="px-5 pb-5">
                    <p className="text-14 text-bg/60 mb-4">{def.question}</p>

                    {/* ── Paso 1 · Monto ── */}
                    {i === 0 && (
                      <div>
                        <div className="grid grid-cols-2 gap-2.5 mb-3">
                          {AMOUNTS.map(a => {
                            const active = amount === a && !custom;
                            return (
                              <motion.button
                                key={a}
                                type="button"
                                whileHover={{ scale: 1.04 }}
                                whileTap={{ scale: 0.95 }}
                                transition={{ duration: 0.14 }}
                                onClick={() => { setAmount(a); setCustom(''); }}
                                className={`py-4 rounded-pill text-17 font-bold transition-colors focus-ring ${
                                  active ? 'bg-bg text-white shadow-card' : 'bg-bg/6 text-bg/70 border border-bg/10 hover:bg-bg/10'
                                }`}
                              >
                                Q{a}
                              </motion.button>
                            );
                          })}
                        </div>
                        <input
                          type="number"
                          min="10"
                          placeholder="Otro monto (mínimo Q10)"
                          value={custom}
                          onChange={e => { setCustom(e.target.value); setAmount(null); }}
                          className="input-light"
                        />
                        <ContinueBtn />
                      </div>
                    )}

                    {/* ── Paso 2 · Destino ── */}
                    {i === 1 && (
                      <div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {purposes.map(p => {
                            const active = purpose === p.value;
                            return (
                              <motion.button
                                key={p.value}
                                type="button"
                                whileHover={{ opacity: 0.9 }}
                                whileTap={{ opacity: 0.8 }}
                                transition={{ duration: 0.14 }}
                                onClick={() => setPurpose(p.value)}
                                className={`rounded-pill px-5 py-3.5 text-14 font-bold transition-colors focus-ring ${
                                  active ? 'bg-bg text-white shadow-card' : 'bg-bg/6 text-bg/70 border border-bg/10 hover:bg-bg/10'
                                }`}
                              >
                                {p.title}
                              </motion.button>
                            );
                          })}
                        </div>
                        <ContinueBtn />
                      </div>
                    )}

                    {/* ── Paso 3 · Pago ── */}
                    {i === 2 && (
                      <div className="space-y-4">
                        <div className="space-y-2.5">
                          {PAYMENT_METHODS.map(m => {
                            const active = method === m.value;
                            return (
                              <motion.button
                                key={m.value}
                                type="button"
                                whileHover={{ opacity: 0.9 }}
                                whileTap={{ opacity: 0.8 }}
                                transition={{ duration: 0.14 }}
                                onClick={() => setMethod(m.value)}
                                className={`w-full flex items-center rounded-[16px] px-4 py-3.5 text-left transition-all border focus-ring ${
                                  active ? 'bg-bg/8 border-bg/25' : 'bg-bg/4 border-bg/10 hover:border-bg/20'
                                }`}
                              >
                                <div className="min-w-0 flex-1">
                                  <div className="text-15 font-bold text-bg">{m.label}</div>
                                  <div className="text-13 text-bg/60 mt-0.5">{m.sub}</div>
                                </div>
                              </motion.button>
                            );
                          })}
                        </div>

                        {isTransfer && (
                          <>
                            <BankDetails on="light" />

                            {receiptUrl ? (
                              <div className="flex items-center gap-4 rounded-[14px] bg-bg/4 border border-bg/12 p-4">
                                {preview?.type.startsWith('image/') ? <img src={preview.url} alt="comprobante" className="h-16 w-16 object-cover rounded-[10px] border border-bg/10" /> : <span className="text-13 text-bg">PDF cargado</span>}
                                <div className="flex-1 min-w-0">
                                  <p className="text-14 font-bold text-bg">
                                    Comprobante cargado
                                  </p>
                                  <button
                                    type="button"
                                    onClick={() => setReceiptUrl('')}
                                    className="block mt-1 text-13 font-semibold text-bg/50 hover:text-bg transition-colors"
                                  >
                                    Cambiar foto
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <label className={`flex items-center rounded-[16px] border-2 border-dashed border-bg/15 bg-bg/4 p-4 cursor-pointer transition-all ${uploading ? 'opacity-60' : 'hover:border-bg/30 hover:bg-bg/8'}`}>
                                <div className="min-w-0">
                                  <p className="text-14 font-bold text-bg">
                                    {uploading ? 'Subiendo…' : 'Sube la foto de tu boleta *'}
                                  </p>
                                  <p className="mt-0.5 text-12 text-bg/50">JPG, PNG o PDF · máx. 10 MB</p>
                                </div>
                                <input type="file" accept="image/*,.pdf" className="hidden" onChange={handlePhoto} disabled={uploading} />
                              </label>
                            )}
                          </>
                        )}
                        <ContinueBtn />
                      </div>
                    )}

                    {/* ── Paso 4 · Confirmar ── */}
                    {i === 3 && (
                      <div className="space-y-4">
                        <div className="rounded-[16px] bg-bg/6 p-5 flex justify-between items-center">
                          <div>
                            <div className="text-12 font-semibold text-bg/60">{purposeLabel} · {methodLabel}</div>
                            <div className="text-13 text-bg/70 mt-0.5">
                              {isTransfer ? 'Con comprobante adjunto' : 'Entrega en persona'}
                            </div>
                          </div>
                          {/* Cifra dentro de una fila de resumen, no un
                              titular de display: va en la escala numérica
                              (text-34), no en d1/d2/d3. */}
                          <span className="text-34 font-bold tracking-tighter leading-none text-bg">
                            Q{finalAmount}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <FieldLight label="Nombre *" type="text" value={name} onChange={e => setName(e.target.value)} required placeholder="Tu nombre" />
                          <FieldLight label={isTransfer ? "Correo *" : "Correo"} required={isTransfer} type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Para confirmación" />
                        </div>

                        {isTransfer && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <FieldLight label="Teléfono" type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="+502 …" />
                            <FieldLight label="No. de boleta" type="text" value={referenceNumber} onChange={e => setReferenceNumber(e.target.value)} placeholder="Opcional" />
                          </div>
                        )}

                        <motion.button
                          {...PRESS_PRIMARY}
                          type="submit"
                          disabled={loading || uploading || !name.trim()}
                          className="w-full inline-flex items-center justify-center gap-2.5 py-3.5 rounded-pill bg-bg text-white font-bold text-15 disabled:opacity-40 focus-ring"
                        >
                          {loading ? 'Procesando…' : isTransfer ? 'Enviar donación y comprobante' : 'Registrar donación'}
                        </motion.button>

                        <p className="text-13 text-bg/50">
                          {isTransfer
                            ? 'El pago sigue pendiente. Te avisaremos por correo cuando el equipo revise el comprobante.'
                            : 'El importe permanece pendiente hasta que el equipo lo reciba.'}
                        </p>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </form>
  );
}
