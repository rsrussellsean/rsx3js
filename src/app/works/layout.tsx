/** The old project pages, kept working until the gallery replaces them. */
import "../globals.css";
import SiteChrome from "@/components/portfolio/SiteChrome";

export default function WorksLayout({ children }: { children: React.ReactNode }) {
  return <><SiteChrome /><div id="site">{children}</div></>;
}
