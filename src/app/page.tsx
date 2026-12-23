import Hero from "@/components/portfolio/Hero";
import WorkSection from "@/components/portfolio/WorkSection";
import About from "@/components/portfolio/About";
import Contact from "@/components/portfolio/Contact";

export default function Home() {
  return (
    <>
      <Hero />
      <WorkSection />
      <div id="black-transition"></div>
      <div className="scroll-container">
        <div id="about"><About /></div>
        <Contact />
      </div>
    </>
  );
}
