/** Keeps "e-conomic" on one line. */
export function Nb({ children }: { children: string }) {
  return (
    <>
      {children.split(/(e-conomic)/).map((p, i) => (p === 'e-conomic' ? <span key={i} className="nw">{p}</span> : p))}
    </>
  );
}
