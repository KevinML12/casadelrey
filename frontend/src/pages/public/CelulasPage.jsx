// Células: el directorio administrable de la iglesia.
//
// La página abre con su foto. Debajo, los tipos de célula son un mosaico de
// fotos (cada una es la de su categoría, la que el equipo sube en el panel)
// que funciona como pestañas: al elegir una, sus células quedan en renglones
// junto al mosaico, en la página misma. Tocar un renglón abre la ficha de esa
// célula en la ventana compartida, y ahí mismo se llena la solicitud.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useReducedMotion } from 'framer-motion';
import useSeo from '../../hooks/useSeo';
import Apertura from '../../components/ui/Apertura';
import Foto from '../../components/ui/Foto';
import Brote, { BroteLista, BroteItem, Palabras, Pieza, Tocable, Iman, Crece } from '../../components/ui/Brote';
import { Campo, Aviso } from '../../components/ui/Campo';
import CollectionStatus from '../../components/ui/CollectionStatus';
import EmptyInvite from '../../components/ui/EmptyInvite';
import WindowStack from '../../components/ui/WindowStack';
import { useApiResource, useSitePhoto } from '../../lib/feed';
import { useVida } from '../../lib/vida';
import apiClient from '../../lib/apiClient';
import '../../styles/sitio-celulas.css';

// NOTA (ago-2026): aquí vivía GROUPS_FALLBACK, una copia hardcodeada del
// directorio de células. Solo se pintaba si /cell-categories devolvía 0
// categorías y mientras tanto se había quedado atrás, con nombres
// equivocados de personas reales. Ahora, sin categorías, se pinta un estado
// vacío explícito.

// Foto genérica para una categoría creada desde el panel que aún no tiene la
// suya: nunca un hueco en blanco.
const DEFAULT_CATEGORY_IMAGE = '/images/backgrounds/congregacion.webp';
const RESPALDO_APERTURA = '/images/backgrounds/comunidad-templo.webp';

// El campo `zone` de una célula mezcla la zona con el punto de referencia
// ("Zona 4, Arco de la Feria", "Hotel Premier, Zona 8"), así que contar
// strings distintos daba 11 zonas donde solo hay 7 reales y generaba casi un
// filtro por célula. Esto extrae solo la zona; si no hay patrón "Zona N"
// (ej. "San Lorenzo") devuelve el string completo, que ahí SÍ es la zona
// entera. La referencia fina sigue visible en el renglón, que es donde ayuda
// a decidir si queda cerca de casa.
const zonaCanonica = (z) => {
  const m = /zona\s*(\d+)/i.exec(z || '');
  return m ? `Zona ${m[1]}` : (z || '').trim();
};

// Zonas canónicas distintas de una lista de células, en orden de aparición.
const zonasDe = (cells) =>
  [...new Set(cells.map(c => zonaCanonica(c.zone)).filter(Boolean))];

const cuantas = (n) => `${n} ${n === 1 ? 'célula' : 'células'}`;

// Solo enlaces http(s): el mapa lo escribe una persona en el panel.
const enlacePublico = (value) => {
  try { const url = new URL(value); return ['http:', 'https:'].includes(url.protocol) ? url.href : null; }
  catch { return null; }
};

// NOTA (ago-2026): aquí vivía waHrefFor, que armaba el enlace de WhatsApp al
// líder de cada célula. Ninguno de los 16 líderes está en ese directorio,
// así que los 16 enlaces abrían WhatsApp sin destinatario; y aun con los
// teléfonos cargados, el intento moría en el chat de una persona y la
// iglesia nunca se enteraba de que alguien quiso entrar. Ahora el renglón
// abre la ficha y su solicitud, que queda registrada en el panel del líder
// de ESA célula y en el del admin.

// Un renglón de célula: cuándo (si el líder lo cargó), el nombre, quién la
// lleva y dónde. Todo el renglón es el botón que abre su ficha.
function Fila({ cell, conCuando, onAbrir }) {
  return (
    <button type="button" onClick={() => onAbrir(cell)} aria-label={`Ver la célula ${cell.name}`} className={`s-cel__fila focus-ring ${conCuando ? 's-cel__fila--cuando' : ''}`}>
      {/* CUÁNDO es la pregunta que decide si alguien puede ir. Si el líder
          no lo cargó no se finge nada: la columna queda vacía. */}
      {conCuando && <span className="s-filas__fecha">{cell.day || cell.time}{cell.day && cell.time ? <span>{cell.time}</span> : null}</span>}
      <span className="min-w-0">
        <span className="s-filas__nombre block">{cell.name}</span>
        {(cell.leader || cell.zone) && <span className="s-filas__dato block">{[cell.leader, cell.zone].filter(Boolean).join(' · ')}</span>}
      </span>
      <span className="s-cel__ver" aria-hidden="true">Ver</span>
    </button>
  );
}

