"use client";

const LINKS = [["Home", "#home"], ["Work", "#work"], ["About", "#about"], ["Contact", "#contactPage"]] as const;

export default function Navigation() {
  return (
    <nav className="rsx-nav" aria-label="Main">
      {/* Goes home and replays the intro; where the film cannot play it is still a plain link home. */}
      <a className="rsx-brand" href="#home" aria-label="RSX, home and replay intro" onClick={(e) => { if (!(e.ctrlKey || e.metaKey || e.shiftKey)) window.dispatchEvent(new Event("rsx:replay")); }}>RSX</a>
      <ul>{LINKS.map(([label, href]) => <li key={href}><a href={href}>{label}</a></li>)}</ul>
    </nav>
  );
}
