"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { getJumpTarget, lockScrollToSection } from "@/lib/scrollLock";
import Hero from "@/sections/Hero";
import About from "@/sections/About";

// Module-level guard so About entrance plays once per page load (resets only on full reload).
let hasCompletedAboutEntrance = false;

export default function HeroAboutTransition() {
  const outerRef = useRef(null);
  const stageRef = useRef(null);
  const heroPushRef = useRef(null);
  const heroCardRef = useRef(null);
  const aboutSheetRef = useRef(null);
  const aboutMediaRef = useRef(null);
  const parallaxScaleRef = useRef(1);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    const isReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const ctx = gsap.context(() => {
      if (isReduced) {
        return;
      }

      const q = gsap.utils.selector(aboutSheetRef.current);
      const bioParas = q("[data-about-para]");
      const whoLabel = q("[data-who-label]");
      const bioSocials = q("[data-bio-social]");
      const bioSig = q("[data-bio-signature]");

      const mediaExpand = q('[data-wireframe-expand="media"]');
      const mediaTint = q('[data-wireframe-tint="media"]');
      const mediaH = q('[data-wireframe-h="media"]');

      const bioExpand = q('[data-wireframe-expand="bio"]');
      const bioTint = q('[data-wireframe-tint="bio"]');
      const bioH = q('[data-wireframe-h="bio"]');

      const mediaCaption = q("[data-media-caption]");
      const mediaIndex = q("[data-media-index]");

      const allWireframeLeaves = q(
        "[data-wireframe-expand], [data-wireframe-tint], [data-wireframe-h]"
      );

      const heroPushEls = heroPushRef.current
        ? heroPushRef.current.querySelectorAll("[data-hero-push]")
        : [];
      const heroJhaEl = heroPushRef.current
        ? heroPushRef.current.querySelector("[data-hero-jha]")
        : null;

      let stageHeight = stageRef.current
        ? stageRef.current.offsetHeight
        : window.innerHeight;
      let releaseScrollLock = null;

      gsap.set(aboutSheetRef.current, {
        yPercent: 100,
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
        force3D: true,
      });
      heroPushEls.forEach((el) => {
        el.style.transform = "none";
      });
      if (heroJhaEl) {
        heroJhaEl.style.translate = "none";
      }

      let aboutPlayed = hasCompletedAboutEntrance;
      let aboutTl = null;

      if (hasCompletedAboutEntrance) {
        gsap.set(allWireframeLeaves, { opacity: 0 });
      } else {
        // Initial hidden states for About entrance (no y/x/scale on text, icons, or media so ClearType & PNG stay crisp).
        gsap.set(
          [
            ...bioParas,
            ...bioSocials,
            ...mediaCaption,
            aboutMediaRef.current,
            ...mediaH,
            ...bioH,
          ],
          { opacity: 0 }
        );
        gsap.set([...mediaExpand, ...mediaTint, ...bioExpand, ...bioTint], {
          opacity: 0,
          width: "0%",
        });
        gsap.set([...whoLabel, ...mediaIndex], {
          opacity: 0,
          clipPath: "inset(0 100% 0 0)",
        });
        gsap.set(bioSig, {
          opacity: 0,
          clipPath: "inset(-15% 100% -15% -15%)",
        });

        // Autonomous time-based About entrance timeline (plays once on entry, not scroll-scrubbed).
        aboutTl = gsap.timeline({
          paused: true,
          onComplete: () => {
            hasCompletedAboutEntrance = true;
            releaseScrollLock?.();
            releaseScrollLock = null;
          },
        });

        // 1. Image dotted box expands left -> right first.
        aboutTl.to(
          [...mediaExpand, ...mediaTint],
          { opacity: 1, duration: 0.12, ease: "power1.out" },
          0.05
        );
        aboutTl.to(
          [...mediaExpand, ...mediaTint],
          { width: "100%", duration: 0.62, ease: "power3.inOut" },
          0.05
        );
        aboutTl.to(
          mediaH,
          { opacity: 1, duration: 0.35, ease: "power2.out" },
          0.15
        );

        // 2. Text dotted box starts expanding left -> right right alongside it.
        aboutTl.to(
          [...bioExpand, ...bioTint],
          { opacity: 1, duration: 0.12, ease: "power1.out" },
          0.2
        );
        aboutTl.to(
          [...bioExpand, ...bioTint],
          { width: "100%", duration: 0.58, ease: "power3.inOut" },
          0.2
        );
        aboutTl.to(
          bioH,
          { opacity: 1, duration: 0.35, ease: "power2.out" },
          0.3
        );

        // 3. Headers, bio copy, socials, and signature reveal cleanly in place.
        aboutTl.to(
          mediaCaption,
          {
            opacity: 1,
            duration: 0.32,
            ease: "power2.out",
            clearProps: "opacity",
          },
          0.72
        );
        aboutTl.to(
          whoLabel,
          {
            opacity: 1,
            clipPath: "inset(0 0% 0 0)",
            duration: 0.3,
            ease: "power2.out",
            clearProps: "clipPath,opacity",
          },
          0.76
        );
        aboutTl.to(
          mediaIndex,
          {
            opacity: 1,
            clipPath: "inset(0 0% 0 0)",
            duration: 0.28,
            ease: "power2.out",
            clearProps: "clipPath,opacity",
          },
          0.78
        );
        aboutTl.to(
          bioParas,
          {
            opacity: 1,
            duration: 0.36,
            stagger: 0.13,
            ease: "power2.out",
            clearProps: "opacity",
          },
          0.84
        );
        aboutTl.to(
          bioSocials,
          {
            opacity: 1,
            duration: 0.24,
            stagger: 0.06,
            ease: "power2.out",
            clearProps: "opacity",
          },
          1.18
        );
        aboutTl.to(
          bioSig,
          {
            opacity: 1,
            clipPath: "inset(-15% -15% -15% -15%)",
            duration: 0.4,
            ease: "power2.out",
            clearProps: "clipPath,opacity",
          },
          1.28
        );

        // 4. Brief architectural hold (1.68s -> 2.00s), then crossfade image in as all wireframe leaves dissolve.
        aboutTl.to(
          aboutMediaRef.current,
          {
            opacity: 1,
            duration: 0.42,
            ease: "power2.out",
            clearProps: "opacity",
          },
          2.0
        );
        aboutTl.to(
          allWireframeLeaves,
          { opacity: 0, duration: 0.34, ease: "power2.out" },
          2.0
        );
      }

      const startAboutEntrance = (st) => {
        if (aboutPlayed || !aboutTl) return;
        const jump = getJumpTarget();
        if (jump && jump !== "about") return;
        const H = stageHeight || window.innerHeight;
        if (window.scrollY > st.end + H * 0.25) return;
        aboutPlayed = true;
        const targetY = Math.round(st.start + (st.end - st.start) * 0.93);
        releaseScrollLock = lockScrollToSection(targetY, 3000);
        aboutTl.play(0);
      };

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: stageRef.current,
          start: "top top",
          end: "+=140%",
          pin: true,
          scrub: true,
          invalidateOnRefresh: true,
          onRefresh: () => {
            stageHeight = stageRef.current
              ? stageRef.current.offsetHeight
              : window.innerHeight;
          },
          onUpdate: (self) => {
            const p = self.progress;
            parallaxScaleRef.current = Math.max(0, 1 - p * 1.4);

            // GPU-composited individual translate keeps Jha. orthogonal to Hero mouse parallax transform.
            if (heroJhaEl) {
              const pushFrac = Math.min(1, p / 0.86);
              heroJhaEl.style.translate =
                pushFrac <= 0.001
                  ? "none"
                  : `0px ${(-pushFrac * stageHeight).toFixed(2)}px`;
            }

            // Clear settled transforms so text, images, and icons render natively without GPU blur.
            if (p <= 0.001) {
              heroPushEls.forEach((el) => {
                el.style.transform = "none";
              });
            }
            if (p >= 0.86 && aboutSheetRef.current) {
              aboutSheetRef.current.style.transform = "none";
            }

            if (p >= 0.86 && !aboutPlayed && aboutTl) {
              startAboutEntrance(self);
            }
          },
        },
      });

      // 0.00 -> 0.86: rising rounded white sheet lifts Hero stack while teaser card expands from its resting px width
      tl.to(
        aboutSheetRef.current,
        { yPercent: 0, ease: "none", duration: 0.86, force3D: true },
        0
      );
      // 0.00 -> 0.86: rising rounded white sheet lifts grass & wordmarks while layer2 portrait stays pinned to bottom
      tl.to(
        heroPushEls,
        { yPercent: -100, ease: "none", duration: 0.86, force3D: true },
        0
      );
      tl.to(
        heroCardRef.current,
        {
          width: () =>
            window.innerWidth < 768
              ? Math.min(window.innerWidth - 48, 420)
              : Math.min(window.innerWidth * 0.62, 920),
          ease: "power1.out",
          duration: 0.72,
        },
        0
      );

      // 0.72 -> 0.86: top sheet corners flatten flush against viewport edges
      tl.to(
        aboutSheetRef.current,
        {
          borderTopLeftRadius: 0,
          borderTopRightRadius: 0,
          ease: "power2.out",
          duration: 0.14,
        },
        0.72
      );

      // 0.86 -> 1.00: settled landing band so sheet stays stationary while About entrance plays
      tl.set({}, {}, 1);

      // Handle initial reload when already scrolled at or past the About landing threshold.
      if (
        tl.scrollTrigger &&
        tl.scrollTrigger.progress >= 0.86 &&
        !aboutPlayed &&
        aboutTl
      ) {
        startAboutEntrance(tl.scrollTrigger);
      }

      return () => {
        releaseScrollLock?.();
        releaseScrollLock = null;
        if (heroJhaEl) heroJhaEl.style.translate = "";
      };
    }, outerRef);

    return () => {
      ctx.revert();
    };
  }, []);

  return (
    <div ref={outerRef} className="relative z-20">
      <div
        ref={stageRef}
        className="relative h-[100svh] min-h-[640px] w-full overflow-hidden bg-black motion-reduce:h-auto"
      >
        <Hero
          pushRef={heroPushRef}
          cardRef={heroCardRef}
          parallaxScaleRef={parallaxScaleRef}
        />
        <div
          ref={aboutSheetRef}
          className="absolute inset-x-0 top-0 -bottom-[2px] z-30 overflow-hidden bg-white motion-reduce:relative motion-reduce:inset-auto motion-reduce:min-h-[100svh]"
        >
          <About mediaRef={aboutMediaRef} />
        </div>
      </div>

      {/* Anchor positioned at pin-end so /#about lands on the settled About view */}
      <div
        id="about"
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[100svh] left-0 h-px w-px"
      />
    </div>
  );
}