// Lo que se lee al elegir un tipo: su nombre, lo que el equipo escribió de
// él en el panel y sus células, con un filtro por zona cuando sirve.
function PanelTipo({ group, onAbrir }) {
  const [zona, setZona] = useState(null);
  const zonas = zonasDe(group.cells);
  const visibles = zona ? group.cells.filter(c => zonaCanonica(c.zone) === zona) : group.cells;
  const conCuando = group.cells.some(c => c.day || c.time);
  return <>
    <Palabras as="h2" className="s-h2" texto={group.name} />
    <Brote delay={0.06}>
      <p className="s-nota">{[group.age, `${cuantas(group.cells.length)} ${group.cells.length === 1 ? 'activa' : 'activas'}`].filter(Boolean).join(' · ')}</p>
      {group.description && <p className="s-texto">{group.description}</p>}
      {zonas.length > 1 && zonas.length < group.cells.length && (
        <div className="s-cel__zonas" role="group" aria-label="Filtrar por zona">
          <button type="button" aria-pressed={!zona} onClick={() => setZona(null)} className="s-elige focus-ring">Todas las zonas</button>
          {zonas.map(z => <button key={z} type="button" aria-pressed={zona === z} onClick={() => setZona(actual => actual === z ? null : z)} className="s-elige focus-ring">{z}</button>)}
        </div>
      )}
    </Brote>
    {group.cells.length === 0
      ? <p className="s-estado s-cel__sin">Aún no hay células publicadas en este grupo.</p>
      : <BroteLista key={zona || 'todas'} as="ul" paso={0.06} className="s-filas s-cel__filas">
        {visibles.map((c, i) => <BroteItem key={c.id ?? `${c.name}-${i}`}><Fila cell={c} conCuando={conCuando} onAbrir={onAbrir} /></BroteItem>)}
      </BroteLista>}
  </>;
}

