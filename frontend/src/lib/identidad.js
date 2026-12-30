// ============================================================
//  Frases de la iglesia, tal como ella misma las publica.
//
//  No son lemas escritos para el sitio: cada una sale de una de sus
//  cuentas oficiales (se anota cuál). Si la iglesia las cambia allá, se
//  cambian aquí. Lo que el equipo administra desde el panel (misión,
//  visión, dirección, pastores, redes) NO vive en este archivo: llega de
//  la API.
// ============================================================

// Biografía de Instagram @ig.casadelrey.
export const LEMA = 'Ganamos almas y hacemos discípulos.';

// Biografía de Instagram @leoneldeleongt.
export const CITA_PASTOR = { texto: 'El Bien y la Misericordia me siguen', autor: 'Pastor Leonel de León' };

// Biografías de Instagram @red_wildyouth y @by_grace_cdr.
export const WILD_YOUTH = {
  nombre: 'Wild Youth',
  nota: 'La red de jóvenes de Casa del Rey.',
  frase: '¡Ser de Wild Youth es la onda!',
  filas: [
    { nombre: 'Real Night', dato: 'Cada mes' },
    { nombre: 'By Grace', dato: 'Un grupo donde transmitimos la gracia de Dios' },
  ],
  instagram: 'https://www.instagram.com/red_wildyouth/',
  usuario: '@red_wildyouth',
};

// Un titular escrito TODO EN MAYÚSCULAS se muestra con mayúscula inicial.
// La portada anterior pedía gritar; la letra de ahora es liviana y se lee
// en frase. Solo toca los textos que no traen ni una minúscula: lo que el
// equipo escribe con su propia mezcla se respeta tal cual.
const MENORES = new Set(['a', 'al', 'con', 'de', 'del', 'el', 'en', 'la', 'las', 'los', 'o', 'para', 'por', 'u', 'un', 'una', 'y']);
export function titular(text) {
  const value = (text || '').trim();
  if (!value || value !== value.toLocaleUpperCase('es') || value === value.toLocaleLowerCase('es')) return value;
  return value.toLocaleLowerCase('es').split(/(\s+)/).map((word, index) =>
    index > 0 && MENORES.has(word) ? word : word.charAt(0).toLocaleUpperCase('es') + word.slice(1)).join('');
}
