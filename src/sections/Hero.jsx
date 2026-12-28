"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import gsap from "gsap";

export default function Hero({ pushRef, cardRef: externalCardRef, parallaxScaleRef }) {
  const heroRef = useRef(null);
  const internalCardRef = useRef(null);
  const cardRef = externalCardRef ?? internalCardRef;
  const layer1Ref = useRef(null);
  const layer2Ref = useRef(null);
  const layer3Ref = useRef(null);
  const rahulRef = useRef(null);
  const jhaRef = useRef(null);

  useEffect(() => {
    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      window.matchMedia("(pointer: coarse)").matches
    ) {
      return;
    }

    let onMouseMove;
    let onMouseLeave;
    let tick;

    const ctx = gsap.context(() => {
      // Per-layer perspective avoids a preserve-3d parent that would break Jha.'s mix-blend-difference.
      gsap.set([layer1Ref.current, layer3Ref.current], {
        transformPerspective: 1200,
        transformOrigin: "50% 100%",
      });
      gsap.set(layer2Ref.current, {
        transformPerspective: 1200,
        transformOrigin: "60% 70%",
      });

      const target = { x: 0, y: 0 };
      const s1 = { x: 0, y: 0 }; // foreground (snappiest: damping 7.5)
      const s2 = { x: 0, y: 0 }; // focal portrait (medium: damping 5.5)
      const s3 = { x: 0, y: 0 }; // background (calmest: damping 4.0)

      onMouseMove = (e) => {
        target.x = e.clientX / window.innerWidth - 0.5;
        target.y = e.clientY / window.innerHeight - 0.5;
      };

      onMouseLeave = () => {
        target.x = 0;
        target.y = 0;
      };

      let isParallaxStopped = false;

      tick = (time, deltaMs) => {
        // Scale mouse parallax & breeze down as scroll lifts the Hero out of view.
        const pScale = parallaxScaleRef ? parallaxScaleRef.current : 1;
        if (pScale === 0) {
          if (isParallaxStopped) return;
          isParallaxStopped = true;
          s1.x = 0;
          s1.y = 0;
          s2.x = 0;
          s2.y = 0;
          s3.x = 0;
          s3.y = 0;
          gsap.set([layer1Ref.current, layer2Ref.current, layer3Ref.current], {
            x: 0,
            y: 0,
            rotation: 0,
            rotationX: 0,
            rotationY: 0,
          });
          if (cardRef.current) cardRef.current.style.transform = "none";
          if (rahulRef.current) rahulRef.current.style.transform = "none";
          if (jhaRef.current) jhaRef.current.style.transform = "none";
          return;
        }
        isParallaxStopped = false;

        const dt = Math.min(deltaMs / 1000, 0.05);
        const a1 = 1 - Math.exp(-7.5 * dt);
        const a2 = 1 - Math.exp(-5.5 * dt);
        const a3 = 1 - Math.exp(-4.0 * dt);

        s1.x += (target.x - s1.x) * a1;
        s1.y += (target.y - s1.y) * a1;
        s2.x += (target.x - s2.x) * a2;
        s2.y += (target.y - s2.y) * a2;
        s3.x += (target.x - s3.x) * a3;
        s3.y += (target.y - s3.y) * a3;

        // Gentle out-of-phase organic breeze on foliage only
        const breeze1 = Math.sin(time * 0.75) * pScale;
        const breeze3 = Math.sin(time * 0.55 + 1.4) * pScale;

        // layer1 (foreground — highest sensitivity, moves opposite cursor)
        gsap.set(layer1Ref.current, {
          x: -s1.x * 36 * pScale + breeze1 * 2,
          y: -s1.y * 16 * pScale,
          rotation: -s1.x * 0.7 * pScale + breeze1 * 0.25,
          rotationY: s1.x * 2 * pScale,
          rotationX: -s1.y * 1.2 * pScale,
          force3D: true,
        });

        // layer2 (focal portrait — medium sensitivity, gentle 3D gaze tilt)
        gsap.set(layer2Ref.current, {
          x: -s2.x * 14 * pScale,
          y: -s2.y * 8 * pScale,
          rotationY: s2.x * 1.4 * pScale,
          rotationX: -s2.y * 0.8 * pScale,
          force3D: true,
        });

        // layer3 (background — lowest sensitivity, moves WITH cursor behind focal plane)
        gsap.set(layer3Ref.current, {
          x: s3.x * 10 * pScale + breeze3 * 1,
          y: s3.y * 5 * pScale,
          rotation: s3.x * 0.3 * pScale + breeze3 * 0.15,
          rotationY: s3.x * 0.8 * pScale,
          rotationX: -s3.y * 0.5 * pScale,
          force3D: true,
        });

        const isAtRest =
          Math.abs(s1.x) < 0.0005 &&
          Math.abs(s1.y) < 0.0005 &&
          Math.abs(s3.x) < 0.0005 &&
          Math.abs(s3.y) < 0.0005;

        if (isAtRest) {
          if (cardRef.current) cardRef.current.style.transform = "none";
          if (rahulRef.current) rahulRef.current.style.transform = "none";
          if (jhaRef.current) jhaRef.current.style.transform = "none";
        } else {
          // Teaser card (deepest plane — subtle counter-drift)
          gsap.set(cardRef.current, {
            x: s3.x * 5 * pScale,
            y: s3.y * 3 * pScale,
            force3D: false,
          });

          // Wordmarks (light foreground float; Jha. blend veins shift subtly as layers move)
          gsap.set(rahulRef.current, {
            x: -s1.x * 6 * pScale,
            y: -s1.y * 3 * pScale,
            force3D: false,
          });
          gsap.set(jhaRef.current, {
            x: -s1.x * 5 * pScale,
            y: -s1.y * 2.5 * pScale,
            force3D: false,
          });
        }
      };

      gsap.ticker.add(tick);
      window.addEventListener("mousemove", onMouseMove);
      document.documentElement.addEventListener("mouseleave", onMouseLeave);
    }, heroRef);

    return () => {
      if (tick) gsap.ticker.remove(tick);
      window.removeEventListener("mousemove", onMouseMove);
      document.documentElement.removeEventListener("mouseleave", onMouseLeave);
      ctx.revert();
    };
  }, [cardRef, parallaxScaleRef]);

  return (
    <section
      ref={heroRef}
      className="relative h-[100svh] min-h-[640px] w-full overflow-hidden bg-black isolate select-none"
    >
      <h1 className="sr-only">Rahul Jha — Full-Stack Developer &amp; Designer</h1>

      {/* z-10: top-left intro caption + teaser card (layer3 tips overlap its bottom edge) */}
      <div
        ref={cardRef}
        className="absolute top-[12%] sm:top-[13%] md:top-[15.5%] left-6 md:left-10 lg:left-12 z-10 w-[min(276px,calc(100vw-48px))] md:w-[clamp(220px,20.7vw,380px)] [contain:layout_style]"
      >
        <div className="flex items-start justify-between gap-3 mb-2">
          <p className="text-xs sm:text-[13px] lg:text-sm leading-[1.4] text-white/90 font-medium">
            Full-stack developer, turning ideas
            <br />
            into well-crafted web &amp; AI products.
          </p>
          <span className="font-mono text-[11px] sm:text-xs tracking-wider text-white/80 shrink-0">
            [ 01 ]
          </span>
        </div>
        <div className="relative aspect-[1251/698] w-full overflow-hidden bg-black">
          <video
            src="/Rahul-Showreel.mp4"
            autoPlay
            loop
            muted
            playsInline
            disablePictureInPicture
            preload="auto"
            aria-label="Rahul Jha showreel"
            className="block h-full w-full object-cover"
          />
        </div>
      </div>

      {/* z-20: isolated group stays stationary so layer2 stays pinned to bottom and Jha.'s mix-blend-difference blends across all layers */}
      <div
        ref={pushRef}
        className="pointer-events-none absolute inset-0 z-20 isolate"
      >
        {/* z-20: layer3 background grass (moves upward with scroll) */}
        <div
          data-hero-push
          className="pointer-events-none absolute inset-0 z-20"
        >
          <div
            ref={layer3Ref}
            className="pointer-events-none absolute left-[-16px] right-[-16px] bottom-[-10px] h-[56%] sm:h-[62%] md:left-[-24px] md:right-[-24px] md:bottom-[-14px] md:h-[82.5%] will-change-transform"
          >
            <Image
              src="/hero/layer3.webp"
              alt=""
              fill
              sizes="110vw"
              preload
              fetchPriority="high"
              unoptimized
              className="object-cover object-bottom md:object-fill"
            />
          </div>
        </div>

        {/* z-30: layer2 portrait (stays pinned to bottom during scroll transition) */}
        <div
          ref={layer2Ref}
          className="pointer-events-none absolute inset-x-0 bottom-[-6px] h-[68%] sm:h-[74%] md:inset-x-auto md:left-[-44px] md:right-[-12px] md:bottom-[-22px] md:h-[95.5%] z-30 will-change-transform"
        >
          <Image
            src="/hero/layer2.png"
            alt="Illustrated portrait of Rahul Jha"
            fill
            sizes="110vw"
            preload
            fetchPriority="high"
            unoptimized
            className="object-cover object-[72%_bottom] md:object-contain md:object-bottom"
          />
        </div>

        {/* z-40: layer1 foreground grass (moves upward with scroll) */}
        <div
          data-hero-push
          className="pointer-events-none absolute inset-0 z-40"
        >
          <div
            ref={layer1Ref}
            className="pointer-events-none absolute left-[-20px] right-[-20px] bottom-[-12px] h-[54%] sm:h-[60%] md:left-[-32px] md:right-[-32px] md:h-auto md:min-h-[80%] md:aspect-[2550/1512] md:bottom-[clamp(-36svh,calc(78.5svh_-_56.8vw_-_36px),-18px)] will-change-transform"
          >
            <Image
              src="/hero/layer1.png"
              alt=""
              fill
              sizes="110vw"
              preload
              fetchPriority="high"
              unoptimized
              className="object-cover object-bottom"
            />
          </div>
        </div>

        {/* z-50: Rahul wordmark above foreground grass (moves upward with scroll) */}
        <div
          data-hero-push
          className="pointer-events-none absolute inset-0 z-50"
        >
          <span
            ref={rahulRef}
            aria-hidden="true"
            className="pointer-events-none absolute left-5 md:left-[3.8%] bottom-[3.5%] md:bottom-[2%] font-sans font-medium text-white text-[clamp(3.25rem,17vw,4.75rem)] md:text-[clamp(4.5rem,min(18.5vw,31.5svh),22rem)] leading-[0.82] tracking-[-0.03em]"
          >
            Rahul
          </span>
        </div>

        {/* z-50: direct sibling so mix-blend-difference blends against all three layers behind it */}
        <span
          ref={jhaRef}
          data-hero-jha
          aria-hidden="true"
          className="pointer-events-none absolute right-5 md:right-[3.8%] bottom-[3.5%] md:bottom-[2%] z-50 pr-[0.04em] font-serif font-normal text-white mix-blend-difference text-[clamp(3.25rem,17vw,4.75rem)] md:text-[clamp(4.5rem,min(18.5vw,31.5svh),22rem)] leading-[0.82] tracking-[-0.02em]"
        >
          Jha.
        </span>
      </div>
    </section>
  );
}
