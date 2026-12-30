// Cifras del panel: nombre y número, sin tarjeta. El tamaño distingue al dato,
// no la negrilla ni el color.
export default function Figures({ label, items }) {
  return (
    <section aria-label={label} className="flex flex-wrap gap-x-12 gap-y-5">
      {items.map(([name, value]) => (
        <div key={name}>
          <p className="text-14 text-bg/65">{name}</p>
          <p className="mt-1 text-24 tracking-[-0.6px] tabular-nums text-bg">{value ?? '—'}</p>
        </div>
      ))}
    </section>
  );
}
