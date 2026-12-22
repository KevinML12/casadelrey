// wa.me solo abre un numero en formato internacional completo: digitos, sin
// "+" ni "00" delante. En Guatemala los numeros tienen 8 digitos y asi es como
// se escriben a mano, de modo que uno de 8 se completa con el 502. Sin eso el
// enlace abre WhatsApp con "numero no valido".
const GUATEMALA = '502';

export function whatsappNumber(raw) {
  const digits = String(raw ?? '').replace(/\D/g, '').replace(/^00/, '');
  if (!/^\d{8,15}$/.test(digits)) return '';
  return digits.length === 8 ? GUATEMALA + digits : digits;
}
