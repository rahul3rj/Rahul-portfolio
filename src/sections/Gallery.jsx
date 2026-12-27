"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  getJumpTarget,
  getLenisInstance,
  lockScrollToSection,
  setJumpTarget,
} from "@/lib/scrollLock";

const GalleryCanvas = dynamic(() => import("./GalleryCanvas"), { ssr: false });

export default function Gallery() {
  const sectionRef = useRef(null);
  const navTriggerRef = useRef(null);
  const selectorBoxRef = useRef(null);
  const blastRequestedRef = useRef(false);
  const releaseScrollLockRef = useRef(null);
  const isReducedRef = useRef(false);
  const [isVisible, setIsVisible] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const handleBlastComplete = useCallback(() => {
    releaseScrollLockRef.current?.();
    releaseScrollLockRef.current = null;
  }, []);

  // Track section visibility so WebGL drops to demand mode (0% GPU) while offscreen.
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    isReducedRef.current = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsVisible(
            entry.isIntersecting && entry.intersectionRect.height > 0
          );
        }
      },
      { threshold: [0, 0.001] }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Coordinate the one-time comic blast entrance trigger.
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      const startGalleryBlast = () => {
        if (blastRequestedRef.current) return;
        const jump = getJumpTarget();
        if (jump && jump !== "gallery") {
          return;
        }
        blastRequestedRef.current = true;
        if (!isReducedRef.current) {
          releaseScrollLockRef.current = lockScrollToSection(
            sectionRef.current,
            2800
          );
        }
        navTriggerRef.current?.triggerBlast();
      };

      const blastTrigger = ScrollTrigger.create({
        trigger: sectionRef.current,
        start: "top 12%",
        end: "bottom 65%",
        onEnter: startGalleryBlast,
        onEnterBack: startGalleryBlast,
      });
      if (blastTrigger.isActive) {
        startGalleryBlast();
      }
    }, sectionRef);

    return () => {
      releaseScrollLockRef.current?.();
      releaseScrollLockRef.current = null;
      ctx.revert();
    };
  }, []);

  const handleKeyDown = (e) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      navTriggerRef.current?.snapDirection(1, 0);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      navTriggerRef.current?.snapDirection(-1, 0);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      navTriggerRef.current?.snapDirection(0, 1);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      navTriggerRef.current?.snapDirection(0, -1);
    }
  };

  const handleMobileNavigate = (targetId) => {
    releaseScrollLockRef.current?.();
    releaseScrollLockRef.current = null;
    setJumpTarget(targetId, 1300);
    const target = document.getElementById(targetId);
    if (!target) return;
    const lenis = getLenisInstance();
    if (lenis) {
      lenis.scrollTo(target, { duration: 1.05 });
    } else {
      target.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <section
      id="gallery"
      ref={sectionRef}
      role="region"
      aria-label="Interactive 3D project gallery — drag or use arrow keys to explore"
      className="relative h-[125svh] min-h-[640px] w-full pointer-events-none motion-reduce:h-[100svh]"
    >
      <h2 className="sr-only">Project Visual Gallery</h2>
      <div
        tabIndex={isVisible ? 0 : -1}
        onKeyDown={handleKeyDown}
        className={`fixed inset-0 overflow-hidden bg-black text-white select-none focus-visible:outline-none motion-reduce:relative motion-reduce:inset-auto motion-reduce:z-10 motion-reduce:h-full motion-reduce:visible motion-reduce:pointer-events-auto ${
          isVisible
            ? "z-10 visible pointer-events-auto"
            : "-z-10 invisible pointer-events-none"
        }`}
      >
        <GalleryCanvas
          isVisible={isVisible}
          isReducedRef={isReducedRef}
          onDragChange={setIsDragging}
          navTriggerRef={navTriggerRef}
          selectorBoxRef={selectorBoxRef}
          blastRequestedRef={blastRequestedRef}
          onBlastComplete={handleBlastComplete}
        />

        {/* Soft radial black edge vignette framing the infinite field */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10"
          style={{
            background:
              "radial-gradient(ellipse 68% 66% at 50% 50%, transparent 44%, rgba(0,0,0,0.82) 88%, #000000 100%)",
          }}
        />

        {/* Centered dotted selector box with 4 crisp white corner squares */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center"
        >
          <div
            ref={selectorBoxRef}
            className={`relative w-[min(82vw,calc(38svh*1.778))] h-[calc(min(82vw,calc(38svh*1.778))/1.791)] border border-dashed transition-colors duration-300 ${
              isDragging ? "border-white/35" : "border-white/60"
            }`}
          >
            <span className="pointer-events-none absolute -top-5 left-1 font-mono font-light text-[10px] sm:text-[11px] tracking-[0.06em] text-white whitespace-nowrap">
              [ Drag and select projects ]
            </span>
            <span className="pointer-events-none absolute -right-5 top-1 font-mono font-light text-[10px] sm:text-[11px] tracking-[0.06em] text-white whitespace-nowrap [writing-mode:vertical-rl]">
              [ 03 ]
            </span>
            <span className="absolute -top-[3px] -left-[3px] h-[6px] w-[6px] bg-white" />
            <span className="absolute -top-[3px] -right-[3px] h-[6px] w-[6px] bg-white" />
            <span className="absolute -bottom-[3px] -left-[3px] h-[6px] w-[6px] bg-white" />
            <span className="absolute -bottom-[3px] -right-[3px] h-[6px] w-[6px] bg-white" />
          </div>
        </div>

        {/* Mobile-only navigation controls so touch dragging inside the 3D canvas never traps page scrolling */}
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute bottom-6 inset-x-0 z-30 flex items-center justify-center gap-3 px-6 md:hidden"
        >
          <button
            type="button"
            data-sound="back"
            aria-label="Go to previous section"
            onClick={() => handleMobileNavigate("projects")}
            className="h-10 px-3.5 bg-black/85 border border-dashed border-white/30 active:border-white/75 text-white/80 font-mono text-[10px] uppercase tracking-[0.06em] inline-flex items-center gap-1.5 cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-white"
          >
            <svg
              aria-hidden="true"
              width="12"
              height="12"
              viewBox="0 0 12 12"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.25"
              strokeLinecap="square"
            >
              <path d="M6 10V2M2.5 5.5L6 2L9.5 5.5" />
            </svg>
            <span>PREV</span>
          </button>

          <button
            type="button"
            aria-label="Go to next section"
            onClick={() => handleMobileNavigate("skills")}
            className="h-10 px-5 bg-black/90 border border-dashed border-white/55 active:border-white text-white font-mono text-[10px] uppercase tracking-[0.08em] inline-flex items-center gap-2.5 cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-white"
          >
            <span
              aria-hidden="true"
              className="block h-[5px] w-[5px] bg-[#518135] shrink-0"
            />
            <span>NEXT PAGE</span>
            <svg
              aria-hidden="true"
              width="12"
              height="12"
              viewBox="0 0 12 12"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.25"
              strokeLinecap="square"
            >
              <path d="M6 2V10M2.5 6.5L6 10L9.5 6.5" />
            </svg>
          </button>
        </div>
      </div>
    </section>
  );
}
