"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import {
  RiArrowLeftLine,
  RiArrowRightUpLine,
  RiDownloadLine,
  RiFileTextLine,
} from "@remixicon/react";
import { getLenisInstance, releaseActiveScrollLock } from "@/lib/scrollLock";

const RESUME_URL = "/Resume_Rahul_Jha.pdf";
const RESUME_VIEWER_URL =
  "/Resume_Rahul_Jha.pdf#toolbar=0&navpanes=0&scrollbar=0&view=Fit";
const RESUME_FILENAME = "Resume_Rahul_Jha.pdf";

const CELL = 6;
const COLS = 29; // 29 * 6 = 174px button width; 6 * 6 = 36px height
const PIXEL_ROWS = [
  ["#2D5226", "#518135"],
  ["#518135", "#2D5226", "#518135"],
  ["#2D5226", "#518135"],
  ["#2D5226", "#2D5226", "#518135"],
  ["#2D5226", "#518135", "#2D5226"],
  ["#2D5226", "#2D5226", "#518135"],
];
const TRAIL_ROWS = [
  ["#2D5226", "#2D5226"],
  ["#518135", "#518135"],
  ["#2D5226", "#518135"],
  ["#2D5226", "#518135"],
  ["#518135", "#518135"],
  ["#2D5226", "#2D5226"],
];

