"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

// Module-level guard so the Connect entrance plays once per page load (resets only on full reload).
let hasCompletedConnectEntrance = false;

export default function Connect() {
  const sectionRef = useRef(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    const isReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (hasCompletedConnectEntrance || isReduced) {
      return;
    }

    const ctx = gsap.context(() => {
      const q = gsap.utils.selector(sectionRef.current);
      const eyebrow = q("[data-connect-eyebrow]");
      const lines = q("[data-connect-line]");

      gsap.set(eyebrow, { opacity: 0, clipPath: "inset(0 100% 0 0)" });
      gsap.set(lines, { y: 26, opacity: 0 });

      const tl = gsap.timeline({
        paused: true,
        onComplete: () => {
          hasCompletedConnectEntrance = true;
        },
      });

      tl.to(
        eyebrow,
        {
          opacity: 1,
          clipPath: "inset(0 0% 0 0)",
          duration: 0.34,
          ease: "power2.out",
          clearProps: "clipPath,opacity",
        },
        0
      );

      tl.to(
        lines,
        {
          y: 0,
          opacity: 1,
          duration: 0.65,
          stagger: 0.1,
          ease: "power3.out",
          force3D: false,
          clearProps: "transform,opacity",
        },
        0.12
      );

      const trigger = ScrollTrigger.create({
        trigger: sectionRef.current,
        start: "top 85%",
        once: true,
        onEnter: () => tl.play(0),
      });

      if (trigger.isActive) {
        tl.play(0);
      }
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="contact"
      ref={sectionRef}
      className="relative z-20 -mt-[2px] w-full bg-white text-black rounded-b-[28px] flex flex-col items-center justify-center text-center px-6 md:px-10 lg:px-12 py-28 sm:py-36 lg:py-44"
    >
      <div className="max-w-[900px] w-full">
        <span
          data-connect-eyebrow
          className="block font-mono text-[11px] tracking-[0.06em] text-black/45 mb-7 sm:mb-9"
        >
          [ Let&rsquo;s Connect ]
        </span>

        <h2>
          <span className="block overflow-hidden">
            <span
              data-connect-line
              className="block font-sans font-bold uppercase text-black text-3xl sm:text-4xl md:text-[42px] lg:text-[46px] leading-[1.08] tracking-[-0.02em]"
            >
              TELL ME WHAT YOU ARE
            </span>
          </span>
          <span className="block overflow-hidden mt-1.5 sm:mt-2">
            <span
              data-connect-line
              className="inline-block pr-[0.06em] font-serif font-normal uppercase text-black text-3xl sm:text-4xl md:text-[44px] lg:text-[48px] leading-[1.08] tracking-[0.01em]"
            >
              BUILDING.
            </span>
          </span>
        </h2>
      </div>
    </section>
  );
}
