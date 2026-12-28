const SIDE = "M30 24 Q210 2 372 16 Q402 20 400 56 L402 118 L436 150 L398 158 L394 206 Q392 232 358 232 Q200 250 44 236 Q14 232 16 200 Q6 120 12 52 Q14 28 30 24Z";
const ABOVE = "M30 40 Q120 30 206 30 L232 2 L246 29 Q340 28 408 34 Q430 38 428 70 L424 214 Q422 240 388 240 Q200 256 44 244 Q14 240 16 208 Q6 128 12 68 Q14 44 30 40Z"; // phones: he stands above it

/** A white speech bubble with real text. The first line is the shout, the rest is said underneath. The tail points at him. */
export default function Bubble({ lines, show = true, className = "" }: { lines: string[]; show?: boolean; className?: string }) {
  const [shout, ...said] = lines;
  return (
    <div className={`bubble ${show ? "on" : ""} ${className}`} aria-hidden={!show}>
      {[SIDE, ABOVE].map((d, i) => <svg key={i} className={i ? "above" : "side"} viewBox="0 0 440 262" preserveAspectRatio="none" aria-hidden="true"><path className="shade" d={d} /><path className="paper" d={d} /></svg>)}
      <h1>{shout}</h1>
      {said.map((line, i) => <p key={line} style={{ transitionDelay: show ? `${0.16 + i * 0.09}s` : "0s" }}>{line}</p>)}
    </div>
  );
}
