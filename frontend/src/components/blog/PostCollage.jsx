import { Link } from 'react-router-dom';
import Foto from '../ui/Foto';
import Brote, { Pieza, Telon, Tocable } from '../ui/Brote';

const fechaDe = post => {
  const date = post.CreatedAt ? new Date(post.CreatedAt) : null;
  return date && !Number.isNaN(date.getTime()) ? date.toLocaleDateString('es-GT', { year: 'numeric', month: 'long', day: 'numeric' }) : '';
};
const resumenDe = post => post.excerpt || (post.content || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 180);
// Un mensaje escrito se lee aquí; una publicación de redes abre su red.
const destinoDe = post => (post.redirect_url
  ? { Tag: 'a', props: { href: post.redirect_url, target: '_blank', rel: 'noopener noreferrer' }, accion: 'Ver publicación' }
  : { Tag: Link, props: { to: `/blog/${post.slug}` }, accion: 'Leer mensaje' });

function Entrada({ post, categoria, forma, respaldo }) {
  const { Tag, props, accion } = destinoDe(post);
  const resumen = resumenDe(post);
  return <article className="s-blog-entrada">
    <Tocable><Tag {...props} tabIndex={-1} aria-hidden="true" className="s-tarjeta"><Foto src={post.cover_image || respaldo} style={{ aspectRatio: forma }} sizes="(max-width: 720px) 90vw, 360px" /></Tag></Tocable>
    <p className="s-nota">{[categoria, fechaDe(post)].filter(Boolean).join(' · ')}</p>
    <h2 className="s-h3">{post.title}</h2>
    {resumen && <p className="s-filas__dato line-clamp-2">{resumen}</p>}
    <Tag {...props} className="s-enlace focus-ring" aria-label={`${accion}: ${post.title}`}>{accion}</Tag>
  </article>;
}

// El listado del blog como collage: el mensaje más reciente en una foto
// grande con su título sobre el humo; los dos siguientes al lado, más
// abajo; y el resto en columnas que no se alinean.
export default function PostCollage({ posts, categoryOf, fallbackImage }) {
  if (posts.length === 0) return <p className="s-estado">Sin mensajes publicados aún.</p>;
  const [primero, ...resto] = posts;
  // A la derecha van dos, y luego uno de cada tres: así las dos columnas
  // crecen parejas y no queda un hueco bajo la foto grande.
  const lado = resto.filter((_, index) => index < 2 || index % 3 === 1);
  const mas = resto.filter(post => !lado.includes(post));
  const { Tag, props, accion } = destinoDe(primero);
  const resumen = resumenDe(primero);
  return <>
    <div className="s-malla">
      <div className="s-blog__principal">
      <Pieza fuerza={12} desde="izquierda" className="s-blog__destacado">
        <Tocable alza={4}><Tag {...props} className="s-tarjeta focus-ring">
          <Foto src={primero.cover_image || fallbackImage} sizes="(max-width: 720px) 100vw, 700px" claseRotulo="s-humo--destacado" rotulo={<>
            <span className="s-blog__cat">{[categoryOf(primero), fechaDe(primero)].filter(Boolean).join(' · ')}</span>
            <h2>{primero.title}</h2>
            {resumen && <p className="line-clamp-2">{resumen}</p>}
            <div className="s-botones"><span className="s-cap s-cap--blanca">{accion}</span></div>
          </>} />
        </Tag></Tocable>
      </Pieza>
      {mas.length > 0 && <div className="s-blog__mas">
        {mas.map((post, index) => <Telon key={post.ID || post.slug} desde={['abajo', 'izquierda', 'arriba'][index % 3]} delay={0.08 * (index % 2)}><Entrada post={post} categoria={categoryOf(post)} forma={[4 / 3, 4 / 5, 1][index % 3]} respaldo={fallbackImage} /></Telon>)}
      </div>}
      </div>
      {lado.length > 0 && <div className="s-blog__lado">
        {lado.map((post, index) => <Brote key={post.ID || post.slug} delay={0.1 * (index + 1)}><Entrada post={post} categoria={categoryOf(post)} forma={index ? 1 : 4 / 3} respaldo={fallbackImage} /></Brote>)}
      </div>}
    </div>
  </>;
}
