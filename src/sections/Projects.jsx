"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  IconBrandChrome,
  IconBrandCss3,
  IconBrandHtml5,
  IconBrandJavascript,
  IconBrandMongodb,
  IconBrandNextjs,
  IconBrandNodejs,
  IconBrandPrisma,
  IconBrandReact,
  IconBrandRust,
  IconBrandStripe,
  IconBrandTailwind,
  IconBrandTypescript,
  IconWorldPin,
} from "@tabler/icons-react";
import { PROJECTS } from "@/data/projects";
import { triggerProjectTransition } from "@/components/ProjectTransition";
import { getJumpTarget, lockScrollToSection } from "@/lib/scrollLock";

// Module-level guard so Projects entrance plays once per page load (resets only on full reload).
let hasCompletedProjectsEntrance = false;

function getRowParts(rowEl) {
  return {
    bgEl: rowEl.querySelector("[data-row-bg]"),
    collapsedEl: rowEl.querySelector("[data-row-collapsed]"),
    btnEl: rowEl.querySelector("[data-row-btn]"),
    expandedEl: rowEl.querySelector("[data-row-expanded]"),
    titleEl: rowEl.querySelector("[data-reveal-title]"),
    metaEl: rowEl.querySelector("[data-reveal-meta]"),
    bodyEls: rowEl.querySelectorAll("[data-reveal-body]"),
    iconsEl: rowEl.querySelector("[data-reveal-icons]"),
    imageEl: rowEl.querySelector("[data-reveal-image]"),
  };
}

const PROJECT_TECH_ICONS = {
  react: { title: "React", Icon: IconBrandReact },
  googlechrome: { title: "Chrome Extension APIs", Icon: IconBrandChrome },
  tailwindcss: { title: "Tailwind CSS", Icon: IconBrandTailwind },
  gsap: { title: "GSAP", text: "GSAP" },
  nodedotjs: { title: "Node.js", Icon: IconBrandNodejs },
  maplibre: { title: "MapLibre GL", Icon: IconWorldPin },
  mongodb: { title: "MongoDB", Icon: IconBrandMongodb },
  nextdotjs: { title: "Next.js", Icon: IconBrandNextjs },
  typescript: { title: "TypeScript", Icon: IconBrandTypescript },
  prisma: { title: "Prisma", Icon: IconBrandPrisma },
  stripe: { title: "Stripe", Icon: IconBrandStripe },
  rust: { title: "Rust", Icon: IconBrandRust },
  html5: { title: "HTML5", Icon: IconBrandHtml5 },
  css: { title: "CSS3", Icon: IconBrandCss3 },
  javascript: { title: "JavaScript", Icon: IconBrandJavascript },
};

function TechIcons({ icons = [], ariaLabel, vertical = false }) {
  return (
    <div
      className={`flex items-center ${vertical ? "flex-col gap-3.5" : "flex-row gap-3.5"}`}
      aria-label={ariaLabel}
    >
      {icons.map((slug) => {
        const entry = PROJECT_TECH_ICONS[slug];
        if (!entry) return null;
        if (entry.text) {
          return (
            <span
              key={slug}
              title={entry.title}
              className="inline-flex h-[18px] shrink-0 items-center justify-center"
            >
              <span
                aria-hidden="true"
                className="font-sans font-bold text-[8.5px] leading-none tracking-[-0.04em] select-none"
              >
                {entry.text}
              </span>
            </span>
          );
        }
        const { Icon } = entry;
        return (
          <span
            key={slug}
            title={entry.title}
            className="inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center"
          >
            <Icon size={18} stroke={1.75} aria-hidden="true" />
          </span>
        );
      })}
    </div>
  );
}

