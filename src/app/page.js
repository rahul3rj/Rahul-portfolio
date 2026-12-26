import PageLoader from "@/components/PageLoader";
import HeroAboutTransition from "@/sections/HeroAboutTransition";
import Projects from "@/sections/Projects";
import Gallery from "@/sections/Gallery";
import Skills from "@/sections/Skills";
import Connect from "@/sections/Connect";
import Footer from "@/sections/Footer";
import SectionScrollbar from "@/components/SectionScrollbar";

export default function Home() {
  return (
    <main className="flex-1 bg-black">
      <PageLoader />
      <HeroAboutTransition />
      <Projects />
      <Gallery />
      <Skills />
      <Connect />
      <Footer />
      <SectionScrollbar />
    </main>
  );
}
