/** Chalk drawings for the board: a leafy sprig, a steaming cup, a slice of cake, a swash, and the grain that makes lines look like chalk. */
const LEAF = "M0 0C5-7 13-7 18 0C13 7 5 7 0 0M3 0H13";
const LEAVES: [number, number, number][] = [[39.9, 66.8, -172], [39.9, 66.8, -66], [32.7, 55.9, -166], [32.7, 55.9, -56], [26.7, 43, -156], [26.7, 43, -46], [22.3, 27.8, -146], [22.3, 27.8, -38], [20, 12, -96]];

/** Breaks solid strokes into dusty ones. Rendered once; everything chalky points at it. */
export const Grain = () => (
  <svg className="grain" width="0" height="0" aria-hidden="true"><filter id="chalk" x="-5%" y="-5%" width="110%" height="110%">
    <feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="2" seed="4" result="dust" />
    <feDisplacementMap in="SourceGraphic" in2="dust" scale="1.6" result="rough" />
    <feColorMatrix in="dust" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 -5 0 0 3.7" result="holes" />
    <feComposite in="rough" in2="holes" operator="in" />
  </filter></svg>
);
export const Sprig = ({ side }: { side: "left" | "right" }) => (
  <svg className={`art sprig ${side}`} viewBox="0 -8 62 88" aria-hidden="true"><path d="M48 76C34 62 22 42 20 10" />{LEAVES.map(([x, y, r], i) => <path key={i} className={i % 2 ? "sage" : ""} d={LEAF} transform={`translate(${x} ${y}) rotate(${r})`} />)}</svg>
);
export const Swash = () => <svg className="art swash" viewBox="0 0 200 14" preserveAspectRatio="none" aria-hidden="true"><path d="M3 9C48-2 92 16 130 7S180 3 197 6" /></svg>;
export const Cup = () => (
  <svg className="art" viewBox="0 0 64 62" aria-hidden="true"><path d="M14 25C14 44 20 51 31 51S48 44 48 25M14 25C14 20 48 20 48 25S14 30 14 25M48 29C59 27 58 41 45 42M6 53C17 60 45 60 56 53M20 34C21 40 23 43 26 45" /><path className="pink" d="M25 16C21 11 29 8 25 2M37 16C33 11 41 8 37 2" /></svg>
);
export const Cake = () => (
  <svg className="art" viewBox="0 0 64 62" aria-hidden="true"><path d="M8 31L36 17C47 18 54 23 56 31ZM8 31V50H56V31M3 55C18 59 46 59 61 55" /><path d="M8 41C12 38 16 44 20 41S28 38 32 41S40 44 44 41S52 38 56 41" /><path className="pink" d="M39 8A5 5 0 1 0 39.1 8M39 8C39 4 42 2 45 2" /></svg>
);
