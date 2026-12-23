"use client";

import DigitalWaves from "./DigitalWaves";
import Navigation from "./Navigation";

/** The opening screen. The intro shows this same element on the laptop's display, so nothing here may animate its layout. */
export default function Hero() {
  return (
    <div className="hero-slot">
      <header id="home" className="rsx-hero">
        <div className="rsx-hero-stage" aria-hidden="true"><DigitalWaves /></div>
        <Navigation />
        <div className="rsx-hero-copy">
          <h1>Russell Sean<br />Gonzalve</h1>
          <p className="rsx-roles"><span>Full-Stack Engineer</span><span>QA Automation Engineer</span><span>AI Developer</span></p>
          <div className="rsx-cta"><a className="primary" href="#work">View Projects</a><a href="#contactPage">Get in Touch</a></div>
        </div>
        <button type="button" className="rsx-replay" onClick={() => window.dispatchEvent(new Event("rsx:replay"))}>Replay intro</button>
      </header>
    </div>
  );
}
