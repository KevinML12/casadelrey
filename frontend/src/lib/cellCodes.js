// Codigos de celula estandarizados (H1, M2, J3, P1, N2).

export const CELL_TYPES = [
  { value: 'hombres', label: 'Hombres',      prefix: 'H' },
  { value: 'mujeres', label: 'Mujeres',      prefix: 'M' },
  { value: 'jovenes', label: 'Jóvenes',      prefix: 'J' },
  { value: 'adolescentes', label: 'Adolescentes', prefix: 'J' },
  { value: 'prejus',  label: 'Prejuveniles', prefix: 'P' },
  { value: 'ninos',   label: 'Niños',        prefix: 'N' },
];

// J is shared by the existing youth groups; an explicit cellType takes precedence.
const PREFIX_TO_TYPE = { H: 'hombres', V: 'hombres', M: 'mujeres', J: 'jovenes', P: 'prejus', N: 'ninos' };

/** Descompone "H2" → { type: 'hombres', number: '2' } */
export function parseCode(code = '') {
  if (!code) return { type: '', number: '' };
  const prefix = code[0]?.toUpperCase();
  const number = code.slice(1);
  return { type: PREFIX_TO_TYPE[prefix] || '', number };
}

/** Construye "H2" desde type='hombres' y number='2' */
export function buildCode(type, number) {
  const t = CELL_TYPES.find(ct => ct.value === type);
  if (!t || !number) return '';
  return `${t.prefix}${number}`;
}