function ProjectBoxGuides({
  group,
  showTopHorizontal = true,
  showBottomHorizontal = true,
}) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-20 motion-reduce:hidden"
    >
      {showTopHorizontal && (
        <span
          data-proj-h={group}
          className="absolute top-0 -left-[100vw] -right-[100vw] border-t border-dashed border-black/[0.12]"
        />
      )}
      {showBottomHorizontal && (
        <span
          data-proj-h={group}
          className="absolute bottom-0 -left-[100vw] -right-[100vw] border-b border-dashed border-black/[0.12]"
        />
      )}

      {/* Expanding wrapper drags right edge, right corner dots, and right vertical shadow line left -> right */}
      <div
        data-proj-expand={group}
        className="absolute inset-y-0 left-0 w-full"
      >
        <span className="absolute left-0 -top-[100vh] -bottom-[100vh] border-l border-dashed border-black/[0.12]" />
        <span className="absolute right-0 -top-[100vh] -bottom-[100vh] border-r border-dashed border-black/[0.12]" />
        <span className="absolute inset-0 border border-dashed border-black/55" />
        <span className="absolute -top-[2.5px] -left-[2.5px] h-[5px] w-[5px] bg-black" />
        <span className="absolute -top-[2.5px] -right-[2.5px] h-[5px] w-[5px] bg-black" />
        <span className="absolute -bottom-[2.5px] -left-[2.5px] h-[5px] w-[5px] bg-black" />
        <span className="absolute -bottom-[2.5px] -right-[2.5px] h-[5px] w-[5px] bg-black" />
      </div>
    </div>
  );
}

function ProjectRow({
  project,
  defaultActive,
  rowRef,
  onMouseEnter,
  onActivate,
  onOpen,
  onNavigate,
}) {
  return (
    <div
      ref={rowRef}
      data-sound-hover-group
      onMouseEnter={onMouseEnter}
      className="relative overflow-hidden"
    >
      {/* Left-to-right pure black curtain sweep */}
      <div
        data-row-bg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 bg-black origin-left"
      />

      {/* Collapsed white row (kept in normal flow so SSR measures exact collapsed height) */}
      <div data-row-collapsed className="relative z-10">
        <button
          data-row-btn
          type="button"
          aria-expanded={defaultActive}
          onClick={onOpen}
          onFocus={onActivate}
          className="w-full text-left bg-transparent border-b border-black/15 px-4 sm:px-6 py-5 lg:py-6 cursor-pointer focus-visible:outline-2 focus-visible:outline-black focus-visible:outline-offset-[-2px]"
        >
          <div className="grid grid-cols-1 md:grid-cols-[minmax(0,36%)_1fr_auto] items-center gap-3 md:gap-6">
            <div>
              <h3 className="font-sans font-normal text-3xl lg:text-[36px] leading-none tracking-[-0.01em] text-black">
                {project.title}
              </h3>
              <div className="mt-2 flex items-center gap-12 sm:gap-20">
                <span className="text-xs text-black/45">{project.role}</span>
                <span className="font-mono text-[11px] tracking-[0.06em] text-black/45">
                  [ {project.year} ]
                </span>
              </div>
            </div>

            <p className="text-xs sm:text-[13px] text-black/75 font-normal">
              {project.summary}
            </p>

            <div className="text-black justify-self-start md:justify-self-end">
              <TechIcons
                icons={project.icons}
                ariaLabel={project.iconsLabel}
              />
            </div>
          </div>
        </button>
      </div>

      {/* Expanded dark showcase card */}
      <div data-row-expanded className="absolute inset-x-0 top-0 z-20">
        <Link
          href={`/${project.id}`}
          onClick={onNavigate}
          aria-label={`View ${project.title} project details`}
          className="block cursor-pointer focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-[-2px]"
        >
        <article className="relative text-white grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_auto_auto] items-stretch">
          {/* Left content column */}
          <div className="px-6 py-6 sm:px-8 sm:py-7 lg:px-9 lg:py-7 flex flex-col justify-between gap-8 lg:gap-12">
            <div>
              <h2
                data-reveal-title
                className="font-serif font-normal text-4xl sm:text-5xl lg:text-[52px] leading-[0.95] tracking-[0.02em] text-white"
              >
                {project.title}
              </h2>
              <div
                data-reveal-meta
                className="mt-2 flex items-center gap-12 sm:gap-20"
              >
                <span className="text-xs text-white/45">{project.role}</span>
                <span className="font-mono text-[11px] tracking-[0.06em] text-white/45">
                  [ {project.year} ]
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,220px)_1fr] gap-5 lg:gap-8 items-end">
              <p
                data-reveal-body
                className="sm:text-right text-[11px] sm:text-xs leading-[1.45] text-white/75"
              >
                {project.quote}
              </p>
              <dl
                data-reveal-body
                className="grid grid-cols-[58px_1fr] gap-x-3 gap-y-0.5 text-[11px] sm:text-xs leading-[1.45]"
              >
                <dt className="font-semibold text-white">Stack</dt>
                <dd className="text-white/75">{project.stack}</dd>
                <dt className="font-semibold text-white">Tools</dt>
                <dd className="text-white/75">{project.tools}</dd>
                <dt className="font-semibold text-white">Platform</dt>
                <dd className="text-white/75">{project.platform}</dd>
              </dl>
            </div>
          </div>

          {/* Middle vertical tech stack icons */}
          <div className="hidden lg:flex flex-col items-center justify-end pb-4 pr-3 text-white">
            <div data-reveal-icons>
              <TechIcons
                icons={project.icons}
                ariaLabel={project.iconsLabel}
                vertical
              />
            </div>
          </div>

          {/* Right preview image */}
          <div className="p-2.5 lg:pl-0 self-center">
            <div
              data-reveal-image
              style={{
                aspectRatio: `${project.imageWidth} / ${project.imageHeight}`,
              }}
              className="relative w-full lg:w-auto lg:h-[clamp(210px,19vw,285px)] overflow-hidden rounded-[14px] bg-black"
            >
              <Image
                src={project.image}
                alt={`${project.title} preview`}
                width={project.imageWidth}
                height={project.imageHeight}
                unoptimized
                className="block w-full h-auto lg:h-full lg:w-auto"
              />
            </div>
          </div>
        </article>
        </Link>
      </div>
    </div>
  );
}

