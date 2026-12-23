"use client";

const LINKS = [["Home", "#home"], ["Work", "#work"], ["About", "#about"], ["Contact", "#contactPage"]] as const;

export default function Navigation() {
  return (
    <nav className="rsx-nav" aria-label="Main">
      <a className="rsx-brand" href="#home">RSX</a>
      <ul>{LINKS.map(([label, href]) => <li key={href}><a href={href}>{label}</a></li>)}</ul>
    </nav>
  );
}
