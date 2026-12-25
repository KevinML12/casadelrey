import { useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import SectionBg from './SectionBg';
import CollectionNavigation from './CollectionNavigation';
import GlassCard from './GlassCard';
import { DUR, EASE_OUT } from '../../lib/motion';

const FALLBACK = '/images/backgrounds/congregacion.webp';

// One stationary glass surface over the current admin-owned photograph.
// Identity (rather than position) survives insertions, filtering and reordering.
//
// La ficha de vista previa es breve y va abajo a la izquierda, sobre el velo
// de la foto y en el mismo eje que el titular y la navegación. Antes era una
// losa de 576 x 264 px en medio de la escena: tapaba justo las caras del
// grupo y la mitad quedaba vacía. La escena tiene alto propio (72svh) para
// que la fotografía respire por encima de la ficha. La ficha y sus controles
// se apoyan en el borde inferior: al pasar de un registro a otro los botones
// no se mueven, y la ficha solo crece hacia arriba si el texto lo pide (con
// textos del mismo largo no cambia nada; lo vigila scene-modules.spec.js).
// Los controles del recorrido usan el mismo cristal ahumado que la ficha.
export default function SceneCarousel({ items, label, onOpen, renderContent, empty = 'Sin contenido publicado aún.', emptyContent, initialKey, className = '', photoPreview = Boolean(onOpen), panelClassName = 'h-[310px]', header, fallbackImage = FALLBACK, previewPanelClassName = 'min-h-[196px]' }) {
  const navigationRef = useRef(null);
  const [selected, setSelected] = useState(initialKey);
  const [shown, setShown] = useState(initialKey);
  const reducedMotion = useReducedMotion();
  const requestedIndex = Math.max(0, items.findIndex(item => item.key === selected));
  const currentIndex = Math.max(0, items.findIndex(item => item.key === shown));
  const requested = items[requestedIndex];
  const current = items[currentIndex];
  const go = direction => setSelected(items[(requestedIndex + direction + items.length) % items.length].key);

  return <section className={`relative isolate overflow-clip ${header ? 'min-h-[100svh] flex flex-col pt-32 pb-10 sm:pt-36 sm:pb-12' : photoPreview ? 'min-h-[72svh] flex flex-col justify-end pt-40 pb-10 md:pb-14' : 'py-16 md:py-20'} ${className}`} aria-label={label}>
    <SectionBg sceneKey={requested?.key} src={requested?.image || fallbackImage} fallbackSrc={fallbackImage} opacity={photoPreview ? "opacity-100" : "opacity-70"} scrimClassName={header ? "bg-gradient-to-b from-bg/70 via-bg/5 to-bg/90" : photoPreview ? "bg-gradient-to-t from-bg/90 via-bg/30 to-bg/5" : "bg-bg/60"} animate onReady={() => setShown(requested?.key)} />
    {header && <div className="relative z-10 w-full max-w-6xl mx-auto px-6 md:px-8">{header}</div>}
    <div className={`relative z-10 mx-auto w-full px-6 ${header ? 'max-w-6xl md:px-8 mt-auto pt-24 sm:pt-36' : photoPreview ? 'max-w-6xl md:px-8' : 'max-w-4xl'}`}>
      {!current ? (emptyContent || <p className="py-12 text-20 text-white/75">{empty}</p>) : <div role="region" aria-roledescription="carrusel" aria-label={label} className={photoPreview && !header ? 'max-w-lg' : 'max-w-xl'} onKeyDown={event => {
        if (event.target.closest('input, select, textarea, [role="tablist"], a[href], [contenteditable="true"]') || event.defaultPrevented) return;
        if (items.length > 1 && event.key === 'ArrowRight') { event.preventDefault(); navigationRef.current?.focus(); go(1); }
        if (items.length > 1 && event.key === 'ArrowLeft') { event.preventDefault(); navigationRef.current?.focus(); go(-1); }
      }}>
        <GlassCard as={onOpen ? 'button' : 'div'} {...(onOpen ? { type: 'button', onClick: () => onOpen(current.key), 'aria-haspopup': 'dialog' } : {})} glass data-lenis-prevent className={`liquid-glass block w-full ${photoPreview ? `liquid-glass--photo ${previewPanelClassName} p-5 sm:p-6` : `${panelClassName} p-7 sm:p-9`} overflow-y-auto [overflow-wrap:anywhere] rounded-[16px] text-left text-white focus-ring`}>
          <motion.div key={current.key} initial={{ opacity: reducedMotion ? 1 : 0 }} animate={{ opacity: 1 }} transition={{ duration: reducedMotion ? 0 : DUR.base, ease: EASE_OUT }}>
            {renderContent ? renderContent(current) : <>
              <h2 className={photoPreview ? "text-24 sm:text-28 font-bold tracking-tight line-clamp-2" : "text-28 sm:text-32 font-bold tracking-tight"}>{current.title}</h2>
              {current.description && <p className={`mt-3 text-16 text-white/85 leading-relaxed ${photoPreview ? "line-clamp-2" : ""}`}>{current.description}</p>}
              {current.meta && <p className="mt-3 text-13 text-white/80">{current.meta}</p>}
              {onOpen && <span className="block mt-5 text-13 font-semibold">Explorar</span>}
            </>}
          </motion.div>
        </GlassCard>
        {items.length > 1 && <CollectionNavigation aria-label={`Navegar ${label.toLowerCase()}`} className="mt-6 flex items-center gap-4 text-white">
          <button type="button" onClick={() => go(-1)} className="liquid-glass liquid-glass--button flex-1 min-w-0 min-h-11 px-3 text-left text-14 font-semibold focus-ring">Anterior<span className="block truncate text-13 font-normal text-white/85">{items[(currentIndex - 1 + items.length) % items.length].title}</span></button>
          <span role="status" className="shrink-0 text-14 font-semibold tabular-nums">{currentIndex + 1} de {items.length}</span>
          <button ref={navigationRef} type="button" onClick={() => go(1)} className="liquid-glass liquid-glass--button flex-1 min-w-0 min-h-11 px-3 text-right text-14 font-semibold focus-ring">Siguiente<span className="block truncate text-13 font-normal text-white/85">{items[(currentIndex + 1) % items.length].title}</span></button>
        </CollectionNavigation>}
      </div>}
    </div>
  </section>;
}