// Ficha de UNA célula, dentro de la ventana. Reúne lo que el líder y el
// admin pueden editar desde sus paneles: día, hora, zona, descripción y qué
// esperar en una reunión.
//
// Cada dato se pinta SOLO si existe. Un renglón que dijera "Horario: por
// confirmar" sería una promesa que nadie hizo: mejor que la ficha sea corta
// y cierta.
function Ficha({ cell, onUnirme }) {
  const mapa = enlacePublico(cell.map_url);
  const datos = [
    (cell.day || cell.time) && { k: 'Se reúnen', v: [cell.day, cell.time].filter(Boolean).join(' · ') },
    (cell.address || cell.zone) && { k: 'Dónde', v: cell.address || cell.zone, link: mapa },
    cell.leader && { k: 'Líder', v: cell.leader },
  ].filter(Boolean);
  return (
    <div className="s-cel__ficha">
      {datos.length > 0 && (
        <dl className="s-datos">
          {datos.map(d => (
            <div key={d.k}>
              <dt>{d.k}</dt>
              <dd>
                {d.v}
                {d.link && <a href={d.link} target="_blank" rel="noopener noreferrer" className="s-enlace s-cel__mapa focus-ring">Ver mapa</a>}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {cell.description && <p className="s-texto">{cell.description}</p>}
      {cell.what_to_expect && (
        <div>
          <h3 className="s-cel__sub">Qué esperar</h3>
          <p className="s-texto">{cell.what_to_expect}</p>
        </div>
      )}
      {datos.length === 0 && !cell.description && !cell.what_to_expect && (
        <p className="s-texto">
          Esta célula todavía no publicó sus horarios. Déjanos tus datos y su
          líder te cuenta cuándo y dónde se reúnen.
        </p>
      )}
      <button type="button" onClick={onUnirme} className="s-cap s-cap--ancha s-cap--grande s-cel__unirme focus-ring">
        Quiero unirme a {cell.name}
      </button>
    </div>
  );
}

const SIN_DATOS = { name: '', phone: '', email: '', message: '' };

// Solicitud de ingreso a UNA célula concreta. Vive DENTRO de la ventana que
// ya está abierta, como un paso más: abrir otra ventana encima sería una
// trampa de foco y de scroll.
//
// Manda al MISMO endpoint público que /conectate (POST /connect-cards), con
// category 'busco_celula' y el cell_id. El backend valida la célula y
// auto-asigna la tarjeta al líder de esa célula, así que entra directo en
// su panel y en el del admin, sin que nadie la reparta a mano.
function Solicitud({ cell, cells = [], onCambiar, onOtrosTipos, onTerminar }) {
  const [datos, setDatos] = useState(SIN_DATOS);
  const [enviando, setEnviando] = useState(false);
  const [listo, setListo] = useState(false);
  const [error, setError] = useState('');
  // Cambiar de célula es una acción EXPLÍCITA: se abre el selector, se
  // elige, y recién ahí cambia. Cerrarlo deja la célula original intacta.
  const [cambiando, setCambiando] = useState(false);
  // Enviar tampoco dispara el POST directo: primero muestra a QUIÉN le va a
  // llegar. Cada célula tiene su propio líder y es él quien recibe la
  // solicitud.
  const [confirmando, setConfirmando] = useState(false);

  const set = (k) => (e) => setDatos(p => ({ ...p, [k]: e.target.value }));
  const otras = cells.filter(c => c.id !== cell.id);
  const mapa = enlacePublico(cell.map_url);

  const revisar = (e) => {
    e.preventDefault();
    if (!datos.name.trim() || !datos.phone.trim()) {
      setError('Necesitamos tu nombre y un teléfono para contactarte.');
      return;
    }
    setError('');
    setConfirmando(true);
  };

  const enviar = async () => {
    setEnviando(true);
    setError('');
    try {
      await apiClient.post('/connect-cards', {
        name: datos.name.trim(),
        phone: datos.phone.trim(),
        email: datos.email.trim(),
        message: datos.message.trim(),
        category: 'busco_celula',
        cell_id: cell.id,
      });
      setListo(true);
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo enviar. Inténtalo de nuevo.');
      setConfirmando(false);
    } finally {
      setEnviando(false);
    }
  };

  if (listo) {
    return (
      <div role="status" className="s-cel__paso">
        <h3 className="s-h3">¡Solicitud enviada!</h3>
        <p className="s-texto">
          {cell.leader
            ? `Le avisamos a ${cell.leader.split(' ')[0]}, que lidera ${cell.name}. Te contactará muy pronto.`
            : `Le avisamos al equipo de ${cell.name}. Te contactaremos muy pronto.`}
        </p>
        <div className="s-botones"><button type="button" onClick={onTerminar} className="s-cap s-cap--linea focus-ring">Terminar</button></div>
      </div>
    );
  }

  // ── Confirmar: con el líder que la va a recibir a la vista ──────────
  if (confirmando) {
    return (
      <div className="s-cel__paso">
        <h3 className="s-h3">{cell.name}</h3>
        <dl className="s-cel__resumen">
          <div>
            <dt>¿Quién te va a contactar?</dt>
            <dd>
              {cell.leader
                ? `${cell.leader}, que lidera esta célula.`
                : 'El equipo de la iglesia, que te pondrá en contacto con el líder.'}
            </dd>
          </div>
          {(cell.address || cell.zone) && (
            <div>
              <dt>Se reúnen en</dt>
              <dd>
                {cell.address || cell.zone}
                {cell.address && mapa && <a href={mapa} target="_blank" rel="noopener noreferrer" className="s-enlace s-cel__mapa focus-ring">Ver ubicación en el mapa</a>}
              </dd>
            </div>
          )}
          {(cell.day || cell.time) && (
            <div>
              <dt>Día de reunión</dt>
              <dd>{[cell.day, cell.time].filter(Boolean).join(' a las ')}</dd>
            </div>
          )}
          {cell.what_to_expect && (
            <div>
              <dt>Qué esperar</dt>
              <dd>{cell.what_to_expect}</dd>
            </div>
          )}
        </dl>
        <button type="button" onClick={enviar} disabled={enviando} className="s-cap s-cap--ancha s-cap--grande focus-ring">
          {enviando ? 'Enviando…' : 'Confirmar y Enviar'}
        </button>
        <button type="button" onClick={() => setConfirmando(false)} disabled={enviando} className="s-texto-boton s-texto-boton--tinta s-cel__centro focus-ring">
          Volver a editar
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={revisar} className="s-form" aria-label={`Solicitud para unirte a ${cell.name}`}>
      <h3 className="s-h3">{cell.name}</h3>
      <Campo label="Tu nombre *" autoComplete="name" value={datos.name} onChange={set('name')} placeholder="Ej. Ana Pérez" maxLength={100} required />
      <Campo label="Teléfono o WhatsApp *" type="tel" autoComplete="tel" inputMode="tel" value={datos.phone} onChange={set('phone')} placeholder="Ej. 5555 1234" maxLength={30} required />
      <Campo label="Correo (opcional)" type="email" autoComplete="email" value={datos.email} onChange={set('email')} placeholder="ana@ejemplo.com" maxLength={100} />
      <Campo as="textarea" rows={3} label="Cuéntanos algo de ti (opcional)" value={datos.message} onChange={set('message')} placeholder="Tu edad, horarios libres, por qué quieres unirte..." />

      {/* La célula elegida se muestra como DATO con un "Cambiar" explícito,
          no como un select abierto: la persona ya eligió una al tocar su
          renglón, y que un desliz se la cambie sin avisar sería peor que no
          dejarla cambiar. */}
      {!cambiando ? (
        otras.length > 0 && (
          <div className="s-cel__elegida">
            <div className="min-w-0">
              <p className="s-nota">Célula seleccionada</p>
              <p className="s-cel__elegida-nombre">{cell.name}</p>
            </div>
            <button type="button" onClick={() => setCambiando(true)} className="s-texto-boton focus-ring">Cambiar</button>
          </div>
        )
      ) : (
        <fieldset className="s-opciones">
          <legend>Elegir otra célula en esta categoría</legend>
          <div className="s-cel__otras">
            {cells.map(c => (
              <button key={c.id} type="button" aria-pressed={c.id === cell.id} onClick={() => { onCambiar(c); setCambiando(false); }} className="s-elige s-elige--renglon focus-ring">
                <b>{c.name}</b>
                {c.zone && <span>{c.zone}</span>}
              </button>
            ))}
          </div>
          <div className="s-cel__acciones">
            {onOtrosTipos && <button type="button" onClick={onOtrosTipos} className="s-texto-boton focus-ring">Explorar otras categorías</button>}
            <button type="button" onClick={() => setCambiando(false)} className="s-texto-boton s-texto-boton--tinta focus-ring">Cancelar cambio</button>
          </div>
        </fieldset>
      )}

      {error && <Aviso>{error}</Aviso>}
      <button type="submit" className="s-cap s-cap--ancha s-cap--grande focus-ring">Continuar</button>
      <p className="s-form__pie">
        Tus datos llegan al líder de la célula y al equipo de la iglesia. No se publican en ningún lado.
      </p>
    </form>
  );
}

// Buscador de 2 pasos. La pregunta 1 (rango de edad/estado) ya resuelve el
// tipo casi siempre a simple vista, así que el valor real está en la
// pregunta 2 (zona): recomienda CÉLULAS ESPECÍFICAS, no solo el tipo. La
// pregunta 2 se salta sola si el tipo elegido solo tiene una zona (o una
// sola célula): nada que filtrar.
function Buscador({ groups, onAbrirCelula, onVerTipo }) {
  const [step, setStep] = useState('category'); // 'category' | 'zone' | 'result'
  const [category, setCategory] = useState(null);
  const [zone, setZone] = useState(null);

  const chooseCategory = (g) => {
    setCategory(g);
    // Zona canónica: con el string crudo, "Zona 5, Pradera" y "Zona 5,
    // atrás de los bomberos" contaban como dos zonas distintas y la
    // pregunta 2 pedía elegir entre puntos de referencia, no entre zonas.
    setStep(zonasDe(g.cells).length > 1 ? 'zone' : 'result');
  };
  const chooseZone = (z) => { setZone(z); setStep('result'); };
  const restart = () => { setStep('category'); setCategory(null); setZone(null); };

  if (!groups.some(group => group.cells.length > 0)) {
    return (
      <div className="s-cel__paso">
        <h3 className="s-h3">Aún no hay células publicadas</h3>
        <p className="s-texto">Déjanos tus datos para que podamos orientarte.</p>
        <div className="s-botones"><Link to="/conectate" className="s-cap focus-ring">Déjanos tus datos</Link></div>
      </div>
    );
  }

  if (step === 'zone' && category) {
    return (
      <div className="s-cel__paso">
        <h3 className="s-h3">¿En qué zona estás?</h3>
        <div className="s-opciones__lista">
          {zonasDe(category.cells).map(z => <button key={z} type="button" onClick={() => chooseZone(z)} className="s-elige focus-ring">{z}</button>)}
        </div>
        <p className="s-form__pie">Pregunta 2 de 2 · {category.name}</p>
        <button type="button" onClick={() => setStep('category')} className="s-texto-boton s-texto-boton--tinta focus-ring">Atrás</button>
      </div>
    );
  }

  if (step === 'result' && category) {
    // .filter(), no .find(): con datos reales una mujer de Zona 4 tiene 3
    // células disponibles y el resultado le enseñaba UNA, escondiendo las
    // otras dos. Si el filtro deja fuera todo (zona sin células tras
    // canonizar), se cae al tipo completo antes que mostrar una lista vacía.
    const enZona = zone ? category.cells.filter(c => zonaCanonica(c.zone) === zone) : [];
    const matches = enZona.length > 0 ? enZona : category.cells;
    const unica = matches.length === 1;
    const conCuando = matches.some(c => c.day || c.time);
    return (
      <div className="s-cel__paso">
        <div>
          <h3 className="s-h3">{unica ? matches[0].name : category.name}</h3>
          {/* "Por tu edad y zona" y no "Tu célula ideal es": el resultado
              sale de las dos respuestas y nombrarlas es más honesto. */}
          <p className="s-nota">
            Por tu edad y zona · {unica
              ? `${category.name}${matches[0].zone ? ` · ${matches[0].zone}` : ''}`
              : `${cuantas(matches.length)}${zone && enZona.length > 0 ? ` en ${zone}` : ''}`}
          </p>
        </div>
        <ul className="s-filas s-cel__filas">
          {matches.map((c, i) => <li key={c.id ?? `${c.name}-${i}`}><Fila cell={c} conCuando={conCuando} onAbrir={cell => onAbrirCelula(cell, category)} /></li>)}
        </ul>
        {/* A /conectate y no a un WhatsApp sin número: ese formulario sí
            llega a la iglesia. */}
        <Link to="/conectate" className="s-cap s-cap--ancha focus-ring">Déjanos tus datos</Link>
        <button type="button" onClick={() => onVerTipo(category.key)} className="s-cap s-cap--linea s-cap--ancha s-cel__unirme focus-ring">
          Ver todas las de {category.name}
        </button>
        <button type="button" onClick={restart} className="s-texto-boton s-texto-boton--tinta s-cel__centro focus-ring">Volver a intentar</button>
      </div>
    );
  }

  return (
    <div className="s-cel__paso">
      {/* Lo que se pregunta de verdad es a qué grupo de edad o etapa
          pertenece, así que se dice eso. */}
      <h3 className="s-h3">¿A qué grupo perteneces?</h3>
      <div className="s-cel__grupos">
        {groups.filter(g => g.cells.length > 0).map(g => (
          <button key={g.key} type="button" onClick={() => chooseCategory(g)} className="s-elige s-elige--renglon focus-ring">
            <b>{g.name}</b>
            {g.age && <span>{g.age}</span>}
          </button>
        ))}
      </div>
      <p className="s-form__pie">Pregunta 1 de 2</p>
    </div>
  );
}

// Cada foto del mosaico tiene su forma, su lado de entrada y su manera de
// flotar: ninguna se mueve igual que la de al lado.
const FORMAS = ['4 / 5', '1 / 1', '5 / 6', '5 / 6', '4 / 5', '1 / 1'];
const LADOS = ['abajo', 'izquierda', 'arriba', 'derecha', 'abajo', 'izquierda'];
const FUERZAS = [10, 22, 14, 26, 12, 20];

export default function CelulasPage() {
  useSeo('Células', 'Encuentra tu grupo de crecimiento. Células en casas durante la semana para conectar, orar y aprender juntos.');
  const [params] = useSearchParams();
  const quieto = useReducedMotion();
  const cellsResource = useApiResource('/cells');
  const categoriesResource = useApiResource('/cell-categories');
  const apiCells = cellsResource.data;
  const apiCategories = categoriesResource.data;
  const foto = useSitePhoto('hero_celulas', RESPALDO_APERTURA);
  // La categoría que aún no tiene foto toma la de respaldo del panel (la
  // misma que usa el Inicio), no un archivo fijo.
  const sinFoto = useSitePhoto('home_celulas', DEFAULT_CATEGORY_IMAGE);
  const vida = useVida(12, [foto, sinFoto]);
  const cargando = cellsResource.loading || categoriesResource.loading;
  const fallo = cellsResource.error || categoriesResource.error;

  // Categorías 100% administrables (/admin/cell-categories): nombre, edad,
  // descripción, foto y type_key (a qué tipo estructural de célula
  // pertenece) vienen de la API. Sin categorías activas no hay copia local
  // que pintar: las células sueltas caen en "Otros" y, si tampoco hay
  // células, la página muestra su estado vacío.
  const groups = useMemo(() => {
    const cats = Array.isArray(apiCategories) ? apiCategories.filter(c => c.is_active !== false) : [];
    const cellsByType = {};
    (Array.isArray(apiCells) ? apiCells : []).forEach(c => {
      const t = (c.type || '').toLowerCase();
      (cellsByType[t] ||= []).push({ ...c, id: c.id || c.ID });
    });

    const base = cats.map(cat => ({
      key: `cat-${cat.ID || cat.id}`,
      name: cat.name,
      age: cat.age_group,
      // La descripción la escribe el dueño en el panel y es el único texto
      // que explica de qué va la categoría.
      description: cat.description,
      image: cat.image_url || sinFoto,
      cells: cat.type_key ? (cellsByType[cat.type_key.toLowerCase()] || []) : [],
    }));

    // Células cuyo tipo no tiene ninguna categoría activa que lo reclame:
    // "Otros" las recoge en vez de desaparecer en silencio.
    const claimedTypes = new Set(cats.filter(c => c.type_key).map(c => c.type_key.toLowerCase()));
    const leftover = Object.entries(cellsByType)
      .filter(([type]) => !claimedTypes.has(type))
      .flatMap(([, cells]) => cells);

    return leftover.length > 0
      ? [...base, { key: 'otros', name: 'Otros', age: '', description: '', image: sinFoto, cells: leftover }]
      : base;
  }, [apiCells, apiCategories, sinFoto]);

  // ── Qué tipo está a la vista ─────────────────────────────────────
  // ?tipo=Adolescentes (desde el Inicio) llega con ese tipo elegido. Lo que
  // la persona elige a mano manda mientras el enlace no cambie.
  const tipo = params.get('tipo') || '';
  const porTipo = useMemo(
    () => (tipo ? groups.find(g => g.name.toLowerCase().startsWith(tipo.toLowerCase().slice(0, 5))) : undefined),
    [tipo, groups],
  );
  const [eleccion, setEleccion] = useState({ key: null, tipo: '' });
  const elegir = (key) => setEleccion({ key, tipo });
  const elegida = eleccion.tipo === tipo ? groups.find(g => g.key === eleccion.key) : undefined;
  const activa = elegida || porTipo || groups.find(g => g.cells.length > 0) || groups[0];

  // Con el enlace de un tipo, la página baja hasta él: quien tocó
  // «Adolescentes» en el Inicio llega a sus células, no a la foto de arriba.
  const seccion = useRef(null);
  // Se calcula el punto a mano, sin depender del margen de scroll que tenga
  // el documento: la sección queda arriba del todo y la foto de la portada
  // sale entera. Su propio margen deja sitio a la barra si está a la vista.
  const irASeccion = useCallback(() => {
    const nodo = seccion.current;
    if (nodo) window.scrollTo({ top: nodo.getBoundingClientRect().top + window.scrollY, behavior: quieto ? 'auto' : 'smooth' });
  }, [quieto]);
  const destino = !cargando && !fallo ? porTipo?.key : undefined;
  useEffect(() => {
    if (!destino) return undefined;
    const espera = setTimeout(irASeccion, 160);
    return () => clearTimeout(espera);
  }, [destino, tipo, irASeccion]);

  // Pestañas: las flechas pasan de un tipo al siguiente y lo eligen.
  const pestanas = useRef({});
  // En el teléfono el mosaico se desliza de lado: el tipo elegido se trae a
  // la vista si quedó fuera (por un enlace, el buscador o el teclado).
  const mosaico = useRef(null);
  const claveActiva = activa?.key;
  useEffect(() => {
    const caja = mosaico.current;
    const pieza = claveActiva ? pestanas.current[claveActiva]?.closest('.s-cel__pieza') : null;
    if (!caja || !pieza || caja.scrollWidth <= caja.clientWidth + 1) return;
    const marco = caja.getBoundingClientRect();
    const sitio = pieza.getBoundingClientRect();
    if (sitio.left >= marco.left + 12 && sitio.right <= marco.right - 12) return;
    caja.scrollTo({ left: Math.max(0, sitio.left - marco.left + caja.scrollLeft - 20), behavior: quieto ? 'auto' : 'smooth' });
  }, [claveActiva, cargando, quieto]);
  const moverse = (event) => {
    const paso = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    const indice = groups.findIndex(g => g.key === activa?.key);
    const proximo = event.key === 'Home' ? 0 : event.key === 'End' ? groups.length - 1 : paso ? (indice + paso + groups.length) % groups.length : -1;
    if (proximo < 0 || !groups[proximo]) return;
    event.preventDefault();
    elegir(groups[proximo].key);
    pestanas.current[groups[proximo].key]?.focus();
  };
  // Dos columnas que se leen de arriba abajo; la segunda arranca más abajo.
  const mitad = Math.ceil(groups.length / 2);
  const columnas = [groups.slice(0, mitad), groups.slice(mitad)].filter(columna => columna.length > 0);

  // ── La ventana: la ficha de una célula y, encima, su solicitud ────
  const [celulaKey, setCelulaKey] = useState(null);
  const [solicitando, setSolicitando] = useState(false);
  const [buscando, setBuscando] = useState(false);
  const celulas = useMemo(() => activa?.cells || [], [activa]);
  const celula = celulas.find(c => String(c.id) === celulaKey);
  const abrirCelula = (cell, groupKey) => {
    if (groupKey) elegir(groupKey);
    setCelulaKey(String(cell.id));
    setSolicitando(false);
  };
  const cerrarVentana = useCallback(() => { setCelulaKey(null); setSolicitando(false); }, []);
  const cambiarCelula = useCallback(c => setCelulaKey(String(c.id)), []);
  // La solicitud va como capa de la ventana. Se guarda el mismo elemento
  // mientras nada suyo cambie: la ventana vuelve a tomar el foco cada vez
  // que recibe una capa nueva, y no debe hacerlo mientras alguien escribe.
  const capa = useMemo(
    () => (solicitando && celula
      ? <Solicitud cell={celula} cells={celulas} onCambiar={cambiarCelula} onOtrosTipos={cerrarVentana} onTerminar={cerrarVentana} />
      : null),
    [solicitando, celula, celulas, cambiarCelula, cerrarVentana],
  );
  // Al cerrar una ventana el foco vuelve a quien la abrió (y la página con
  // él); por eso se baja a la sección un momento después.
  const llevar = () => { setTimeout(irASeccion, 120); };
  // Sin `badge`: la ventana lo pinta JUSTO ENCIMA del título, que es la
  // forma exacta de la ceja que el sitio no lleva.
  const fichas = useMemo(
    () => celulas.map(c => ({ key: String(c.id), title: c.name, image: activa?.image, fallbackImage: DEFAULT_CATEGORY_IMAGE, cell: c })),
    [celulas, activa],
  );
  const buscador = useMemo(() => [{ key: 'buscador', title: 'Busca por edad y zona', image: foto, fallbackImage: RESPALDO_APERTURA }], [foto]);

  return (
    <main>
      <Apertura foto={foto} respaldo={RESPALDO_APERTURA} titulo="Células" bajada="Grupos que se reúnen en casas durante la semana. Conoce un tipo a la vez y encuentra tu comunidad.">
        {/* "Busca por edad y zona" es literalmente lo que hace el buscador:
            pregunta 1 = grupo de edad, pregunta 2 = zona. */}
        <Iman><button type="button" onClick={() => setBuscando(true)} className="s-cap s-cap--blanca focus-ring">Busca por edad y zona</button></Iman>
      </Apertura>

      {cargando || fallo ? (
        <div className="s-ancho s-cel__estado">
          <CollectionStatus loading={cargando} label="las células" onRetry={() => { cellsResource.retry(); categoriesResource.retry(); }} />
        </div>
      ) : groups.length === 0 ? (
        <div className="s-ancho s-cel__estado">
          <EmptyInvite title="Sin células publicadas aún." body="Déjanos tus datos y te ayudamos a encontrar un grupo." secondary={{ to: '/conectate', label: 'Déjanos tus datos' }} />
        </div>
      ) : (
        <>
          <section ref={seccion} aria-label="Encuentra tu célula" className="s-ancho s-malla s-cel">
            <div ref={mosaico} role="tablist" aria-label="Tipos de células" className="s-cel__mosaico" onKeyDown={moverse}>
              {columnas.map((columna, c) => (
                <div key={c} role="presentation" className="s-cel__col">
                  {columna.map((g, i) => {
                    const n = c * mitad + i;
                    return (
                      <Pieza key={g.key} fuerza={FUERZAS[n % FUERZAS.length]} desde={LADOS[n % LADOS.length]} delay={(n % 3) * 0.07} className="s-cel__pieza">
                        <Tocable
                          as="button" type="button" role="tab" id={`cel-tab-${g.key}`}
                          aria-selected={g.key === activa.key} aria-controls="cel-panel" tabIndex={g.key === activa.key ? 0 : -1}
                          ref={node => { pestanas.current[g.key] = node; }}
                          onClick={() => elegir(g.key)}
                          className="s-cel__tipo s-tarjeta focus-ring"
                        >
                          <Foto src={g.image} forma={FORMAS[n % FORMAS.length]} sizes="(max-width: 720px) 46vw, 270px" rotulo={<><b>{g.name}</b><span>{[g.age, cuantas(g.cells.length)].filter(Boolean).join(' · ')}</span></>} />
                        </Tocable>
                      </Pieza>
                    );
                  })}
                </div>
              ))}
            </div>
            <div role="tabpanel" id="cel-panel" aria-labelledby={`cel-tab-${activa.key}`} className="s-cel__panel">
              <PanelTipo key={activa.key} group={activa} onAbrir={abrirCelula} />
            </div>
          </section>

          <section aria-label="¿No sabes cuál elegir?" className="s-sec s-sec--fin">
            <div className="s-ancho">
              <Crece origen="center bottom" className="s-cel__cierre">
                <Foto
                  src={vida(0)} sizes="(max-width: 720px) 100vw, 1072px" claseRotulo="s-cel__humo"
                  rotulo={<>
                    <h2>¿No sabes cuál elegir?</h2>
                    <p>Déjanos tus datos y te ubicamos en la más cercana a ti.</p>
                    <div className="s-botones"><Iman><Link to="/conectate" className="s-cap s-cap--blanca focus-ring">Conéctate</Link></Iman></div>
                  </>}
                />
              </Crece>
            </div>
          </section>
        </>
      )}

      {/* La ficha de una célula. La solicitud se pone encima, en la misma
          ventana: «Cerrar» vuelve a la ficha, y de ahí a la página. */}
      <WindowStack
        animated neighborTitles height="auto"
        items={fichas}
        openKey={celula ? celulaKey : null}
        onChange={key => { setCelulaKey(key); setSolicitando(false); }}
        onCerrarSobrepuesto={() => setSolicitando(false)}
        sobrepuesto={capa}
        renderContent={item => <Ficha cell={item.cell} onUnirme={() => setSolicitando(true)} />}
      />

      {/* El buscador: alternativa a hojear los tipos para quien no sabe cuál
          célula es la suya. */}
      <WindowStack
        height="auto"
        items={buscador}
        openKey={buscando ? 'buscador' : null}
        onChange={() => setBuscando(false)}
        renderContent={() => (
          <Buscador
            groups={groups}
            onAbrirCelula={(cell, group) => { setBuscando(false); abrirCelula(cell, group.key); }}
            onVerTipo={key => { setBuscando(false); elegir(key); llevar(); }}
          />
        )}
      />
    </main>
  );
}
