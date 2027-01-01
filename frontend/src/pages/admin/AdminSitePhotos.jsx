// ============================================================
//  AdminSitePhotos — reemplaza las fotos ambiente de secciones
//  fijas del sitio público (página Nosotros) y las fotos de cada
//  categoría de célula, sin tocar código ni pedir un deploy.
//  Sube a R2 vía /upload y guarda la URL en el slot correspondiente.
// ============================================================
import { useEffect, useState } from 'react';
import AdminPageHeader from '../../components/ui/AdminPageHeader';
import apiClient from '../../lib/apiClient';
import toast from 'react-hot-toast';
import { compressImageIfNeeded } from '../../lib/compressImage';

// La etiqueta viene como "Página — dónde sale la foto": se usa para
// agrupar por página. Los nombres los pone el backend (knownSlots); este
// mapa y el reemplazo de abajo solo traducen los de una API anterior.
const PAGE_NAMES = { Home: 'Inicio', 'Login/Recuperación': 'Ingreso', 'Crear cuenta': 'Ingreso', 'Mi Perfil': 'Ingreso', Correos: 'Correos que se envían' };
const byPage = (photos) => {
  const pages = new Map();
  for (const photo of photos) {
    const [page, ...rest] = (photo.label || photo.key).split(' — ');
    const name = PAGE_NAMES[page] || page;
    if (!pages.has(name)) pages.set(name, []);
    pages.get(name).push({ ...photo, name: (rest.join(' — ') || page).replace(/ \(foto extra[^)]*\)/, ', segunda foto (opcional)') });
  }
  return [...pages];
};

function PhotoRow({ label, sublabel, imageUrl, uploading, onPick }) {
  return (
    <div className="flex items-center gap-4 py-3">
      <div className="h-14 w-20 shrink-0 overflow-hidden rounded-sm bg-bg/[0.06]">
        {imageUrl && <img src={imageUrl} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-16 text-bg">{label}</p>
        <p className="text-14 text-bg/65">{sublabel || (imageUrl ? 'Foto propia' : 'Foto de respaldo')}</p>
      </div>
      <label className="inline-flex min-h-11 shrink-0 cursor-pointer items-center rounded-xl border border-bg/15 px-4 text-14 text-bg transition-colors focus-within:outline focus-within:outline-2 hover:bg-bg/5">
        {uploading ? 'Subiendo…' : 'Cambiar foto'}
        <input type="file" accept="image/*" className="sr-only" disabled={uploading} onChange={onPick} />
      </label>
    </div>
  );
}

function PhotoGroup({ title, photos, children }) {
  const own = photos.filter((photo) => photo.image_url).length;
  return (
    <details>
      <summary className="focus-ring flex min-h-14 cursor-pointer items-center justify-between gap-4 text-16">
        <h2>{title}</h2>
        <span className="text-14 text-bg/65">{own} de {photos.length} con foto propia</span>
      </summary>
      <div className="pb-4">{children}</div>
    </details>
  );
}

export default function AdminSitePhotos() {
  const [sitePhotos, setSitePhotos] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploadingKey, setUploadingKey] = useState(null);

  const load = () => {
    Promise.all([
      apiClient.get('/admin/site-photos'),
      apiClient.get('/admin/cell-categories'),
    ]).then(([sp, cats]) => {
      setSitePhotos(sp.data || []);
      setCategories(cats.data || []);
    }).catch(() => toast.error('Error al cargar fotos'))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const uploadTo = async (file, folder) => {
    const compressed = await compressImageIfNeeded(file);
    const fd = new FormData();
    fd.append('file', compressed);
    const res = await apiClient.post(`/upload?folder=${folder}`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
    return res.data.url;
  };

  const handleSitePhoto = async (key, file) => {
    if (!file) return;
    setUploadingKey(key);
    try {
      const url = await uploadTo(file, 'site-photos');
      await apiClient.put(`/admin/site-photos/${key}`, { image_url: url });
      setSitePhotos(prev => prev.map(p => p.key === key ? { ...p, image_url: url } : p));
      toast.success('Foto actualizada');
    } catch { toast.error('Error al subir la foto'); }
    finally { setUploadingKey(null); }
  };

  const handleCategoryPhoto = async (cat, file) => {
    if (!file) return;
    setUploadingKey(`cat-${cat.ID}`);
    try {
      const url = await uploadTo(file, 'celulas');
      await apiClient.put(`/admin/cell-categories/${cat.ID}`, { image_url: url });
      setCategories(prev => prev.map(c => c.ID === cat.ID ? { ...c, image_url: url } : c));
      toast.success('Foto actualizada');
    } catch { toast.error('Error al subir la foto'); }
    finally { setUploadingKey(null); }
  };

  if (loading) {
    return <div className="p-8 text-bg/65">Cargando…</div>;
  }

  return (
    <div className="space-y-10">
      <AdminPageHeader title="Fotos del sitio" meta="Cada nombre dice dónde sale la foto. Mejor horizontales o de grupo que retratos" />

      <div className="panel-list">
        {byPage(sitePhotos).map(([page, photos]) => (
          <PhotoGroup key={page} title={page} photos={photos}>
            {photos.map(p => (
              <PhotoRow key={p.key} label={p.name} imageUrl={p.image_url} uploading={uploadingKey === p.key} onPick={e => handleSitePhoto(p.key, e.target.files[0])} />
            ))}
          </PhotoGroup>
        ))}
        {categories.length > 0 && (
          <PhotoGroup title="Categorías de células" photos={categories}>
            {categories.map(cat => (
              <PhotoRow key={cat.ID} label={cat.name} sublabel={cat.age_group} imageUrl={cat.image_url} uploading={uploadingKey === `cat-${cat.ID}`} onPick={e => handleCategoryPhoto(cat, e.target.files[0])} />
            ))}
          </PhotoGroup>
        )}
      </div>
    </div>
  );
}
