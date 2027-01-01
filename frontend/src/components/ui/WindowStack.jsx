import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import PhotoImage from './PhotoImage';
import CrossfadePhoto from './CrossfadePhoto';
import { DUR, EASE_OUT, RESORTE } from '../../lib/motion';
import { lockDialogBackground, restoreParentDialogFocus } from '../../lib/dialogBackground';

const RESPALDO = '/images/backgrounds/congregacion.webp';
const FOCUSABLE = 'button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

// La ventana compartida del sitio público. Anterior/siguiente cambian el
// contenido en el mismo plano. El nombre viejo se queda para no tocar cada
// página que la usa; `light` ya no decide nada: la hoja sigue a la página.
export default function WindowStack({ items, openKey, onChange, renderContent, height = 'min(80svh, 640px)', photoBackdrop = false, animated = false, neighborTitles = false, contentKey, sobrepuesto = null, onCerrarSobrepuesto }) {
  const dialogRef = useRef(null);
  const reducedMotion = useReducedMotion();
  const [photoSelection, setPhotoSelection] = useState({});
  const nextRef = useRef(null);
  const active = items.find(it => it.key === openKey);
  const isOpen = Boolean(active);
  const index = items.findIndex(it => it.key === openKey);
  const photos = active?.images?.length ? active.images : active?.image ? [active.image] : [];
  const photoOwner = `${openKey}:${active?.image || ''}`;
  if (photoSelection.owner !== photoOwner) setPhotoSelection({ owner: photoOwner, index: 0 });
  const photoIdx = photoSelection.owner === photoOwner ? (photoSelection.index || 0) % Math.max(photos.length, 1) : 0;
  const setPhotoIdx = value => setPhotoSelection({ owner: photoOwner, index: typeof value === 'function' ? value(photoIdx) : value });
  const mediaLayout = photoBackdrop && photos.length > 0 && !sobrepuesto;
  const close = () => sobrepuesto ? onCerrarSobrepuesto?.() : onChange(null);
  const go = direction => onChange(items[(index + direction + items.length) % items.length].key);

  const actions = useRef({ close, go });
  useEffect(() => { actions.current = { close, go }; });

  useEffect(() => {
    if (!isOpen) return;
    const previousFocus = document.activeElement;
    const releaseBackground = lockDialogBackground();
    const focusable = () => [...(dialogRef.current?.querySelectorAll(FOCUSABLE) || [])]
      .filter(el => !el.disabled && el.tabIndex >= 0 && el.getClientRects().length > 0);
    (focusable()[0] || dialogRef.current)?.focus();
    const onKey = event => {
      const dialogs = [...document.querySelectorAll('[role="dialog"]')];
      if (dialogs.at(-1) !== dialogRef.current) return;
      if (event.key === 'Escape') { event.preventDefault(); actions.current.close(); }
      if (event.key === 'Tab') {
        const nodes = focusable();
        const first = nodes[0], last = nodes.at(-1);
        if (!first) { event.preventDefault(); dialogRef.current?.focus(); }
        else if (event.shiftKey && (document.activeElement === first || !dialogRef.current?.contains(document.activeElement) || document.activeElement === dialogRef.current)) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && (document.activeElement === last || !dialogRef.current?.contains(document.activeElement) || document.activeElement === dialogRef.current)) { event.preventDefault(); first.focus(); }
      }
      const editing = event.target.closest('input, textarea, select, a[href], [contenteditable="true"], [role="tablist"]');
      if (!event.defaultPrevented && !sobrepuesto && !editing && items.length > 1) {
        if (event.key === 'ArrowRight') { event.preventDefault(); nextRef.current?.focus(); actions.current.go(1); }
        if (event.key === 'ArrowLeft') { event.preventDefault(); nextRef.current?.focus(); actions.current.go(-1); }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      releaseBackground();
      restoreParentDialogFocus(previousFocus);
    };
  }, [isOpen, sobrepuesto, items.length]);

  // Una hoja del color de la página sobre un velo oscuro quieto (o sobre la
  // foto oscurecida, si la ventana es de fotos). Sin cristal: aquí se lee.
  return createPortal(
    <AnimatePresence>
      {active && (
        <motion.div
          ref={dialogRef} role="dialog" aria-modal="true" aria-label={active.title} tabIndex={-1}
          className="s-ventana"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reducedMotion ? 0 : DUR.base }}
        >
          <div className={`s-ventana__fondo ${photoBackdrop ? 's-ventana__fondo--foto' : ''}`} onClick={close}>
            {photoBackdrop && photos.length > 0 && (animated
              ? <CrossfadePhoto src={photos[photoIdx % photos.length]} fallbackSrc={active.fallbackImage || RESPALDO} />
              : <PhotoImage src={photos[photoIdx % photos.length]} alt="" loading="eager" sizes="100vw" className="absolute inset-0 w-full h-full object-cover" />)}
          </div>
          <motion.div
            className={`s-ventana__hoja ${mediaLayout ? 's-ventana__hoja--ancha' : ''}`} data-photo-window={mediaLayout || undefined}
            style={{ height: mediaLayout ? 'min(88svh, 800px)' : height }}
            initial={reducedMotion ? false : { y: 26, scale: 0.985 }} animate={{ y: 0, scale: 1 }} exit={reducedMotion ? undefined : { y: 14 }} transition={RESORTE}
          >
            <div className="s-ventana__cab">
              {sobrepuesto ? (
                <button type="button" onClick={onCerrarSobrepuesto} className="s-ventana__volver focus-ring">Volver a {active.title}</button>
              ) : photoBackdrop ? <h2 className="s-ventana__titulo s-ventana__titulo--grande">{active.title}</h2> : <p className="s-ventana__titulo">{active.title}</p>}
              <button type="button" onClick={close} className="s-ventana__cerrar focus-ring">Cerrar</button>
            </div>
            {sobrepuesto ? (
              <div className="s-ventana__cuerpo s-ventana__contenido" data-lenis-prevent>{sobrepuesto}</div>
            ) : (
              <>
                {!photoBackdrop && <div className="s-ventana__foto">
                  {photos.length > 0 && <PhotoImage key={photos[photoIdx % photos.length]} src={photos[photoIdx % photos.length]} alt="" loading="eager" sizes="(max-width: 640px) 100vw, 780px" className="absolute inset-0 w-full h-full object-cover" />}
                  <div className="s-humo">
                    {active.badge && <p>{active.badge}</p>}
                    <h2>{active.title}</h2>
                  </div>
                  {photos.length > 1 && <div className="s-ventana__fotos">
                    {photos.map((_, i) => <button key={i} type="button" onClick={() => setPhotoIdx(i)} aria-current={i === photoIdx} className="s-cap s-cap--vidrio s-cap--chica focus-ring">Foto {i + 1}</button>)}
                  </div>}
                </div>}
                <div className={`s-ventana__cuerpo ${mediaLayout ? 's-ventana__cuerpo--dos' : ''}`} data-lenis-prevent>
                  {mediaLayout && <figure className="s-ventana__figura" aria-label="Fotografía ampliada">
                    <div className="s-ventana__figura-marco photo-window-frame">
                      <CrossfadePhoto src={photos[photoIdx]} fallbackSrc={active.fallbackImage || RESPALDO} fit="contain" alt={active.photoAlt || active.title} sizes="(max-width: 767px) 100vw, 760px" />
                    </div>
                    <figcaption>
                      <span className="min-w-0 truncate">{active.title}</span>
                      {photos.length > 1 && <div className="flex items-center gap-2" aria-label="Fotografías" onKeyDown={event => {
                        if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') { event.preventDefault(); setPhotoIdx(value => (value + (event.key === 'ArrowRight' ? 1 : -1) + photos.length) % photos.length); }
                      }}>
                        <button type="button" onClick={() => setPhotoIdx(value => (value - 1 + photos.length) % photos.length)} className="s-texto-boton focus-ring">Foto anterior</button>
                        <span className="shrink-0" role="status">{photoIdx + 1} de {photos.length}</span>
                        <button type="button" onClick={() => setPhotoIdx(value => (value + 1) % photos.length)} className="s-texto-boton focus-ring">Foto siguiente</button>
                      </div>}
                    </figcaption>
                  </figure>}
                  <div className="s-ventana__contenido" data-lenis-prevent>
                    {animated ? <motion.div key={contentKey || active.key} className="w-full" initial={{ opacity: reducedMotion ? 1 : 0, y: reducedMotion ? 0 : 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reducedMotion ? 0 : DUR.base, ease: EASE_OUT }}>{renderContent(active, { photoIndex: photoIdx, photoCount: photos.length })}</motion.div> : <div className="w-full">{renderContent(active, { photoIndex: photoIdx, photoCount: photos.length })}</div>}
                  </div>
                </div>
                {items.length > 1 && <div className="s-ventana__pie collection-controls">
                  <button type="button" onClick={() => go(-1)} className="focus-ring">Anterior{neighborTitles && <span>{items[(index - 1 + items.length) % items.length].title}</span>}</button>
                  <span role="status">{index + 1} / {items.length}</span>
                  <button ref={nextRef} type="button" onClick={() => go(1)} className="focus-ring">Siguiente{neighborTitles && <span>{items[(index + 1) % items.length].title}</span>}</button>
                </div>}
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>, document.body
  );
}
