"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  getLenisInstance,
  releaseActiveScrollLock,
  setJumpTarget,
} from "@/lib/scrollLock";

const HERO_IMAGES = [
  { src: "/hero/layer3.webp", weight: 18 },
  { src: "/hero/layer1.png", weight: 34 },
  { src: "/about/vedioSection.png", weight: 24 },
  { src: "/hero/layer2.png", weight: 18 },
];

const NAV_ASSETS = [
  { src: "/Logo.svg", weight: 1.5 },
  { src: "/arrow.png", weight: 1.5 },
];

const FONTS_WEIGHT = 3;
const TOTAL_WEIGHT = 100;
const MIN_DURATION_MS = 1250;
const FAILSAFE_MS = 8000;

const MATRIX_ROWS = 3;
const MATRIX_COLS = 32;
const MOSS_PALETTE = ["#2D5226", "#518135", "#67914E"];
const INACTIVE_CELL_COLOR = "rgba(0,0,0,0.06)";

const SCROLL_KEYS = new Set([
  "ArrowUp",
  "ArrowDown",
  "PageUp",
  "PageDown",
  "Space",
  " ",
  "Home",
  "End",
]);

// Deterministic 3x32 pixel-green matrix so SSR and client hydration match identically.
const PIXEL_CELLS = Array.from(
  { length: MATRIX_ROWS * MATRIX_COLS },
  (_, idx) => {
    const row = Math.floor(idx / MATRIX_COLS);
    const col = idx % MATRIX_COLS;
    const hash = Math.abs(Math.sin((row + 1) * 12.9898 + (col + 1) * 78.233));
    const frac = hash - Math.floor(hash);
    const color =
      MOSS_PALETTE[
        (row * 5 + col * 3 + Math.floor(frac * 3)) % MOSS_PALETTE.length
      ];
    // Column progress frontier with subtle row-by-row organic dither offset.
    const threshold = Math.max(
      0,
      Math.min(1, col / (MATRIX_COLS - 1) + (frac - 0.5) * 0.09)
    );
    return { key: `${row}-${col}`, color, threshold };
  }
);

function preloadImage(src) {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.decoding = "async";

    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      resolve();
    };

    img.onerror = finish;
    img.onload = () => {
      if (typeof img.decode === "function") {
        img.decode().catch(() => {}).finally(finish);
      } else {
        finish();
      }
    };
    img.src = src;

    if (img.complete && img.naturalWidth > 0) {
      if (typeof img.decode === "function") {
        img.decode().catch(() => {}).finally(finish);
      } else {
        finish();
      }
    }
  });
}

function getStatusLabel(progress, isReady) {
  if (isReady) return "[ READY ]";
  if (progress < 0.36) return "[ LOADING LAYER / 01 ]";
  if (progress < 0.72) return "[ COMPOSITING HERO / 02 ]";
  return "[ DECODING ASSETS / 03 ]";
}

