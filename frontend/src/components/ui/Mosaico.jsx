import { useEffect, useState } from 'react';
import Brote, { Flota, Telon } from './Brote';
import { useFormas } from '../../lib/formas';

function useAngosto() {
  const [angosto, setAngosto] = useState(() => window.matchMedia('(max-width: 720px)').matches);
  useEffect(() => {
    const query = window.matchMedia('(max-width: 720px)');
    const onChange = () => setAngosto(query.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);
  return angosto;
}

// ── Mosaico ─────────────────────────────────────────────────────────
// Columnas que empiezan a distinta altura y flotan cada una a su ritmo. El
// título es una pieza más, y va en la columna con menos fotos. Cada marco
// toma una forma distinta, pero siempre del lado de su foto: una foto
// horizontal va de cuadrada a apaisada, una vertical de cuadrada a alta
// (`foto` dice cuál es la foto de cada pieza). Luego se ajusta un poco para
// que las columnas terminen cerca unas de otras: con tres categorías o con
// ocho, el mosaico queda parejo sin quedar alineado.
//
// En un teléfono las columnas miden unos 170 px y el rótulo ocupa casi
// todo un marco apaisado: ahí una foto horizontal va de cuadrada a un poco
// alta, para que se vea la foto sobre su rótulo.
const ANCHAS = [5 / 4, 4 / 3, 1, 3 / 2, 1, 4 / 3];
const ANCHAS_ANGOSTO = [1, 5 / 6, 1, 4 / 5, 5 / 6, 1];
const ALTAS = [4 / 5, 3 / 4, 1, 4 / 5, 3 / 4, 1];
// Cada foto del mosaico se descubre desde un lado distinto.
const LADOS = ['abajo', 'izquierda', 'arriba', 'derecha'];
const entre = (value, min, max) => Math.min(max, Math.max(min, value));
export default function Mosaico({ titulo, piezas, foto = pieza => pieza.image, children }) {
  const angosto = useAngosto();
  const formaDe = useFormas();
  const cuantas = angosto ? 2 : piezas.length % 3 === 1 ? 4 : 3;
  const arriba = angosto ? [0, 0.3] : [0, 0.3, 0.12, 0.42];
  const fuerza = angosto ? [8, 20] : [10, 30, 18, 38];
  const altoTitulo = angosto ? 1.1 : cuantas === 4 ? 0.7 : 0.5;
  const pilas = Array.from({ length: cuantas }, (_, index) => ({ index, items: [] }));
  // La primera foto va a la segunda columna: la del título se queda con menos.
  piezas.forEach((pieza, index) => {
    const tipo = formaDe(foto(pieza));
    const alta = tipo === 'alta' || tipo === 'pareja';
    pilas[(index + 1) % cuantas].items.push({ pieza, alta, forma: (alta ? ALTAS : angosto ? ANCHAS_ANGOSTO : ANCHAS)[index % ANCHAS.length] });
  });
  const fijo = pila => arriba[pila.index] + (pila.index === 0 ? altoTitulo : 0) + 0.05 * pila.items.length;
  const natural = pila => pila.items.reduce((sum, item) => sum + 1 / item.forma, 0);
  const meta = pilas.reduce((sum, pila) => sum + fijo(pila) + natural(pila), 0) / cuantas;
  pilas.forEach(pila => {
    if (!pila.items.length) return;
    const factor = entre((meta - fijo(pila)) / natural(pila), 0.72, 1.4);
    // El ajuste no saca a un marco del lado de su foto.
    pila.items.forEach(item => { item.forma = item.alta ? entre(item.forma / factor, 0.62, 1.05) : angosto ? entre(item.forma / factor, 0.72, 1.15) : entre(item.forma / factor, 0.95, 1.7); });
  });
  return <div className="s-mosaico">
    {pilas.map(pila => <Flota key={pila.index} fuerza={fuerza[pila.index]} className="s-mosaico__col" style={{ paddingTop: `${(arriba[pila.index] * 100 / cuantas).toFixed(2)}%` }}>
      <div className="s-mosaico__pila">
        {pila.index === 0 && <Brote className="s-mosaico__titulo">{titulo}</Brote>}
        {pila.items.map((item, orden) => <Telon key={item.pieza.key} desde={LADOS[(orden * 2 + pila.index) % LADOS.length]} delay={0.09 * (orden + pila.index)}>{children(item.pieza, item.forma)}</Telon>)}
      </div>
    </Flota>)}
  </div>;
}
