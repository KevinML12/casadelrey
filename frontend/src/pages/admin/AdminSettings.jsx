import { useState } from 'react';
import { FilterChip } from '../../components/ui/Chip';
import AdminPageHeader from '../../components/ui/AdminPageHeader';
import apiClient from '../../lib/apiClient';
import Input, { Textarea } from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import AdminResourceState from '../../components/ui/AdminResourceState';
import useSettingsEditor from '../../hooks/useSettingsEditor';
import { bankInfo } from '../../lib/bankInfo';

const HINTS = {
  bank_name: 'Nombre oficial del banco. No se completa automáticamente.',
  bank_account: 'El destino se muestra al público cuando banco, cuenta, tipo y titular están guardados.',
  bank_account_type: 'Tipo indicado por el banco para esta cuenta.',
  bank_holder: 'Titular exacto de la cuenta, confirmado por la iglesia.',
  contact_whatsapp: 'Número de WhatsApp con código de país, por ejemplo 502 seguido de 8 dígitos.',
  about_podcast_url: 'Enlace público para escuchar. Déjalo vacío si todavía no tienen uno.',
};
// Los «fondos» por página (public_bg_*) ya no se ofrecen: el sitio es de
// página clara y no pinta una foto detrás de todo. La foto de cada página se
// cambia en «Fotos del sitio».
const GROUPS = [
  { key: 'about', label: 'Información de la iglesia', includes: key => key.startsWith('about_') },
  { key: 'contact', label: 'Depósitos y contacto', includes: key => key.startsWith('bank_') || key === 'contact_whatsapp' },
  { key: 'support', label: 'Soporte', includes: key => key.startsWith('support_') },
];

export default function AdminSettings() {
  const { settings, draft, setDraft, loading, error, saving, load, dirty, save } = useSettingsEditor();
  const [group, setGroup] = useState('about');
  const [uploading, setUploading] = useState('');
  const [uploadError, setUploadError] = useState('');
  const groups = GROUPS.filter(group => settings.some(item => group.includes(item.key)));
  const selected = groups.find(item => item.key === group) || groups[0];
  const savedBank = bankInfo(Object.fromEntries(settings.map(item => [item.key, item.value])));
  const photo = async (key, file) => {
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > 10 * 1024 * 1024) { setUploadError('Elige una imagen de hasta 10 MB.'); return; }
    setUploading(key); setUploadError('');
    try {
      const data = new FormData(); data.append('file', file);
      const response = await apiClient.post('/upload', data, { headers: { 'Content-Type': 'multipart/form-data' } });
      if (!response.data.url) throw new Error();
      setDraft(values => ({ ...values, [key]: response.data.url }));
    } catch { setUploadError('No pudimos subir la imagen. Inténtalo de nuevo.'); }
    finally { setUploading(''); }
  };
  return <div className="space-y-6">
    <AdminPageHeader title="Configuración" meta="Cada campo se guarda por separado" />
    {loading ? <AdminResourceState loading /> : !settings.length ? <AdminResourceState error={error || 'No pudimos cargar la configuración.'} onRetry={load} /> : <>
      {(error || uploadError) && <AdminResourceState error={error || uploadError} />}
      <div role="group" aria-label="Tipo de configuración" className="flex flex-wrap gap-2">{groups.map(item => <FilterChip key={item.key} selected={selected?.key === item.key} onClick={() => setGroup(item.key)}>{item.label}</FilterChip>)}</div>
      {selected?.key === 'contact' && <aside aria-label="Estado de los datos bancarios" className="rounded-xl border border-bg/15 bg-white/50 p-4 text-14">
        <p>{savedBank.hasAccount ? 'Datos bancarios completos y guardados' : 'Depósitos por contacto'}</p>
        <p className="mt-1">{savedBank.hasAccount ? 'El sitio muestra los datos guardados. Confirma con la iglesia que corresponden a su cuenta oficial.' : `Falta guardar: ${savedBank.missing.join(', ')}. Mientras tanto, el sitio invita a coordinar el depósito por contacto.`}</p>
        <p className="mt-2 text-14 text-bg/65">Los cambios sin guardar todavía no se publican. No se sustituyen los campos vacíos con datos de ejemplo.</p>
      </aside>}
      <div className="panel-list">
        {settings.filter(item => selected?.includes(item.key)).map(item => {
          const isPhoto = item.key.endsWith('_bg') || item.key.startsWith('public_bg_');
          const Field = (item.key.startsWith('about_') && !item.key.endsWith('_url')) || item.key.startsWith('support_') ? Textarea : Input;
          return <form key={item.key} className="py-6" onSubmit={event => { event.preventDefault(); save([item.key]); }}>
            <fieldset disabled={saving || !!uploading} className="space-y-4">
              {isPhoto && <div className="flex flex-wrap items-center gap-4">
                {draft[item.key] && <img src={draft[item.key]} alt="Vista previa del fondo" className="h-20 w-32 rounded-xl object-cover" />}
                <label className="text-14">{uploading === item.key ? 'Subiendo…' : 'Subir otro fondo'}<input aria-label={`Subir ${item.label}`} type="file" accept="image/*" className="mt-2 block w-full max-w-xs text-12" onChange={event => photo(item.key, event.target.files[0])} /></label>
              </div>}
              <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-end"><div className="min-w-0 flex-1 w-full"><Field label={item.label} value={draft[item.key] ?? ''} onChange={event => setDraft(values => ({ ...values, [item.key]: event.target.value }))} helperText={HINTS[item.key]} /></div><Button type="submit" disabled={saving || !!uploading || !dirty(item.key)}>{saving ? 'Guardando…' : 'Guardar'}</Button></div>
            </fieldset>
          </form>;
        })}
      </div>
    </>}
  </div>;
}
