import type { Metadata } from "next";
import "./globals.css";
import "./intro.css";
import CinematicIntro from "@/components/intro/CinematicIntro";
import LoadingMark from "@/components/intro/LoadingMark";
import { INTRO } from "@/config/introConfig";
import SiteChrome from "@/components/portfolio/SiteChrome";

export const metadata: Metadata = {
  title: "RSXCode",
  description: "RSX: Russell Sean Gonzalve. Full-stack engineer, QA automation engineer and AI developer.",
};

/** Runs before first paint: first visit to the home page, motion allowed, WebGL 2 present. */
const INTRO_GATE = `try{var d=document.documentElement,q=location.search;if(location.pathname==="/"&&!location.hash&&!sessionStorage.getItem("rsx-returning")&&!matchMedia("(prefers-reduced-motion: reduce)").matches&&(!localStorage.getItem("${INTRO.storageKey}")||/[?&](intro|frame)=/.test(q))&&document.createElement("canvas").getContext("webgl2"))d.classList.add("rsx-intro")}catch(e){}`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        {/* No-flash: if we arrived from a project page's exit sweep, cover the
            page in black before first paint so the reveal is continuous (the
            class is consumed + animated away in SiteChrome). */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{if(sessionStorage.getItem('rsx-returning'))document.documentElement.classList.add('rsx-returning')}catch(e){}",
          }}
        />
        {/* React hoists these into <head>; preloading the display fonts keeps
            the SplitText entrance from measuring fallback glyphs */}
        <link
          rel="preload"
          href="/fonts/grifterbold.otf"
          as="font"
          type="font/otf"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          href="/fonts/MADERegular.otf"
          as="font"
          type="font/otf"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          href="/fonts/MADEBold.otf"
          as="font"
          type="font/otf"
          crossOrigin="anonymous"
        />
        <script dangerouslySetInnerHTML={{ __html: INTRO_GATE }} />
        <SiteChrome />
        <div id="site">{children}</div>
        <CinematicIntro />
        {/* Same loading screen, already there at first paint; the intro covers it as soon as it mounts. */}
        <div className="intro-veil intro-boot" aria-hidden="true"><LoadingMark /></div>
      </body>
    </html>
  );
}
