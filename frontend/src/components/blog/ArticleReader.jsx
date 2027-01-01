import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import DOMPurify from 'dompurify';
import Apertura from '../ui/Apertura';
import Foto from '../ui/Foto';
import PhotoImage from '../ui/PhotoImage';
import Brote, { Pieza } from '../ui/Brote';
import { useSitePhoto } from '../../lib/feed';
import { useVida } from '../../lib/vida';
import TTSPlayer from './TTSPlayer';

const RESPALDO = '/images/backgrounds/comunidad-templo.webp';

function getSocialPlatform(url = '') {
  if (!url) return null;
  if (url.includes('instagram.com')) return 'Instagram';
  if (url.includes('facebook.com')) return 'Facebook';
  if (url.includes('youtube.com') || url.includes('youtu.be')) return 'YouTube';
  if (url.includes('tiktok.com')) return 'TikTok';
  return null;
}

// El mensaje, para leer: abre con la foto del blog y el título sobre el
// humo, y el texto va en la página, en una columna cómoda. La portada del
// mensaje va una sola vez, entera dentro del texto (sin recortar: muchas
// son afiches); antes salía también recortada en la apertura.
export default function ArticleReader({ post }) {
  const fallback = useSitePhoto('hero_blog', RESPALDO);
  const vida = useVida(12, [fallback]);
  const social = getSocialPlatform(post.redirect_url);
  const date = post.CreatedAt ? new Date(post.CreatedAt) : null;
  const hasDate = date && !Number.isNaN(date.getTime());
  const fecha = hasDate ? date.toLocaleDateString('es-GT', { year: 'numeric', month: 'long', day: 'numeric' }) : '';

  useEffect(() => {
    if (post.title) document.title = `${post.title} · Casa del Rey`;
  }, [post.title]);

  return (
    <main>
      <article aria-label={post.title}>
      <Apertura forma="baja" foto={fallback} respaldo={RESPALDO} titulo={post.title} bajada={(post.category || hasDate) && <>{post.category}{post.category && hasDate && ' · '}{hasDate && <time dateTime={date.toISOString()}>{fecha}</time>}</>} />
      <div className="s-ancho s-malla s-dar s-articulo">
        <div className="s-dar__form">
          <Brote>
            <Link to="/blog" className="s-enlace focus-ring">Volver al blog</Link>
            {post.excerpt && <p className="s-entrada s-articulo__entrada">{post.excerpt}</p>}
            {post.cover_image && <figure aria-label="Portada del mensaje" className="s-articulo__portada">
              <PhotoImage src={post.cover_image} fallbackSrc={fallback} alt={post.title} loading="eager" sizes="(max-width: 768px) 100vw, 680px" />
            </figure>}
            {post.redirect_url && <div className="s-botones mt-7"><a href={post.redirect_url} target="_blank" rel="noopener noreferrer" className="s-cap focus-ring">{social ? `Ver en ${social}` : 'Ver publicación'}</a></div>}
            {post.content && <>
              <TTSPlayer content={post.content} />
              <div className="s-prosa" dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(post.content) }} />
            </>}
          </Brote>
        </div>
        <aside className="s-dar__lado" aria-hidden="true">
          <Pieza fuerza={16} desde="derecha" className="s-dar__foto"><Foto src={vida(0)} sizes="(max-width: 720px) 80vw, 360px" /></Pieza>
        </aside>
      </div>
      </article>
    </main>
  );
}