export default function ResumeView() {
  const rootRef = useRef(null);
  const rowRefs = useRef([]);
  const trailRefs = useRef([]);
  const btnTlRef = useRef(null);
  const reducedMotionRef = useRef(false);

  useEffect(() => {
    releaseActiveScrollLock();
    const lenis = getLenisInstance();
    if (lenis) {
      lenis.resize();
      lenis.scrollTo(0, { immediate: true, force: true });
    }

    reducedMotionRef.current = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const ctx = gsap.context(() => {
      // Signature green pixel hover sweep matching Navbar & ContactModal CTAs.
      const btnTl = gsap.timeline({ paused: true });
      PIXEL_ROWS.forEach((row, i) => {
        const frontSteps = COLS - row.length;
        const trailSteps = COLS - TRAIL_ROWS[i].length;
        const start = i * 0.012;
        btnTl.to(
          rowRefs.current[i],
          { x: frontSteps * CELL, duration: 0.22, ease: `steps(${frontSteps})` },
          start
        );
        btnTl.to(
          trailRefs.current[i],
          { x: trailSteps * CELL, duration: 0.22, ease: `steps(${trailSteps})` },
          start + 0.024
        );
      });
      btnTlRef.current = btnTl;

      if (reducedMotionRef.current) return;

      const q = gsap.utils.selector(rootRef.current);
      const eyebrow = q("[data-resume-eyebrow]");
      const indexBadge = q("[data-resume-index]");
      const heading = q("[data-resume-heading]");
      const meta = q("[data-resume-meta]");
      const actions = q("[data-resume-actions]");
      const caption = q("[data-resume-caption]");
      const viewer = q("[data-resume-viewer]");
      const expand = q("[data-resume-expand]");
      const tint = q("[data-resume-tint]");
      const hLines = q("[data-resume-h]");
      const shadows = q("[data-resume-shadow]");

      gsap.set([...eyebrow, ...indexBadge], {
        opacity: 0,
        clipPath: "inset(0 100% 0 0)",
      });
      gsap.set([...heading, ...meta], { opacity: 0, y: 14 });
      gsap.set([...actions, ...caption], { opacity: 0 });
      gsap.set([...viewer, ...hLines], { opacity: 0 });
      gsap.set([...expand, ...tint], { opacity: 0, width: "0%" });

      const tl = gsap.timeline();

      // 1. Blueprint dashed frame & subtle tint sweep left -> right.
      tl.to(
        [...expand, ...tint],
        { opacity: 1, duration: 0.12, ease: "power1.out" },
        0.04
      );
      tl.to(
        [...expand, ...tint],
        { width: "100%", duration: 0.58, ease: "power3.inOut" },
        0.04
      );
      tl.to(
        hLines,
        { opacity: 1, duration: 0.32, ease: "power2.out" },
        0.12
      );

      // 2. Editorial header, metadata, caption, and download actions reveal cleanly.
      tl.to(
        eyebrow,
        {
          opacity: 1,
          clipPath: "inset(0 0% 0 0)",
          duration: 0.3,
          ease: "power2.out",
          clearProps: "clipPath,opacity",
        },
        0.1
      );
      tl.to(
        heading,
        {
          y: 0,
          opacity: 1,
          duration: 0.42,
          ease: "power3.out",
          force3D: false,
          clearProps: "transform,opacity",
        },
        0.18
      );
      tl.to(
        meta,
        {
          y: 0,
          opacity: 1,
          duration: 0.36,
          ease: "power3.out",
          force3D: false,
          clearProps: "transform,opacity",
        },
        0.26
      );
      tl.to(
        actions,
        {
          opacity: 1,
          duration: 0.32,
          ease: "power2.out",
          clearProps: "opacity",
        },
        0.34
      );
      tl.to(
        caption,
        {
          opacity: 1,
          duration: 0.28,
          ease: "power2.out",
          clearProps: "opacity",
        },
        0.4
      );
      tl.to(
        indexBadge,
        {
          opacity: 1,
          clipPath: "inset(0 0% 0 0)",
          duration: 0.28,
          ease: "power2.out",
          clearProps: "clipPath,opacity",
        },
        0.44
      );

      // 3. Fade resume plate in while extended shadow lines & tint dissolve (inner border + 4 dots persist).
      tl.to(
        viewer,
        {
          opacity: 1,
          duration: 0.42,
          ease: "power2.out",
          clearProps: "opacity",
        },
        0.62
      );
      tl.to(
        [...shadows, ...tint],
        { opacity: 0, duration: 0.34, ease: "power2.out" },
        0.62
      );
    }, rootRef);

    return () => {
      btnTlRef.current = null;
      ctx.revert();
    };
  }, []);

  const handleEnter = () => {
    if (reducedMotionRef.current) {
      btnTlRef.current?.progress(1);
    } else {
      btnTlRef.current?.play();
    }
  };

  const handleLeave = () => {
    if (reducedMotionRef.current) {
      btnTlRef.current?.progress(0);
    } else {
      btnTlRef.current?.reverse();
    }
  };

  return (
    <main
      ref={rootRef}
      className="flex-1 min-h-[100svh] bg-white text-black overflow-clip"
    >
      <div className="mx-auto w-full max-w-[1040px] px-6 md:px-10 lg:px-12 pt-28 sm:pt-32 lg:pt-36 pb-12">
        {/* Editorial header + single-click download CTA */}
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 sm:pb-10">
          <div>
            <span
              data-resume-eyebrow
              className="font-mono text-[11px] tracking-[0.06em] text-black/45 mb-3 inline-block"
            >
              [ Curriculum Vitae ]
            </span>

            <h1
              data-resume-heading
              className="text-4xl sm:text-5xl lg:text-[54px] leading-[0.98] text-black"
            >
              <span className="font-sans font-bold tracking-[-0.03em]">
                Rahul Jha&apos;s{" "}
              </span>
              <span className="font-serif font-normal pr-[0.04em]">
                Resume.
              </span>
            </h1>

            <p
              data-resume-meta
              className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] tracking-[0.04em] text-black/50 uppercase"
            >
              <span>Single Page</span>
              <span aria-hidden="true">·</span>
              <span>A4 PDF</span>
              <span aria-hidden="true">·</span>
              <span>Updated 2026</span>
            </p>
          </div>

          <div
            data-resume-actions
            className="flex flex-wrap items-center gap-4 sm:gap-5"
          >
            <a
              href={RESUME_URL}
              download={RESUME_FILENAME}
              onMouseEnter={handleEnter}
              onMouseLeave={handleLeave}
              onFocus={(e) => {
                if (e.currentTarget.matches(":focus-visible")) handleEnter();
              }}
              onBlur={handleLeave}
              className="relative inline-flex items-center justify-center w-[174px] h-[36px] bg-black text-white overflow-hidden select-none cursor-pointer focus-visible:outline-2 focus-visible:outline-black focus-visible:outline-offset-2"
            >
              {/* Trailing echo squares */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-10"
              >
                {TRAIL_ROWS.map((row, rowIndex) => (
                  <span
                    key={rowIndex}
                    ref={(el) => {
                      trailRefs.current[rowIndex] = el;
                    }}
                    style={{ top: rowIndex * CELL, height: CELL }}
                    className="absolute left-0 flex will-change-transform"
                  >
                    {row.map((color, colIndex) => (
                      <span
                        key={colIndex}
                        style={{
                          width: CELL,
                          height: CELL,
                          backgroundColor: color,
                        }}
                        className="block shrink-0"
                      />
                    ))}
                  </span>
                ))}
              </span>

              {/* Primary 6-row square pixel pattern */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-[12]"
              >
                {PIXEL_ROWS.map((row, rowIndex) => (
                  <span
                    key={rowIndex}
                    ref={(el) => {
                      rowRefs.current[rowIndex] = el;
                    }}
                    style={{ top: rowIndex * CELL, height: CELL }}
                    className="absolute left-0 flex will-change-transform"
                  >
                    {row.map((color, colIndex) => (
                      <span
                        key={colIndex}
                        style={{
                          width: CELL,
                          height: CELL,
                          backgroundColor: color,
                        }}
                        className="block shrink-0"
                      />
                    ))}
                  </span>
                ))}
              </span>

              <span className="relative z-20 inline-flex items-center gap-[7px] pl-3 text-white font-medium text-xs tracking-normal uppercase leading-none whitespace-nowrap">
                <span>Download PDF</span>
                <RiDownloadLine size={13} aria-hidden="true" />
              </span>
            </a>

            <a
              href={RESUME_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.04em] text-black/60 hover:text-black border-b border-black/25 hover:border-black pb-0.5 transition-colors"
            >
              <span>Open in new tab</span>
              <RiArrowRightUpLine size={13} aria-hidden="true" />
            </a>
          </div>
        </header>

        {/* Framed single-page A4 resume plate */}
        <section
          aria-label="Resume preview"
          className="mx-auto w-full max-w-[860px]"
        >
          <div className="mb-2 flex items-center justify-between gap-4">
            <span
              data-resume-caption
              className="font-mono text-[11px] tracking-[0.04em] text-black/50"
            >
              {RESUME_FILENAME}
            </span>
            <span
              data-resume-index
              className="font-mono text-[11px] tracking-[0.06em] text-black/80"
            >
              [ 01 / 01 ]
            </span>
          </div>

          <div className="relative p-1.5 sm:p-2">
            <div
              data-resume-tint
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-full bg-[#FBFDF9] motion-reduce:hidden"
            />

            {/* Blueprint dashed perimeter + 4 persistent black corner dots; extended shadow lines dissolve */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-20"
            >
              <span
                data-resume-shadow
                data-resume-h
                className="absolute top-0 -left-[100vw] -right-[100vw] border-t border-dashed border-black/[0.12] motion-reduce:hidden"
              />
              <span
                data-resume-shadow
                data-resume-h
                className="absolute bottom-0 -left-[100vw] -right-[100vw] border-b border-dashed border-black/[0.12] motion-reduce:hidden"
              />

              <div
                data-resume-expand
                className="absolute inset-y-0 left-0 w-full"
              >
                <span
                  data-resume-shadow
                  className="absolute left-0 -top-[100vh] -bottom-[100vh] border-l border-dashed border-black/[0.12] motion-reduce:hidden"
                />
                <span
                  data-resume-shadow
                  className="absolute right-0 -top-[100vh] -bottom-[100vh] border-r border-dashed border-black/[0.12] motion-reduce:hidden"
                />
                <span className="absolute inset-0 border border-dashed border-black/45" />
                <span className="absolute -top-[2.5px] -left-[2.5px] h-[5px] w-[5px] bg-black" />
                <span className="absolute -top-[2.5px] -right-[2.5px] h-[5px] w-[5px] bg-black" />
                <span className="absolute -bottom-[2.5px] -left-[2.5px] h-[5px] w-[5px] bg-black" />
                <span className="absolute -bottom-[2.5px] -right-[2.5px] h-[5px] w-[5px] bg-black" />
              </div>
            </div>

            <div
              data-resume-viewer
              className="relative z-10 w-full aspect-[2480/3508] bg-[#F7F7F7] border border-black/10 overflow-hidden"
            >
              <object
                data={RESUME_VIEWER_URL}
                type="application/pdf"
                aria-label="Rahul Jha single-page resume PDF"
                className="block h-full w-full"
              >
                <div className="flex h-full w-full flex-col items-center justify-center bg-white px-6 text-center">
                  <div className="flex max-w-[340px] flex-col items-center gap-4">
                    <span className="inline-flex h-12 w-12 items-center justify-center border border-dashed border-black/30 text-black/70">
                      <RiFileTextLine size={28} aria-hidden="true" />
                    </span>
                    <p className="text-sm text-black/70">
                      Inline PDF preview isn&apos;t available in this browser.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-4">
                      <a
                        href={RESUME_URL}
                        download={RESUME_FILENAME}
                        className="inline-flex items-center gap-2 bg-black px-5 py-2.5 text-xs font-medium uppercase tracking-[0.04em] text-white hover:bg-black/85 transition-colors"
                      >
                        <RiDownloadLine size={14} aria-hidden="true" />
                        <span>Download PDF</span>
                      </a>
                      <a
                        href={RESUME_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.04em] text-black/65 hover:text-black border-b border-black/30 hover:border-black pb-0.5 transition-colors"
                      >
                        <span>Open PDF</span>
                        <RiArrowRightUpLine size={13} aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                </div>
              </object>
            </div>
          </div>
        </section>

        {/* Minimal architectural footer strip */}
        <footer className="mt-14 sm:mt-16 border-t border-black/12 pt-5 flex flex-wrap items-center justify-between gap-4 font-mono text-[11px] tracking-[0.04em] text-black/55">
          <Link
            href="/"
            data-sound="back"
            className="inline-flex items-center gap-1.5 hover:text-black transition-colors"
          >
            <RiArrowLeftLine size={13} aria-hidden="true" />
            <span>Back to portfolio</span>
          </Link>
          <span>© 2026 Rahul Jha</span>
        </footer>
      </div>
    </main>
  );
}
