import { SeamTransition } from "@/components/effects/seam-transition";
import { Capabilities } from "@/components/sections/capabilities";
import { Contact } from "@/components/sections/contact";
import { Hero } from "@/components/sections/hero";
import { Trajectory } from "@/components/sections/trajectory";
import { Work } from "@/components/sections/work";

export default function Home() {
  return (
    <>
      <Hero />
      <Work />

      {/* Marble seam: clean cut after Projects into the next section surface. */}
      <SeamTransition
        variant="marble"
        topColor="#07080A"
        bottomColor="#0C0D10"
        accentColor="#FFFFFF"
        height="175px"
      />

      <Capabilities />
      <Trajectory />
      <Contact />
    </>
  );
}
