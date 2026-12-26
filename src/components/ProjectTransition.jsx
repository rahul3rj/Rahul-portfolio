"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { PROJECTS } from "@/data/projects";
import { getLenisInstance, releaseActiveScrollLock } from "@/lib/scrollLock";

const HOLD_MS = 260;
const BANNER_CAP_MS = 600;
const FAILSAFE_MS = 3500;

let transitionActive = false;

export function isProjectTransitionActive() {
  return transitionActive;
}

export function triggerProjectTransition(project) {
  if (typeof window === "undefined" || !project?.id) return false;
  if (transitionActive) return true;
  window.dispatchEvent(
    new CustomEvent("project-transition-start", { detail: project })
  );
  return true;
}

function preloadBanner(src) {
  return new Promise((resolve) => {
    if (!src || typeof window === "undefined") {
      resolve();
      return;
    }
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

export default function ProjectTransition() {
  const router = useRouter();
  const pathname = usePathname();
  const [activeProject, setActiveProject] = useState(null);

  const overlayRef = useRef(null);
  const curtainPathRef = useRef(null);
  const pathnameRef = useRef(pathname);
  const routerRef = useRef(router);
  const tlRef = useRef(null);
  const timersRef = useRef({ hold: 0, bannerCap: 0, failsafe: 0 });
  const phaseRef = useRef({
    targetPath: "",
    covered: false,
    routeArrived: false,
    holdElapsed: false,
    bannerReady: false,
    exiting: false,
    runId: 0,
  });

  const clearTimers = () => {
    const timers = timersRef.current;
    if (timers.hold) window.clearTimeout(timers.hold);
    if (timers.bannerCap) window.clearTimeout(timers.bannerCap);
    if (timers.failsafe) window.clearTimeout(timers.failsafe);
    timers.hold = 0;
    timers.bannerCap = 0;
    timers.failsafe = 0;
  };

  useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);

  useEffect(() => {
    routerRef.current = router;
  }, [router]);

  const startExit = () => {
    const state = phaseRef.current;
    if (state.exiting) return;
    state.exiting = true;
    clearTimers();

    if (tlRef.current) {
      tlRef.current.kill();
      tlRef.current = null;
    }

    const overlay = overlayRef.current;
    const pathEl = curtainPathRef.current;
    if (!overlay || !pathEl) {
      transitionActive = false;
      window.dispatchEvent(new CustomEvent("project-transition-reveal"));
      const lenis = getLenisInstance();
      lenis?.resize();
      lenis?.unlock();
      ScrollTrigger.refresh();
      setActiveProject(null);
      return;
    }

    // Ensure the incoming page starts cleanly at top behind the solid obsidian curtain.
    window.scrollTo(0, 0);
    const lenis = getLenisInstance();
    lenis?.scrollTo(0, { immediate: true, force: true });

    pathEl.setAttribute("d", "M 0 0 L 100 0 L 100 100 Q 50 100 0 100 Z");

    const lockupEls = overlay.querySelectorAll(
      "[data-pt-meta], [data-pt-title], [data-pt-bar-wrap], [data-pt-sub]"
    );

    const curve = { bottomY: 100, bend: 0 };
    const updateExitPath = () => {
      if (!curtainPathRef.current) return;
      const ctrlY = curve.bottomY + curve.bend;
      curtainPathRef.current.setAttribute(
        "d",
        `M 0 0 L 100 0 L 100 ${curve.bottomY.toFixed(2)} Q 50 ${ctrlY.toFixed(2)} 0 ${curve.bottomY.toFixed(2)} Z`
      );
    };

    const exitTl = gsap.timeline({
      onComplete: () => {
        tlRef.current = null;
        clearTimers();
        state.targetPath = "";
        transitionActive = false;
        const activeLenis = getLenisInstance();
        activeLenis?.resize();
        activeLenis?.unlock();
        ScrollTrigger.refresh();
        setActiveProject(null);
      },
    });
    tlRef.current = exitTl;

    exitTl.to(
      lockupEls,
      { y: -14, opacity: 0, duration: 0.24, ease: "power2.in" },
      0
    );
    exitTl.to(
      curve,
      {
        bottomY: -8,
        duration: 0.78,
        ease: "expo.inOut",
        onUpdate: updateExitPath,
      },
      0.16
    );
    exitTl.to(
      curve,
      {
        bend: 36,
        duration: 0.3,
        ease: "power2.out",
        onUpdate: updateExitPath,
      },
      0.16
    );
    exitTl.to(
      curve,
      {
        bend: 0,
        duration: 0.48,
        ease: "elastic.out(1, 0.7)",
        onUpdate: updateExitPath,
      },
      0.46
    );
    exitTl.call(
      () => {
        transitionActive = false;
        window.dispatchEvent(new CustomEvent("project-transition-reveal"));
      },
      null,
      0.36
    );
  };

  const tryExitRef = useRef(() => {});
  const startExitRef = useRef(() => {});
  useEffect(() => {
    startExitRef.current = startExit;
    tryExitRef.current = () => {
      const state = phaseRef.current;
      if (
        !state.exiting &&
        state.covered &&
        state.routeArrived &&
        state.holdElapsed &&
        state.bannerReady
      ) {
        startExit();
      }
    };
  });

  // Listen for project transition events from Projects.jsx.
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    const onStart = (e) => {
      const project = e.detail;
      if (!project?.id || transitionActive) return;

      const targetPath = `/${project.id}`;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        routerRef.current.push(targetPath);
        return;
      }

      clearTimers();
      if (tlRef.current) {
        tlRef.current.kill();
        tlRef.current = null;
      }

      transitionActive = true;
      releaseActiveScrollLock();
      getLenisInstance()?.lock();

      const runId = phaseRef.current.runId + 1;
      phaseRef.current = {
        targetPath,
        covered: false,
        routeArrived: false,
        holdElapsed: false,
        bannerReady: false,
        exiting: false,
        runId,
      };

      preloadBanner(project.bannerImage).then(() => {
        if (phaseRef.current.runId !== runId) return;
        phaseRef.current.bannerReady = true;
        tryExitRef.current();
      });

      timersRef.current.failsafe = window.setTimeout(() => {
        if (phaseRef.current.runId !== runId || phaseRef.current.exiting) return;
        startExitRef.current();
      }, FAILSAFE_MS);

      setActiveProject(project);
    };

    window.addEventListener("project-transition-start", onStart);
    return () => {
      window.removeEventListener("project-transition-start", onStart);
      clearTimers();
      if (tlRef.current) {
        tlRef.current.kill();
        tlRef.current = null;
      }
      transitionActive = false;
    };
  }, []);

  // Detect arrival on the target /[project] route.
  useEffect(() => {
    const state = phaseRef.current;
    if (transitionActive && state.targetPath && pathname === state.targetPath) {
      state.routeArrived = true;
      tryExitRef.current();
    }
  }, [pathname]);

  // Phase 1: Curved obsidian curtain rises bottom -> top with project title lockup.
  useEffect(() => {
    if (!activeProject) return;
    const overlay = overlayRef.current;
    const pathEl = curtainPathRef.current;
    if (!overlay || !pathEl) return;

    const runId = phaseRef.current.runId;
    const metaEl = overlay.querySelector("[data-pt-meta]");
    const titleEl = overlay.querySelector("[data-pt-title]");
    const barEl = overlay.querySelector("[data-pt-bar]");
    const barWrapEl = overlay.querySelector("[data-pt-bar-wrap]");
    const subEl = overlay.querySelector("[data-pt-sub]");

    const curve = { topY: 108, bend: 0 };
    const updateEnterPath = () => {
      if (!curtainPathRef.current) return;
      const ctrlY = curve.topY - curve.bend;
      curtainPathRef.current.setAttribute(
        "d",
        `M 0 ${curve.topY.toFixed(2)} Q 50 ${ctrlY.toFixed(2)} 100 ${curve.topY.toFixed(2)} L 100 108 L 0 108 Z`
      );
    };

    updateEnterPath();
    gsap.set([metaEl, titleEl, barWrapEl, subEl].filter(Boolean), {
      opacity: 0,
      y: 16,
    });
    if (barEl) {
      gsap.set(barEl, { scaleX: 0, transformOrigin: "left center" });
    }

    const enterTl = gsap.timeline({
      onComplete: () => {
        if (phaseRef.current.runId !== runId || phaseRef.current.exiting) return;
        tlRef.current = null;
        phaseRef.current.covered = true;

        if (pathnameRef.current !== phaseRef.current.targetPath) {
          routerRef.current.push(phaseRef.current.targetPath);
        } else {
          phaseRef.current.routeArrived = true;
        }

        timersRef.current.hold = window.setTimeout(() => {
          if (phaseRef.current.runId !== runId) return;
          phaseRef.current.holdElapsed = true;
          tryExitRef.current();
        }, HOLD_MS);

        timersRef.current.bannerCap = window.setTimeout(() => {
          if (phaseRef.current.runId !== runId) return;
          phaseRef.current.bannerReady = true;
          tryExitRef.current();
        }, BANNER_CAP_MS);

        tryExitRef.current();
      },
    });
    tlRef.current = enterTl;

    enterTl.to(
      curve,
      {
        topY: -4,
        duration: 0.56,
        ease: "expo.inOut",
        onUpdate: updateEnterPath,
      },
      0
    );
    enterTl.to(
      curve,
      {
        bend: 26,
        duration: 0.24,
        ease: "power2.out",
        onUpdate: updateEnterPath,
      },
      0
    );
    enterTl.to(
      curve,
      {
        bend: 0,
        duration: 0.32,
        ease: "power3.inOut",
        onUpdate: updateEnterPath,
      },
      0.24
    );

    if (metaEl) {
      enterTl.to(
        metaEl,
        { opacity: 1, y: 0, duration: 0.3, ease: "power3.out" },
        0.22
      );
    }
    if (titleEl) {
      enterTl.to(
        titleEl,
        { opacity: 1, y: 0, duration: 0.38, ease: "power3.out" },
        0.26
      );
    }
    if (barWrapEl) {
      enterTl.to(
        barWrapEl,
        { opacity: 1, y: 0, duration: 0.24, ease: "power2.out" },
        0.28
      );
    }
    if (barEl) {
      enterTl.to(
        barEl,
        { scaleX: 1, duration: 0.44, ease: "power3.inOut" },
        0.28
      );
    }
    if (subEl) {
      enterTl.to(
        subEl,
        { opacity: 1, y: 0, duration: 0.3, ease: "power3.out" },
        0.34
      );
    }
  }, [activeProject]);

  if (!activeProject) return null;

  const projectIdx = Math.max(
    1,
    PROJECTS.findIndex((p) => p.id === activeProject.id) + 1
  );
  const indexText = `${String(projectIdx).padStart(2, "0")} / ${String(
    PROJECTS.length
  ).padStart(2, "0")}`;

  return (
    <div
      ref={overlayRef}
      aria-hidden="true"
      className="fixed inset-0 z-[95] overflow-hidden select-none pointer-events-auto"
    >
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <path
          ref={curtainPathRef}
          d="M 0 108 Q 50 108 100 108 L 100 108 L 0 108 Z"
          fill="#000000"
        />
      </svg>

      <div className="relative z-10 flex h-full w-full flex-col items-center justify-center px-6 text-center text-white">
        <div
          data-pt-meta
          className="inline-flex items-center gap-2.5 font-mono text-[10px] sm:text-[11px] tracking-[0.08em] text-white/60 uppercase"
        >
          <span className="block h-[5px] w-[5px] bg-[#518135] shrink-0" />
          <span>[ {indexText} ]</span>
          <span>OPENING PROJECT</span>
        </div>

        <h2
          data-pt-title
          className="mt-4 font-serif font-normal uppercase text-white text-4xl sm:text-6xl lg:text-7xl leading-[0.95] tracking-[0.02em] pr-[0.04em]"
        >
          {activeProject.title}
        </h2>

        <div
          data-pt-bar-wrap
          className="relative mt-5 h-px w-44 sm:w-56"
        >
          <span className="absolute inset-x-0 top-0 border-t border-dashed border-white/25" />
          <span
            data-pt-bar
            className="absolute left-0 top-0 h-px w-full bg-[#518135] origin-left"
          />
        </div>

        <p
          data-pt-sub
          className="mt-3 font-mono text-[10px] sm:text-[11px] tracking-[0.06em] text-white/45"
        >
          {activeProject.role} &middot; {activeProject.year}
        </p>
      </div>
    </div>
  );
}