export default function PageLoader() {
  const [done, setDone] = useState(false);
  const overlayRef = useRef(null);
  const curtainPathRef = useRef(null);
  const countRef = useRef(null);
  const statusTextRef = useRef(null);
  const statusDotRef = useRef(null);
  const assetsCountRef = useRef(null);
  const cellRefs = useRef([]);

  useEffect(() => {
    if (done) return;

    const isReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (isReduced) {
      const raf = window.requestAnimationFrame(() => {
        setDone(true);
      });
      return () => window.cancelAnimationFrame(raf);
    }

    gsap.registerPlugin(ScrollTrigger);

    // Preserve any hash from client-side nav (e.g. /resume -> /#about); reloads on / already cleared it.
    const initialHash = window.location.hash
      ? window.location.hash.slice(1)
      : "";

    let disposed = false;
    let isExiting = false;
    let scrollUnlocked = false;
    let minTimeElapsed = false;
    let assetsCompleted = false;
    let loadedWeight = 0;
    let heroLoadedCount = 0;
    let displayProgress = 0;
    let lastShownCount = -1;
    let lastStatus = "";
    let exitTl = null;
    let tickerFn = null;
    const cellActiveState = new Uint8Array(PIXEL_CELLS.length);

    window.scrollTo(0, 0);
    releaseActiveScrollLock();
    const lenis = getLenisInstance();
    lenis?.lock();

    const prevent = (e) => {
      if (e.cancelable) e.preventDefault();
    };
    const preventKey = (e) => {
      if (SCROLL_KEYS.has(e.key) || SCROLL_KEYS.has(e.code)) {
        e.preventDefault();
      }
    };

    window.addEventListener("wheel", prevent, {
      passive: false,
      capture: true,
    });
    window.addEventListener("touchmove", prevent, {
      passive: false,
      capture: true,
    });
    window.addEventListener("keydown", preventKey, {
      passive: false,
      capture: true,
    });

    const releaseScroll = () => {
      if (scrollUnlocked) return;
      scrollUnlocked = true;
      window.removeEventListener("wheel", prevent, { capture: true });
      window.removeEventListener("touchmove", prevent, { capture: true });
      window.removeEventListener("keydown", preventKey, { capture: true });
      getLenisInstance()?.unlock();
    };

    const paintProgress = (p, isReady) => {
      const pct = Math.min(100, Math.round(p * 100));
      if (pct !== lastShownCount && countRef.current) {
        lastShownCount = pct;
        countRef.current.textContent = pct < 10 ? `0${pct}` : String(pct);
      }

      const status = getStatusLabel(p, isReady);
      if (status !== lastStatus && statusTextRef.current) {
        lastStatus = status;
        statusTextRef.current.textContent = status;
      }

      for (let i = 0; i < PIXEL_CELLS.length; i++) {
        const shouldBeActive = isReady || p >= PIXEL_CELLS[i].threshold ? 1 : 0;
        if (shouldBeActive !== cellActiveState[i]) {
          cellActiveState[i] = shouldBeActive;
          const cell = cellRefs.current[i];
          if (cell) {
            cell.style.backgroundColor = shouldBeActive
              ? PIXEL_CELLS[i].color
              : INACTIVE_CELL_COLOR;
          }
        }
      }
    };

    const updateHeroCounter = () => {
      if (assetsCountRef.current) {
        assetsCountRef.current.textContent = `[ ${heroLoadedCount} / ${HERO_IMAGES.length} ]`;
      }
    };

    const ctx = gsap.context(() => {
      const q = gsap.utils.selector(overlayRef.current);
      const expand = q("[data-loader-expand]");
      const hLines = q("[data-loader-h]");
      const content = q("[data-loader-content]");
      const hud = q("[data-loader-hud]");

      gsap.set(expand, { opacity: 0, width: "0%" });
      gsap.set(hLines, { opacity: 0 });
      gsap.set([...content, ...hud], { opacity: 0 });

      const enterTl = gsap.timeline();
      enterTl.to(
        expand,
        { opacity: 1, duration: 0.1, ease: "power1.out" },
        0.02
      );
      enterTl.to(
        expand,
        { width: "100%", duration: 0.48, ease: "power3.inOut" },
        0.02
      );
      enterTl.to(
        hLines,
        { opacity: 1, duration: 0.3, ease: "power2.out" },
        0.1
      );
      enterTl.to(
        [...content, ...hud],
        { opacity: 1, duration: 0.32, ease: "power2.out" },
        0.2
      );

      const triggerExit = () => {
        if (disposed || isExiting) return;
        isExiting = true;
        if (tickerFn) {
          gsap.ticker.remove(tickerFn);
          tickerFn = null;
        }
        heroLoadedCount = HERO_IMAGES.length;
        updateHeroCounter();
        paintProgress(1, true);
        if (statusDotRef.current) statusDotRef.current.style.opacity = "1";

        exitTl = gsap.timeline({
          onComplete: () => {
            if (disposed) return;
            const activeLenis = getLenisInstance();
            releaseScroll();

            if (initialHash) {
              const target = document.getElementById(initialHash);
              if (target) {
                setJumpTarget(initialHash, 1300);
                if (activeLenis) {
                  activeLenis.resize();
                  activeLenis.scrollTo(target, { duration: 1.15 });
                } else {
                  target.scrollIntoView();
                }
              }
            } else if (activeLenis) {
              activeLenis.resize();
              activeLenis.scrollTo(0, { immediate: true, force: true });
            } else {
              window.scrollTo(0, 0);
            }

            ScrollTrigger.refresh();
            setDone(true);
          },
        });

        // 1. Brief settled hold at 100% / [ READY ].
        exitTl.to(
          [...content, ...hud],
          { opacity: 0, y: -8, duration: 0.24, ease: "power2.in" },
          0.18
        );

        // 2. Collapse blueprint dashed frame right -> left.
        exitTl.to(
          expand,
          { width: "0%", duration: 0.32, ease: "power3.inOut" },
          0.3
        );
        exitTl.to(
          hLines,
          { opacity: 0, duration: 0.24, ease: "power2.in" },
          0.3
        );

        // 3. Elastic SVG curtain sweep upward: corners peel first while the center drags in a curved belly, then snaps back.
        const curve = { edgeY: 100, bend: 0 };
        const updateCurtainPath = () => {
          if (!curtainPathRef.current) return;
          const ctrlY = curve.edgeY + curve.bend;
          curtainPathRef.current.setAttribute(
            "d",
            `M 0 0 L 100 0 L 100 ${curve.edgeY.toFixed(2)} Q 50 ${ctrlY.toFixed(2)} 0 ${curve.edgeY.toFixed(2)} Z`
          );
        };

        exitTl.to(
          curve,
          {
            edgeY: -8,
            duration: 0.86,
            ease: "expo.inOut",
            onUpdate: updateCurtainPath,
          },
          0.48
        );
        exitTl.to(
          curve,
          {
            bend: 44,
            duration: 0.36,
            ease: "power2.out",
            onUpdate: updateCurtainPath,
          },
          0.48
        );
        exitTl.to(
          curve,
          {
            bend: 0,
            duration: 0.54,
            ease: "elastic.out(1, 0.65)",
            onUpdate: updateCurtainPath,
          },
          0.84
        );
      };

      const startTime = performance.now();
      const minTimer = window.setTimeout(() => {
        minTimeElapsed = true;
      }, MIN_DURATION_MS);

      const failsafeTimer = window.setTimeout(() => {
        assetsCompleted = true;
        minTimeElapsed = true;
        loadedWeight = TOTAL_WEIGHT;
        triggerExit();
      }, FAILSAFE_MS);

      const allTasks = [];

      HERO_IMAGES.forEach(({ src, weight }) => {
        const task = preloadImage(src).then(() => {
          if (disposed) return;
          loadedWeight += weight;
          heroLoadedCount += 1;
          updateHeroCounter();
        });
        allTasks.push(task);
      });

      NAV_ASSETS.forEach(({ src, weight }) => {
        const task = preloadImage(src).then(() => {
          if (disposed) return;
          loadedWeight += weight;
        });
        allTasks.push(task);
      });

      const fontsReady =
        document.fonts && document.fonts.ready
          ? document.fonts.ready.catch(() => {})
          : Promise.resolve();
      allTasks.push(
        fontsReady.then(() => {
          if (disposed) return;
          loadedWeight += FONTS_WEIGHT;
        })
      );

      Promise.allSettled(allTasks).then(() => {
        if (disposed) return;
        assetsCompleted = true;
        loadedWeight = TOTAL_WEIGHT;
      });

      tickerFn = (time, deltaMs) => {
        if (disposed || isExiting) return;
        const dt = Math.min(deltaMs / 1000, 0.05);
        const rawProgress = Math.min(1, loadedWeight / TOTAL_WEIGHT);
        const readyToExit = assetsCompleted && minTimeElapsed;
        const timeFloor = Math.min(
          0.9,
          ((performance.now() - startTime) / MIN_DURATION_MS) * 0.9
        );
        const target = readyToExit
          ? 1
          : Math.min(0.97, Math.max(rawProgress, timeFloor * 0.35 + rawProgress * 0.65));

        const lambda = readyToExit ? 12 : 7;
        displayProgress += (target - displayProgress) * (1 - Math.exp(-lambda * dt));
        if (readyToExit && displayProgress >= 0.996) {
          displayProgress = 1;
        }

        paintProgress(displayProgress, false);

        if (statusDotRef.current) {
          const pulse = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(time * 5.2));
          statusDotRef.current.style.opacity = pulse.toFixed(2);
        }

        if (readyToExit && displayProgress >= 0.998) {
          triggerExit();
        }
      };

      gsap.ticker.add(tickerFn);

      return () => {
        window.clearTimeout(minTimer);
        window.clearTimeout(failsafeTimer);
      };
    }, overlayRef);

    return () => {
      disposed = true;
      if (tickerFn) {
        gsap.ticker.remove(tickerFn);
        tickerFn = null;
      }
      exitTl?.kill();
      exitTl = null;
      releaseScroll();
      ctx.revert();
    };
  }, [done]);

  if (done) return null;

  return (
    <div
      ref={overlayRef}
      role="status"
      aria-busy="true"
      aria-live="polite"
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden text-black select-none motion-reduce:hidden"
    >
      <span className="sr-only">Loading portfolio</span>

      {/* Full-viewport white elastic SVG curtain — morphs curved bottom edge upward on exit */}
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full block"
      >
        <path
          ref={curtainPathRef}
          d="M 0 0 L 100 0 L 100 100 Q 50 100 0 100 Z"
          fill="#FFFFFF"
        />
      </svg>

      {/* 4-corner architectural HUD aligned to Navbar / Footer spacing */}
      <div
        data-loader-hud
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 z-10 px-6 md:px-10 lg:px-12 py-6"
      >
        <Image
          src="/Logo.svg"
          alt=""
          width={23}
          height={54}
          loading="eager"
          className="h-8 w-auto sm:h-9 invert"
        />
      </div>

      <div
        data-loader-hud
        aria-hidden="true"
        className="pointer-events-none absolute top-0 right-0 z-10 px-6 md:px-10 lg:px-12 py-6 flex items-center gap-2.5"
      >
        <span
          ref={statusDotRef}
          className="block h-[5px] w-[5px] bg-[#518135] shrink-0"
        />
        <span
          ref={statusTextRef}
          className="font-mono text-[10px] sm:text-[11px] tracking-[0.06em] text-black/65 uppercase whitespace-nowrap"
        >
          [ LOADING LAYER / 01 ]
        </span>
      </div>

      <span
        data-loader-hud
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 z-10 px-6 md:px-10 lg:px-12 pb-7 sm:pb-8 font-mono text-[10px] sm:text-[11px] tracking-[0.06em] text-black/40 uppercase"
      >
        RAHUL JHA — PORTFOLIO
      </span>

      <span
        data-loader-hud
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 right-0 z-10 px-6 md:px-10 lg:px-12 pb-7 sm:pb-8 font-mono text-[10px] sm:text-[11px] tracking-[0.06em] text-black/45"
      >
        [ 2026 ]
      </span>

      {/* Center blueprint viewfinder + deterministic green pixel matrix */}
      <div className="relative z-20 w-[min(88vw,440px)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10"
        >
          <span
            data-loader-h
            className="absolute top-0 -left-[100vw] -right-[100vw] border-t border-dashed border-black/[0.12]"
          />
          <span
            data-loader-h
            className="absolute bottom-0 -left-[100vw] -right-[100vw] border-b border-dashed border-black/[0.12]"
          />

          <div
            data-loader-expand
            className="absolute inset-y-0 left-0 w-full"
          >
            <span className="absolute inset-0 bg-[#FBFDF9]" />
            <span className="absolute left-0 -top-[100vh] -bottom-[100vh] border-l border-dashed border-black/[0.12]" />
            <span className="absolute right-0 -top-[100vh] -bottom-[100vh] border-r border-dashed border-black/[0.12]" />
            <span className="absolute inset-0 border border-dashed border-black/45" />
            <span className="absolute -top-[5px] -left-[5px] h-[5px] w-[5px] bg-black" />
            <span className="absolute -top-[5px] -right-[5px] h-[5px] w-[5px] bg-black" />
            <span className="absolute -bottom-[5px] -left-[5px] h-[5px] w-[5px] bg-black" />
            <span className="absolute -bottom-[5px] -right-[5px] h-[5px] w-[5px] bg-black" />
          </div>
        </div>

        <div
          data-loader-content
          className="relative z-20 px-6 py-6 sm:px-8 sm:py-7"
        >
          <div className="flex items-end justify-between gap-4">
            <div className="leading-none">
              <span className="font-sans font-medium text-xl sm:text-2xl tracking-[-0.03em] text-black">
                Rahul{" "}
              </span>
              <span className="font-serif font-normal text-xl sm:text-2xl pr-[0.04em] tracking-[-0.02em] text-black">
                Jha<span className="text-[#518135]">.</span>
              </span>
            </div>

            <div className="flex items-baseline gap-1 tabular-nums leading-none">
              <span
                ref={countRef}
                className="font-sans font-light text-5xl sm:text-6xl leading-none tracking-[-0.04em] text-black"
              >
                00
              </span>
              <span className="font-mono text-xs text-[#518135]">%</span>
            </div>
          </div>

          {/* 3 x 32 deterministic green-pixel frontier matrix */}
          <div
            aria-hidden="true"
            className="mt-7 grid grid-cols-[repeat(32,minmax(0,1fr))] gap-[2px]"
          >
            {PIXEL_CELLS.map((cell, idx) => (
              <span
                key={cell.key}
                ref={(el) => {
                  cellRefs.current[idx] = el;
                }}
                style={{ backgroundColor: INACTIVE_CELL_COLOR }}
                className="block aspect-square w-full"
              />
            ))}
          </div>

          <div className="mt-4 flex items-center justify-between gap-3">
            <span className="text-[11px] text-black/45">
              Quiet creator — motion, detail &amp; softness.
            </span>
            <span
              ref={assetsCountRef}
              className="font-mono text-[10px] tracking-[0.06em] text-black/55 shrink-0 whitespace-nowrap"
            >
              [ 0 / {HERO_IMAGES.length} ]
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
