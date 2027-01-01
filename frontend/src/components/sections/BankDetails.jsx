// ============================================================
//  BankDetails — datos bancarios ADMINISTRABLES (GET /settings, que
//  el admin edita en /admin/settings). Si el admin aún no puso la cuenta
//  real, NO se muestra un número falso: se invita a coordinar el depósito
//  por contacto. Compartido por Donar y Comprobante.
// ============================================================
import { useBankInfo } from '../../lib/useBankInfo';

export default function BankDetails() {
  const { hasAccount, rows, whatsapp } = useBankInfo();

  if (!hasAccount) {
    const href = whatsapp ? `https://wa.me/${whatsapp.replace(/\D/g, '')}` : '/conectate';
    return (
      <a href={href} {...(whatsapp ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className="s-elige s-elige--renglon focus-ring">
        <b>Escríbenos para coordinar tu depósito</b>
        <span>Te compartimos los datos bancarios al momento</span>
      </a>
    );
  }

  return (
    <dl className="s-datos">
      {rows.map(({ label, value }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