export default function Projects() {
  const router = useRouter();
  const routerRef = useRef(router);
  const sectionRef = useRef(null);
  const scaleBoxRef = useRef(null);
  const scaleStageRef = useRef(null);
  const listWrapRef = useRef(null);
  const dotsFrameRef = useRef(null);
  const rowRefs = useRef([]);
  const activeIdxRef = useRef(0);
  const heightsRef = useRef({ collapsedHeights: [], expandedHeights: [] });
  const dirtyRowsRef = useRef(new Set([0]));
  const pointerRef = useRef({ y: 0, t: 0, speed: 0 });
  const switchTlRef = useRef(null);
  const hoverTimerRef = useRef(null);
  const entranceReadyRef = useRef(hasCompletedProjectsEntrance);
  const isReducedRef = useRef(false);
  const activateRowRef = useRef(null);

  useEffect(() => {
    routerRef.current = router;
  }, [router]);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    let isUnmounted = false;
    const sectionEl = sectionRef.current;
    const scaleBoxEl = scaleBoxRef.current;
    const scaleStageEl = scaleStageRef.current;

    const isReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    isReducedRef.current = isReduced;

    const clearScaleStyles = () => {
      if (scaleStageEl) {
        scaleStageEl.style.width = "";
        scaleStageEl.style.transform = "";
        scaleStageEl.style.transformOrigin = "";
      }
      if (scaleBoxEl) {
        scaleBoxEl.style.height = "";
      }
      if (sectionEl) {
        sectionEl.style.paddingTop = "";
        sectionEl.style.paddingBottom = "";
      }
    };

    const computeMaxNaturalHeight = ({ collapsedHeights, expandedHeights }) => {
      const eyebrowH = listWrapRef.current ? listWrapRef.current.offsetTop : 0;
      const totalCollapsed = collapsedHeights.reduce((sum, h) => sum + h, 0);
      let maxRowsH = 0;
      for (let i = 0; i < collapsedHeights.length; i++) {
        const candidate =
          totalCollapsed - collapsedHeights[i] + expandedHeights[i];
        if (candidate > maxRowsH) maxRowsH = candidate;
      }
      return eyebrowH + maxRowsH;
    };

    const measureHeights = () => {
      const rows = rowRefs.current;
      const collapsedHeights = [];
      const expandedHeights = [];
      for (let i = 0; i < rows.length; i++) {
        const rowEl = rows[i];
        if (!rowEl) {
          collapsedHeights.push(0);
          expandedHeights.push(0);
          continue;
        }
        const { collapsedEl, expandedEl } = getRowParts(rowEl);
        collapsedHeights.push(collapsedEl ? collapsedEl.offsetHeight : 0);
        expandedHeights.push(expandedEl ? expandedEl.offsetHeight : 0);
      }
      return { collapsedHeights, expandedHeights };
    };

    const applyImmediateLayout = (targetIdx) => {
      clearScaleStyles();

      const rows = rowRefs.current;
      let measured = measureHeights();

      if (
        window.innerWidth >= 1024 &&
        scaleStageEl &&
        scaleBoxEl &&
        sectionEl
      ) {
        const vh = window.innerHeight;
        const MIN_TOP = 86;
        const MIN_BOT = 40;
        const MIN_PAD = MIN_TOP + MIN_BOT;
        const DEFAULT_PAD = 256;
        let maxNaturalH = computeMaxNaturalHeight(measured);

        if (maxNaturalH + DEFAULT_PAD <= vh) {
          // Tall desktop viewport: leave original 1x spacing and styles untouched.
        } else if (maxNaturalH + MIN_PAD <= vh) {
          // Standard desktop viewport: keep native 1x scale with balanced vertical padding.
          const extra = vh - maxNaturalH;
          sectionEl.style.paddingTop = `${Math.max(MIN_TOP, Math.round(extra * 0.54))}px`;
          sectionEl.style.paddingBottom = `${Math.max(MIN_BOT, Math.round(extra * 0.46))}px`;
        } else {
          // Laptop viewport: uniformly scale content with width compensation so all rows fit.
          let s = Math.max(0.62, Math.min(1, (vh - MIN_PAD) / maxNaturalH));
          scaleStageEl.style.width = `${(100 / s).toFixed(4)}%`;
          measured = measureHeights();
          maxNaturalH = computeMaxNaturalHeight(measured);
          const refined = Math.max(
            0.62,
            Math.min(1, (vh - MIN_PAD) / maxNaturalH)
          );
          if (Math.abs(refined - s) > 0.002) {
            s = refined;
            scaleStageEl.style.width = `${(100 / s).toFixed(4)}%`;
            measured = measureHeights();
            maxNaturalH = computeMaxNaturalHeight(measured);
          }
          scaleStageEl.style.transform = `scale(${s.toFixed(4)})`;
          scaleStageEl.style.transformOrigin = "top left";
          scaleBoxEl.style.height = `${Math.ceil(maxNaturalH * s)}px`;
          sectionEl.style.paddingTop = `${MIN_TOP}px`;
          sectionEl.style.paddingBottom = `${MIN_BOT}px`;
        }
      }

      heightsRef.current = measured;
      const { collapsedHeights, expandedHeights } = measured;
      let targetTop = 0;

      for (let i = 0; i < targetIdx; i++) {
        targetTop += collapsedHeights[i];
      }

      for (let i = 0; i < rows.length; i++) {
        const rowEl = rows[i];
        if (!rowEl) continue;
        const {
          bgEl,
          collapsedEl,
          btnEl,
          expandedEl,
          titleEl,
          metaEl,
          bodyEls,
          iconsEl,
          imageEl,
        } = getRowParts(rowEl);
        const active = i === targetIdx;

        if (btnEl) btnEl.setAttribute("aria-expanded", active ? "true" : "false");

        gsap.set(rowEl, {
          height: active ? expandedHeights[i] : collapsedHeights[i],
        });
        gsap.set(bgEl, {
          scaleX: active ? 1 : 0,
          transformOrigin: "left center",
          force3D: false,
        });
        gsap.set(collapsedEl, {
          opacity: active ? 0 : 1,
          pointerEvents: active ? "none" : "auto",
        });
        gsap.set(expandedEl, {
          opacity: active ? 1 : 0,
          pointerEvents: active ? "auto" : "none",
        });

        if (active) {
          const revealEls = [
            titleEl,
            metaEl,
            ...bodyEls,
            iconsEl,
            imageEl,
          ].filter(Boolean);
          gsap.set(revealEls, {
            clearProps: "transform,opacity",
          });
        }
      }

      dirtyRowsRef.current = new Set([targetIdx]);

      if (dotsFrameRef.current) {
        gsap.set(dotsFrameRef.current, {
          y: targetTop,
          height: expandedHeights[targetIdx],
          force3D: false,
        });
      }
    };

    const activateRow = (nextIdx) => {
      if (hoverTimerRef.current) {
        window.clearTimeout(hoverTimerRef.current);
        hoverTimerRef.current = null;
      }
      if (nextIdx === activeIdxRef.current || !entranceReadyRef.current) return;

      const nextProject = PROJECTS[nextIdx];
      if (nextProject) {
        routerRef.current.prefetch(`/${nextProject.id}`);
      }

      const prevIdx = activeIdxRef.current;
      dirtyRowsRef.current.add(prevIdx);
      dirtyRowsRef.current.add(nextIdx);
      activeIdxRef.current = nextIdx;

      if (isReducedRef.current) {
        applyImmediateLayout(nextIdx);
        return;
      }

      const wasAnimating = Boolean(
        switchTlRef.current && switchTlRef.current.isActive()
      );
      if (switchTlRef.current) {
        switchTlRef.current.kill();
        switchTlRef.current = null;
      }

      const k = wasAnimating ? 0.85 : 1;
      const rows = rowRefs.current;
      if (heightsRef.current.collapsedHeights.length === 0) {
        heightsRef.current = measureHeights();
      }
      const { collapsedHeights, expandedHeights } = heightsRef.current;
      let targetTop = 0;
      for (let i = 0; i < nextIdx; i++) {
        targetTop += collapsedHeights[i];
      }
      const targetHeight = expandedHeights[nextIdx];

      const tl = gsap.timeline({
        defaults: { overwrite: "auto" },
        onComplete: () => {
          dirtyRowsRef.current = new Set([nextIdx]);
          switchTlRef.current = null;
        },
      });
      switchTlRef.current = tl;

      // Only collapse dirty inactive rows (usually just the previously active row) with matching easing/duration.
      dirtyRowsRef.current.forEach((i) => {
        if (i === nextIdx) return;
        const rowEl = rows[i];
        if (!rowEl) return;
        const { bgEl, collapsedEl, btnEl, expandedEl } = getRowParts(rowEl);
        if (btnEl) btnEl.setAttribute("aria-expanded", "false");

        tl.to(
          rowEl,
          {
            height: collapsedHeights[i],
            duration: 0.58 * k,
            ease: "power4.out",
          },
          0
        );
        if (Number(gsap.getProperty(bgEl, "scaleX")) > 0.05) {
          tl.set(bgEl, { transformOrigin: "right center" }, 0);
        }
        tl.to(
          bgEl,
          {
            scaleX: 0,
            duration: 0.42 * k,
            ease: "power3.out",
            force3D: false,
          },
          0
        );
        tl.set(expandedEl, { pointerEvents: "none" }, 0);
        tl.to(
          expandedEl,
          { opacity: 0, duration: 0.2 * k, ease: "power2.out" },
          0
        );
        tl.set(collapsedEl, { pointerEvents: "auto" }, 0.12 * k);
        tl.to(
          collapsedEl,
          { opacity: 1, duration: 0.34 * k, ease: "power2.out" },
          0.12 * k
        );
      });

      // Shared 4 outer black corner dots glide smoothly to target row.
      if (dotsFrameRef.current) {
        tl.to(
          dotsFrameRef.current,
          {
            y: targetTop,
            height: targetHeight,
            duration: 0.58 * k,
            ease: "power4.out",
            force3D: false,
          },
          0
        );
      }

      // Target row opens, black sweeps smoothly left -> right, content rises & fades bottom -> top.
      const targetRowEl = rows[nextIdx];
      if (targetRowEl) {
        const {
          bgEl: targetBg,
          collapsedEl: targetCollapsed,
          btnEl: targetBtn,
          expandedEl: targetExpanded,
          titleEl,
          metaEl,
          bodyEls,
          iconsEl,
          imageEl,
        } = getRowParts(targetRowEl);
        if (targetBtn) targetBtn.setAttribute("aria-expanded", "true");

        tl.to(
          targetRowEl,
          {
            height: targetHeight,
            duration: 0.58 * k,
            ease: "power4.out",
          },
          0
        );
        tl.set(targetCollapsed, { pointerEvents: "none" }, 0);
        tl.to(
          targetCollapsed,
          { opacity: 0, duration: 0.18 * k, ease: "power2.out" },
          0
        );

        const currentScaleX = Number(gsap.getProperty(targetBg, "scaleX")) || 0;
        if (currentScaleX < 0.05) {
          tl.set(targetBg, { transformOrigin: "left center" }, 0.05 * k);
        }
        tl.to(
          targetBg,
          {
            scaleX: 1,
            duration: 0.56 * k,
            ease: "power4.out",
            force3D: false,
          },
          0.06 * k
        );

        tl.set(targetExpanded, { opacity: 1, pointerEvents: "auto" }, 0.12 * k);

        if (titleEl) {
          tl.fromTo(
            titleEl,
            { y: 18, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.58 * k,
              ease: "power4.out",
              force3D: false,
              clearProps: "transform,opacity",
            },
            0.14 * k
          );
        }
        if (imageEl) {
          tl.fromTo(
            imageEl,
            { y: 18, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.56 * k,
              ease: "power4.out",
              force3D: false,
              clearProps: "transform,opacity",
            },
            0.36 * k
          );
        }
        if (metaEl) {
          tl.fromTo(
            metaEl,
            { y: 12, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.48 * k,
              ease: "power4.out",
              force3D: false,
              clearProps: "transform,opacity",
            },
            0.18 * k
          );
        }
        if (bodyEls.length > 0) {
          tl.fromTo(
            bodyEls,
            { y: 14, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.52 * k,
              stagger: 0.045 * k,
              ease: "power4.out",
              force3D: false,
              clearProps: "transform,opacity",
            },
            0.21 * k
          );
        }
        if (iconsEl) {
          tl.fromTo(
            iconsEl,
            { y: 10, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.46 * k,
              ease: "power4.out",
              force3D: false,
              clearProps: "transform,opacity",
            },
            0.3 * k
          );
        }
      }
    };

    activateRowRef.current = activateRow;

    const onResize = () => {
      if (switchTlRef.current) {
        switchTlRef.current.kill();
        switchTlRef.current = null;
      }
      applyImmediateLayout(activeIdxRef.current);
      ScrollTrigger.refresh();
    };

    window.addEventListener("resize", onResize);

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (isUnmounted) return;
        if (switchTlRef.current && switchTlRef.current.isActive()) return;
        applyImmediateLayout(activeIdxRef.current);
        ScrollTrigger.refresh();
      });
    }

    const ctx = gsap.context(() => {
      applyImmediateLayout(activeIdxRef.current);

      if (isReduced) {
        entranceReadyRef.current = true;
        return;
      }

      const q = gsap.utils.selector(sectionRef.current);
      const featExpand = q('[data-proj-expand="featured"]');
      const featTint = q('[data-proj-tint="featured"]');
      const featH = q('[data-proj-h="featured"]');
      const featCard = q("[data-proj-featured-card]");

      const listExpand = q('[data-proj-expand="list"]');
      const listTint = q('[data-proj-tint="list"]');
      const listH = q('[data-proj-h="list"]');
      const listRows = q("[data-proj-row]");

      const eyebrow = q("[data-proj-eyebrow]");
      const indexBadge = q("[data-proj-index]");

      const allWireframeLeaves = q(
        "[data-proj-expand], [data-proj-tint], [data-proj-h]"
      );

      let projectsPlayed = hasCompletedProjectsEntrance;
      let projectsTl = null;
      let releaseScrollLock = null;

      if (hasCompletedProjectsEntrance) {
        entranceReadyRef.current = true;
        gsap.set(allWireframeLeaves, { opacity: 0, display: "none" });
      } else {
        // Initial hidden states (no x/y/scale on text, icons, or cards so ClearType & PNG stay crisp).
        gsap.set(
          [
            ...featCard,
            dotsFrameRef.current,
            ...listRows,
            ...featH,
            ...listH,
          ],
          { opacity: 0 }
        );
        gsap.set([...featExpand, ...featTint, ...listExpand, ...listTint], {
          opacity: 0,
          width: "0%",
        });
        gsap.set(eyebrow, { opacity: 0, clipPath: "inset(0 100% 0 0)" });
        gsap.set(indexBadge, { opacity: 0, clipPath: "inset(0 0 100% 0)" });

        // Autonomous time-based Projects entrance timeline (plays once on entry, not scroll-scrubbed).
        projectsTl = gsap.timeline({
          paused: true,
          onComplete: () => {
            hasCompletedProjectsEntrance = true;
            entranceReadyRef.current = true;
            releaseScrollLock?.();
            releaseScrollLock = null;
          },
        });

        // 1. Featured project dotted box expands left -> right first.
        projectsTl.to(
          [...featExpand, ...featTint],
          { opacity: 1, duration: 0.12, ease: "power1.out" },
          0.05
        );
        projectsTl.to(
          [...featExpand, ...featTint],
          { width: "100%", duration: 0.6, ease: "power3.inOut" },
          0.05
        );
        projectsTl.to(
          featH,
          { opacity: 1, duration: 0.35, ease: "power2.out" },
          0.15
        );

        // 2. Project list dotted box starts expanding left -> right alongside it.
        projectsTl.to(
          [...listExpand, ...listTint],
          { opacity: 1, duration: 0.12, ease: "power1.out" },
          0.2
        );
        projectsTl.to(
          [...listExpand, ...listTint],
          { width: "100%", duration: 0.58, ease: "power3.inOut" },
          0.2
        );
        projectsTl.to(
          listH,
          { opacity: 1, duration: 0.35, ease: "power2.out" },
          0.3
        );

        // 3. Eyebrow, index badge, and project rows reveal cleanly in place.
        projectsTl.to(
          eyebrow,
          {
            opacity: 1,
            clipPath: "inset(0 0% 0 0)",
            duration: 0.3,
            ease: "power2.out",
            clearProps: "clipPath,opacity",
          },
          0.72
        );
        projectsTl.to(
          indexBadge,
          {
            opacity: 1,
            clipPath: "inset(0 0 0% 0)",
            duration: 0.28,
            ease: "power2.out",
            clearProps: "clipPath,opacity",
          },
          0.78
        );
        projectsTl.to(
          listRows,
          {
            opacity: 1,
            duration: 0.34,
            stagger: 0.1,
            ease: "power2.out",
            clearProps: "opacity",
          },
          0.82
        );

        // 4. Brief architectural hold, then fade featured card + corner dots in as all wireframe leaves dissolve.
        projectsTl.to(
          [...featCard, dotsFrameRef.current],
          {
            opacity: 1,
            duration: 0.44,
            ease: "power2.out",
            clearProps: "opacity",
          },
          1.78
        );
        projectsTl.to(
          allWireframeLeaves,
          { opacity: 0, duration: 0.34, ease: "power2.out" },
          1.78
        );
        projectsTl.set(allWireframeLeaves, { display: "none" }, 2.14);
      }

      // Curve bottom corners from 0px -> 28px into Gallery, matching Hero -> About sheet corners.
      gsap.fromTo(
        sectionRef.current,
        {
          borderBottomLeftRadius: 0,
          borderBottomRightRadius: 0,
        },
        {
          borderBottomLeftRadius: 28,
          borderBottomRightRadius: 28,
          ease: "power2.out",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "bottom bottom",
            end: "bottom 82%",
            scrub: true,
            invalidateOnRefresh: true,
          },
        }
      );

      const startEntrance = () => {
        if (projectsPlayed || !projectsTl) return;
        const jump = getJumpTarget();
        if (jump && jump !== "projects") {
          return;
        }
        projectsPlayed = true;
        releaseScrollLock = lockScrollToSection(sectionRef.current, 3200);
        projectsTl.play(0);
      };

      const entranceTrigger = ScrollTrigger.create({
        trigger: sectionRef.current,
        start: "top 14%",
        end: "bottom 65%",
        onEnter: startEntrance,
        onEnterBack: startEntrance,
      });

      if (entranceTrigger.isActive) {
        startEntrance();
      }

      return () => {
        releaseScrollLock?.();
        releaseScrollLock = null;
      };
    }, sectionRef);

    ScrollTrigger.refresh();

    return () => {
      isUnmounted = true;
      if (hoverTimerRef.current) {
        window.clearTimeout(hoverTimerRef.current);
        hoverTimerRef.current = null;
      }
      if (switchTlRef.current) {
        switchTlRef.current.kill();
        switchTlRef.current = null;
      }
      activateRowRef.current = null;
      window.removeEventListener("resize", onResize);
      clearScaleStyles();
      ctx.revert();
    };
  }, []);

  const handleListMouseMove = (e) => {
    const now = performance.now();
    const prev = pointerRef.current;
    const dt = Math.max(now - prev.t, 1);
    const speed = prev.t === 0 ? 0 : Math.abs(e.clientY - prev.y) / dt;
    pointerRef.current = { y: e.clientY, t: now, speed };
  };

  const handleRowMouseEnter = (idx) => {
    if (
      window.matchMedia("(pointer: coarse)").matches ||
      !entranceReadyRef.current ||
      idx === activeIdxRef.current
    ) {
      return;
    }
    if (hoverTimerRef.current) window.clearTimeout(hoverTimerRef.current);
    // Velocity-aware intent debounce skips intermediate rows during fast pointer sweeps.
    const delay = pointerRef.current.speed >= 0.55 ? 95 : 25;
    hoverTimerRef.current = window.setTimeout(() => {
      activateRowRef.current?.(idx);
    }, delay);
  };

  const handleListMouseLeave = () => {
    if (hoverTimerRef.current) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    pointerRef.current.speed = 0;
  };

  const handleProjectNavigate = (e, project) => {
    if (
      e.defaultPrevented ||
      e.button !== 0 ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey
    ) {
      return;
    }
    e.preventDefault();
    if (!triggerProjectTransition(project)) {
      router.push(`/${project.id}`);
    }
  };

  const handleRowOpen = (idx, project) => {
    if (window.matchMedia("(pointer: fine)").matches) {
      if (!triggerProjectTransition(project)) {
        router.push(`/${project.id}`);
      }
      return;
    }
    activateRowRef.current?.(idx);
  };

  const featuredProject = PROJECTS[0];
  const listProjects = PROJECTS.slice(1);

  return (
    <section
      id="projects"
      ref={sectionRef}
      className="relative z-20 -mt-[2px] min-h-[100svh] w-full bg-white text-black overflow-clip motion-reduce:rounded-b-[28px] flex flex-col justify-center px-6 md:px-10 lg:px-12 pt-24 pb-28 md:pt-28 md:pb-32 lg:pb-36"
    >
      <h2 className="sr-only">Selected Projects</h2>
      <div className="relative z-10 w-full lg:pr-10">
        <div ref={scaleBoxRef} className="relative w-full">
          <div ref={scaleStageRef} className="relative w-full origin-top-left">
            <span
              data-proj-eyebrow
              className="font-mono text-[11px] tracking-[0.06em] text-black/40 mb-3 inline-block w-fit"
            >
              [ What I have done ]
            </span>

            <div
              ref={listWrapRef}
              onMouseMove={handleListMouseMove}
              onMouseLeave={handleListMouseLeave}
              className="relative"
            >
          <span
            data-proj-index
            aria-hidden="true"
            className="hidden md:block pointer-events-none absolute -right-6 top-1 font-mono text-[11px] tracking-[0.06em] text-black/80 [writing-mode:vertical-rl]"
          >
            [ 02 ]
          </span>

          {/* Shared floating 4-dot outer architectural frame gliding across hovered rows */}
          <div
            ref={dotsFrameRef}
            data-proj-dots-frame
            aria-hidden="true"
            className="pointer-events-none absolute left-0 right-0 top-0 z-30"
          >
            <span className="absolute -top-[5px] -left-[5px] h-[5px] w-[5px] bg-black" />
            <span className="absolute -top-[5px] -right-[5px] h-[5px] w-[5px] bg-black" />
            <span className="absolute -bottom-[5px] -left-[5px] h-[5px] w-[5px] bg-black" />
            <span className="absolute -bottom-[5px] -right-[5px] h-[5px] w-[5px] bg-black" />
          </div>

          {/* First project slot (featured dark card by default) */}
          <div className="relative">
            <div
              data-proj-tint="featured"
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-full bg-[#FBFDF9] motion-reduce:hidden"
            />
            <ProjectBoxGuides group="featured" />

            <div data-proj-featured-card className="relative z-10">
              <ProjectRow
                project={featuredProject}
                defaultActive
                rowRef={(el) => {
                  rowRefs.current[0] = el;
                }}
                onMouseEnter={() => handleRowMouseEnter(0)}
                onActivate={() => activateRowRef.current?.(0)}
                onOpen={() => handleRowOpen(0, featuredProject)}
                onNavigate={(e) => handleProjectNavigate(e, featuredProject)}
              />
            </div>
          </div>

          {/* Remaining 4 project rows */}
          <div className="relative">
            <div
              data-proj-tint="list"
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-full bg-[#FBFDF9]/65 motion-reduce:hidden"
            />
            <ProjectBoxGuides group="list" showTopHorizontal={false} />

            {listProjects.map((project, offset) => {
              const idx = offset + 1;
              return (
                <div key={project.id} data-proj-row className="relative z-10">
                  <ProjectRow
                    project={project}
                    defaultActive={false}
                    rowRef={(el) => {
                      rowRefs.current[idx] = el;
                    }}
                    onMouseEnter={() => handleRowMouseEnter(idx)}
                    onActivate={() => activateRowRef.current?.(idx)}
                    onOpen={() => handleRowOpen(idx, project)}
                    onNavigate={(e) => handleProjectNavigate(e, project)}
                  />
                </div>
              );
            })}
          </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
