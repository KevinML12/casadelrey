// ============================================================
//  BlogPage — orquestador delgado. Todo el contenido sale de la API
//  (GET /blog/, GET /blog/:slug); si falla, estado vacío/real, NUNCA
//  posts de mentira (el MOCK_POSTS_FALLBACK anterior mostraba
//  contenido inventado como si fuera real — se quitó).
//  Componentes: PostCollage (listado en collage) + ArticleReader
//  (lectura, ruta propia) + TTSPlayer (lectura en voz alta, dentro de
//  ArticleReader). La foto del apartado (hero_blog) abre la página.
// ============================================================
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import apiClient from '../../lib/apiClient';
import PostCollage from '../../components/blog/PostCollage';
import ArticleReader from '../../components/blog/ArticleReader';
import CollectionStatus from '../../components/ui/CollectionStatus';
import Apertura from '../../components/ui/Apertura';
import { useSitePhoto } from '../../lib/feed';

const RESPALDO = '/images/backgrounds/comunidad-templo.webp';

// Un mensaje sin categoría no debe ser un filtro fantasma «undefined».
function categoryOf(p) {
  return p.category || (p.redirect_url ? 'Red social' : 'Enseñanza');
}

export default function BlogPage() {
  const [posts, setPosts] = useState([]);
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [feedError, setFeedError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [activeCategory, setActiveCategory] = useState(null);
  const { slug } = useParams();
  const photo = useSitePhoto('hero_blog', RESPALDO);

  // Categorías reales derivadas de los posts que existen -- nunca una
  // lista fija: si no hay posts de "Red social" hoy, ese filtro no
  // aparece (nada estático, ver regla del proyecto).
  const categories = useMemo(
    () => [...new Set(posts.map(categoryOf))],
    [posts]
  );
  const filteredPosts = activeCategory
    ? posts.filter(p => categoryOf(p) === activeCategory)
    : posts;

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);
    setFeedError(false);
    (async () => {
      try {
        if (slug) {
          const r = await apiClient.get(`/blog/${slug}`);
          if (active) setPost(r.data);
        } else {
          const r = await apiClient.get('/blog/');
          if (active) setPosts(r.data || []);
        }
      } catch (err) {
        if (!active) return;
        if (slug && err.response?.status === 404) setNotFound(true);
        else setFeedError(true);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [slug, attempt]);

  if (slug) {
    if (loading || feedError) return (
      <main>
        <Apertura forma="baja" foto={photo} respaldo={RESPALDO} titulo="Blog" />
        <div className="s-ancho s-sec s-sec--fin"><CollectionStatus loading={loading} label="el mensaje" onRetry={() => setAttempt(v => v + 1)} /></div>
      </main>
    );
    if (notFound || !post) {
      return (
        <main>
          <Apertura forma="baja" foto={photo} respaldo={RESPALDO} titulo="Blog" />
          <div className="s-ancho s-sec s-sec--fin s-vacio">
            <p className="s-h3">Post no encontrado.</p>
            <div className="s-botones"><Link to="/blog" className="s-cap s-cap--linea focus-ring">Volver al blog</Link></div>
          </div>
        </main>
      );
    }
    return <ArticleReader key={post.slug || post.ID} post={post} />;
  }

  return (
    <main>
      <Apertura forma="baja" foto={photo} respaldo={RESPALDO} titulo="Blog" bajada="Mensajes y publicaciones de la iglesia." />
      <section aria-label="Mensajes" className="s-sec s-sec--fin">
        <div className="s-ancho">
          {categories.length > 1 && <div role="group" aria-label="Categoría" className="s-opciones__lista s-blog__filtro">
            <button type="button" aria-pressed={!activeCategory} onClick={() => setActiveCategory(null)} className="s-elige focus-ring">Todas</button>
            {categories.map(category => <button key={category} type="button" aria-pressed={activeCategory === category} onClick={() => setActiveCategory(category)} className="s-elige focus-ring">{category}</button>)}
          </div>}
          {loading || feedError
            ? <CollectionStatus loading={loading} label="los mensajes" onRetry={() => setAttempt(v => v + 1)} />
            : <PostCollage key={activeCategory || 'todas'} posts={filteredPosts} categoryOf={categoryOf} fallbackImage={photo} />}
        </div>
      </section>
    </main>
  );
}
