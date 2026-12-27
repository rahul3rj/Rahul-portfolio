"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { getLenisInstance, setJumpTarget } from "@/lib/scrollLock";

const SECTIONS = [
  { id: "hero", label: "HERO" },
  { id: "about", label: "ABOUT" },
  { id: "projects", label: "PROJECTS" },
  { id: "gallery", label: "GALLERY" },
  { id: "skills", label: "SKILLS" },
  { id: "footer", label: "FOOTER" },
];

const INITIAL_WEIGHTS = SECTIONS.map(() => 1);

function docTop(id) {
  const el = document.getElementById(id);
  if (!el) return 0;
  return el.getBoundingClientRect().top + window.scrollY;
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function moveLabelTo(rail, label, targetSeg, fill, hoverY, isHovered, immediate) {
  if (!rail || !label || !targetSeg) return;
  const railRect = rail.getBoundingClientRect();
  const segRect = targetSeg.getBoundingClientRect();
  if (segRect.height <= 0) return;

  const segTop = segRect.top - railRect.top;
  const segHeight = segRect.height;
  const labelHeight = label.offsetHeight;

  const targetY = isHovered
    ? hoverY !== null
      ? clamp(
          hoverY - labelHeight / 2,
          segTop,
          segTop + Math.max(0, segHeight - labelHeight)
        )
      : segTop + segHeight / 2 - labelHeight / 2
    : clamp(
        segTop + segHeight * fill - labelHeight,
        segTop,
        segTop + Math.max(0, segHeight - labelHeight)
      );

  if (immediate) {
    gsap.killTweensOf(label);
    gsap.set(label, { y: targetY });
  } else {
    const isPointerFollow = isHovered && hoverY !== null;
    gsap.to(label, {
      y: targetY,
      duration: isPointerFollow ? 0.14 : isHovered ? 0.28 : 0.18,
      ease: isPointerFollow
        ? "power2.out"
        : isHovered
          ? "power3.out"
          : "power2.out",
      overwrite: "auto",
    });
  }
}

export default function SectionScrollbar() {
  const [visible, setVisible] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [hoveredIndex, setHoveredIndex] = useState(null);
  const [weights, setWeights] = useState(INITIAL_WEIGHTS);

  const railRef = useRef(null);
  const labelRef = useRef(null);
  const segRefs = useRef([]);
  const fillRefs = useRef([]);
  const stopsRef = useRef([0, 1, 2, 3, 4, 5, 6]);
  const progressesRef = useRef(SECTIONS.map(() => 0));
  const activeRef = useRef(0);
  const visibleRef = useRef(false);
  const hoveredRef = useRef(null);
  const hoverYRef = useRef(null);

  useEffect(() => {
    hoveredRef.current = hoveredIndex;
    const idx = hoveredIndex ?? activeRef.current;
    moveLabelTo(
      railRef.current,
      labelRef.current,
      segRefs.current[idx],
      progressesRef.current[idx] ?? 0,
      hoverYRef.current,
      hoveredIndex !== null,
      !visibleRef.current
    );
  }, [hoveredIndex, activeIndex, weights]);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    let rafId = 0;
    let resizeRafId = 0;
    let disposed = false;

    const syncScroll = (forceImmediateLabel = false) => {
      const stops = stopsRef.current;
      const y = window.scrollY;
      const nextVisible = y >= stops[1] - 4;
      const becameVisible = nextVisible && !visibleRef.current;

      if (nextVisible !== visibleRef.current) {
        visibleRef.current = nextVisible;
        setVisible(nextVisible);
      }

      let nextActive = 0;
      for (let i = 0; i < SECTIONS.length; i++) {
        const span = Math.max(1, stops[i + 1] - stops[i]);
        const fill = clamp((y - stops[i]) / span, 0, 1);
        progressesRef.current[i] = fill;
        const fillEl = fillRefs.current[i];
        if (fillEl) {
          fillEl.style.transform = `scaleY(${fill.toFixed(4)})`;
        }
        if (y >= stops[i] - 1) {
          nextActive = i;
        }
      }

      if (nextActive !== activeRef.current) {
        activeRef.current = nextActive;
        setActiveIndex(nextActive);
      }

      const displayIdx = hoveredRef.current ?? nextActive;
      moveLabelTo(
        railRef.current,
        labelRef.current,
        segRefs.current[displayIdx],
        progressesRef.current[displayIdx] ?? 0,
        hoverYRef.current,
        hoveredRef.current !== null,
        forceImmediateLabel || becameVisible || !nextVisible
      );
    };

    const measure = () => {
      if (disposed) return;
      const H = Math.max(1, window.innerHeight);
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - H
      );

      // Contiguous, strictly increasing document scroll stops derived directly from live DOM geometry.
      const s0 = 0;
      const s1 = clamp(Math.round(docTop("about") * 0.86), 1, maxScroll);
      const s2 = clamp(
        Math.round(docTop("projects") - H * 0.45),
        s1 + 1,
        maxScroll
      );
      const s3 = clamp(
        Math.round(docTop("gallery") - H * 0.45),
        s2 + 1,
        maxScroll
      );
      const s4 = clamp(
        Math.round(docTop("skills") - H * 0.45),
        s3 + 1,
        maxScroll
      );
      const footerBlockTop = document.getElementById("contact")
        ? docTop("contact")
        : docTop("footer");
      const s5 = clamp(
        Math.round(footerBlockTop - H * 0.55),
        s4 + 1,
        maxScroll
      );
      const s6 = Math.max(s5 + 1, maxScroll);

      const nextStops = [s0, s1, s2, s3, s4, s5, s6];
      stopsRef.current = nextStops;

      // Discrete visual weights proportional to each section's actual scroll distance.
      const avgSpan = Math.max(1, maxScroll / SECTIONS.length);
      const nextWeights = SECTIONS.map((_, i) => {
        const raw = (nextStops[i + 1] - nextStops[i]) / avgSpan;
        const boosted = i === 5 ? raw * 1.2 : raw;
        return Math.max(0.72, Number(boosted.toFixed(3)));
      });

      setWeights((prev) =>
        nextWeights.some((w, i) => Math.abs(w - prev[i]) > 0.01)
          ? nextWeights
          : prev
      );

      syncScroll(true);
    };

    const onScroll = () => {
      syncScroll(false);
    };

    const onResize = () => {
      if (resizeRafId) return;
      resizeRafId = window.requestAnimationFrame(() => {
        resizeRafId = 0;
        measure();
      });
    };

    measure();
    rafId = window.requestAnimationFrame(() => measure());

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    ScrollTrigger.addEventListener("refresh", measure);

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (!disposed) measure();
      });
    }

    let ro;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(onResize);
      ro.observe(document.body);
    }

    const labelEl = labelRef.current;

    return () => {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      if (resizeRafId) window.cancelAnimationFrame(resizeRafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      ScrollTrigger.removeEventListener("refresh", measure);
      ro?.disconnect();
      if (labelEl) gsap.killTweensOf(labelEl);
    };
  }, []);

  const displayIndex = hoveredIndex ?? activeIndex;
  const isReached = displayIndex <= activeIndex;

  const handleSegmentPointer = (idx, clientY) => {
    const rail = railRef.current;
    if (!rail) return;
    const railTop = rail.getBoundingClientRect().top;
    hoverYRef.current = clientY - railTop;
    hoveredRef.current = idx;
    setHoveredIndex((prev) => (prev === idx ? prev : idx));
    moveLabelTo(
      rail,
      labelRef.current,
      segRefs.current[idx],
      progressesRef.current[idx] ?? 0,
      hoverYRef.current,
      true,
      !visibleRef.current
    );
  };

  const handleNavigate = (secId) => {
    setJumpTarget(secId, 1300);
    const lenis = getLenisInstance();

    if (secId === "hero") {
      if (lenis) lenis.scrollTo(0, { duration: 1.1 });
      else window.scrollTo({ top: 0 });
      return;
    }
    const target = document.getElementById(secId);
    if (target) {
      if (lenis) lenis.scrollTo(target, { duration: 1.1 });
      else target.scrollIntoView();
    }
  };

  return (
    <nav
      aria-label="Page sections"
      className={`fixed right-4 lg:right-6 top-1/2 -translate-y-1/2 z-50 mix-blend-difference hidden md:flex items-center transition-[opacity,transform] duration-300 ${
        visible
          ? "opacity-100 pointer-events-auto"
          : "opacity-0 pointer-events-none translate-x-2"
      }`}
    >
      <div
        ref={railRef}
        onMouseLeave={() => {
          hoverYRef.current = null;
          setHoveredIndex(null);
        }}
        className="relative flex flex-col gap-[5px] h-[56svh] min-h-[430px] max-h-[580px] w-6 items-center"
      >
        <span
          ref={labelRef}
          aria-hidden="true"
          className={`pointer-events-none select-none absolute top-0 right-[16px] font-sans font-normal text-[9px] tracking-[0.1em] uppercase [writing-mode:vertical-rl] rotate-180 leading-none whitespace-nowrap transition-colors duration-200 ${
            isReached ? "text-white" : "text-white/45"
          }`}
        >
          {SECTIONS[displayIndex].label}
        </span>

        {SECTIONS.map((sec, idx) => (
          <button
            key={sec.id}
            ref={(el) => {
              segRefs.current[idx] = el;
            }}
            type="button"
            aria-label={`Jump to ${sec.label.toLowerCase()} section`}
            onMouseEnter={(e) => handleSegmentPointer(idx, e.clientY)}
            onMouseMove={(e) => handleSegmentPointer(idx, e.clientY)}
            onFocus={() => {
              hoverYRef.current = null;
              setHoveredIndex(idx);
            }}
            onBlur={() => {
              hoverYRef.current = null;
              setHoveredIndex(null);
            }}
            onClick={() => handleNavigate(sec.id)}
            style={{ flexGrow: weights[idx] }}
            className="group relative flex w-6 justify-center cursor-pointer focus-visible:outline-none"
          >
            <span className="relative h-full w-[2.5px] rounded-full overflow-hidden bg-white/[0.16]">
              <span
                ref={(el) => {
                  fillRefs.current[idx] = el;
                }}
                style={{ transform: "scaleY(0)" }}
                className="absolute inset-0 origin-top rounded-full bg-white will-change-transform"
              />
            </span>
          </button>
        ))}
      </div>
    </nav>
  );
}
