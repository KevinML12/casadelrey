import { useEffect, useMemo, useState } from 'react';
import apiClient from '../../lib/apiClient';
import { useSearchParams } from 'react-router-dom';
import { groupAlbums, useSitePhoto } from '../../lib/feed';
import { titular } from '../../lib/identidad';
import Apertura from '../../components/ui/Apertura';
import Foto from '../../components/ui/Foto';
import Mosaico from '../../components/ui/Mosaico';
import Brote, { Palabras, Tocable } from '../../components/ui/Brote';
import WindowStack from '../../components/ui/WindowStack';
import CollectionStatus from '../../components/ui/CollectionStatus';
import PhotoTabs from '../../components/ui/PhotoTabs';

const RESPALDO = '/images/backgrounds/comunidad-templo.webp';

// Galería: los álbumes como mosaico, cada uno con su primera foto y su
// nombre sobre el humo. Tocar un álbum abre sus fotografías en la ventana.
export default function GalleryPage() {
  const [params] = useSearchParams();
  const requestedAlbum = params.get('album');
  const portada = useSitePhoto('hero_galeria', RESPALDO);
  const [gallery, setGallery] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedError, setFeedError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [openKey, setOpenKey] = useState(null);
  const [tab, setTab] = useState('gallery');
  const albums = useMemo(() => Object.entries(groupAlbums(gallery)).map(([title, photos]) => ({
    key: title, title, image: photos[0]?.url, photos,
    images: photos.map(photo => photo.url),
    meta: `${photos.length} ${photos.length === 1 ? 'fotografía' : 'fotografías'}`,
  })), [gallery]);

  useEffect(() => {
    const album = albums.find(item => item.title === requestedAlbum);
    if (album) { setTab('gallery'); setOpenKey(album.key); }
  }, [albums, requestedAlbum]);

  useEffect(() => {
    let active = true;
    setLoading(true); setFeedError(false);
    (async () => {
      try {
        let next = 1;
        const photos = [];
        do {
          const { data } = await apiClient.get(`/gallery/?limit=200&page=${next}`);
          photos.push(...(Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : []));
          next = data?.meta?.pages > next ? next + 1 : 0;
        } while (active && next);
        if (active) setGallery(photos);
      } catch { if (active) setFeedError(true); }
      finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, [attempt]);

  const total = gallery.length;
  const titulo = <>
    <Palabras as="h2" className="s-h2" texto="Álbumes" />
    {total > 0 && <p className="s-nota mt-2.5">{albums.length} {albums.length === 1 ? 'álbum' : 'álbumes'} · {total} {total === 1 ? 'fotografía' : 'fotografías'}</p>}
  </>;

  return <main>
    <Apertura forma="baja" foto={portada} respaldo={RESPALDO} titulo="Galería" bajada="Abre un álbum y recorre sus fotografías, una a la vez." />
    <section aria-label="Álbumes" className="s-sec s-sec--fin">
      <div className="s-ancho">
        {loading || feedError
          ? <><Brote>{titulo}</Brote><CollectionStatus loading={loading} label="los álbumes" onRetry={() => setAttempt(value => value + 1)} /></>
          : albums.length === 0
            ? <><Brote>{titulo}</Brote><p className="s-estado">Sin fotos publicadas aún.</p></>
            : <Mosaico titulo={titulo} piezas={albums}>
              {(album, forma) => <Tocable>
                <button type="button" aria-haspopup="dialog" onClick={() => { setTab('gallery'); setOpenKey(album.key); }} className="s-tarjeta s-tarjeta--boton focus-ring">
                  <Foto src={album.image} style={{ aspectRatio: forma }} sizes="(max-width: 720px) 50vw, 360px" rotulo={<><h3>{titular(album.title)}</h3><span>{album.meta}</span></>} />
                </button>
              </Tocable>}
            </Mosaico>}
      </div>
    </section>
    <WindowStack items={albums} openKey={openKey} onChange={setOpenKey} height="min(76svh, 580px)" photoBackdrop animated neighborTitles renderContent={(album, { photoIndex, photoCount }) => <>
      <PhotoTabs value={tab} onChange={setTab} id="gallery" />
      <div key={tab} role="tabpanel" id="gallery-panel" aria-labelledby={`gallery-tab-${tab}`} tabIndex={0} className="focus-ring rounded-[8px]">
        {tab === 'gallery' && <button type="button" className="s-ventana__entrada focus-ring" onClick={() => { setTab('photos'); document.getElementById('gallery-tab-photos')?.focus(); }}><span className="s-h3 block">{album.title}</span><span className="s-nota block mt-2">{album.meta} · Ver fotos</span></button>}
        {tab === 'photos' && <div className="py-2 space-y-3" aria-live="polite">
          <p className="s-filas__nombre">{album.photos[photoIndex]?.title}</p>
          {album.photos[photoIndex]?.description && <p className="s-texto">{album.photos[photoIndex].description}</p>}
          {photoCount > 1 && <p className="s-nota">Recorre las fotografías con «Foto anterior» y «Foto siguiente».</p>}
        </div>}
        {tab === 'info' && <div className="space-y-4 py-2">{album.photos.some(photo => photo.description) ? album.photos.filter(photo => photo.description).map(photo => <p key={photo.ID || photo.url} className="s-texto">{photo.description}</p>) : <p className="s-estado">Sin descripción publicada.</p>}</div>}
      </div>
    </>} />
  </main>;
}
