"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  RiGithubFill,
  RiGlobalLine,
  RiLinkedinBoxFill,
  RiVolumeMuteLine,
  RiVolumeUpLine,
} from "@remixicon/react";
import { PROJECTS } from "@/data/projects";
import { isProjectTransitionActive } from "@/components/ProjectTransition";
import { getLenisInstance, releaseActiveScrollLock } from "@/lib/scrollLock";

const PROJECT_LINK_TILES = [
  {
    key: "live",
    label: "LIVE LINK",
    iconBg: "#355E2A",
    labelBg: "#7ED348",
    darkBg: "#12260D",
    Icon: RiGlobalLine,
  },
  {
    key: "github",
    label: "GITHUB",
    iconBg: "#3A3A3A",
    labelBg: "#A3A3A3",
    darkBg: "#1C1C1C",
    Icon: RiGithubFill,
  },
  {
    key: "linkedin",
    label: "LINKEDIN",
    iconBg: "#2A6794",
    labelBg: "#32A8FF",
    darkBg: "#0B2235",
    Icon: RiLinkedinBoxFill,
  },
];

export default function ProjectDetailView({ project }) {
  const rootRef = useRef(null);
  const videoRef = useRef(null);
  const [isMuted, setIsMuted] = useState(true);
  const projectIndex = Math.max(
    1,
    PROJECTS.findIndex((p) => p.id === project.id) + 1
  );
  const indexLabel = `[ ${String(projectIndex).padStart(2, "0")} ]`;

  const handleToggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    const video = videoRef.current;
    if (video) {
      video.muted = nextMuted;
      if (!nextMuted && video.paused) {
        video.play().catch(() => {});
      }
    }
  };

  useEffect(() => {
    releaseActiveScrollLock();
    const lenis = getLenisInstance();
    if (lenis) {
      lenis.resize();
      lenis.scrollTo(0, { immediate: true, force: true });
    }

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      videoRef.current?.pause();
      return;
    }

    if (videoRef.current) {
      videoRef.current.muted = true;
      videoRef.current.play().catch(() => {});
    }

    gsap.registerPlugin(ScrollTrigger);

    const waitForCurtain = isProjectTransitionActive();
    let revealHandler = null;
    let revealFailsafe = 0;

    const ctx = gsap.context(() => {
      const q = gsap.utils.selector(rootRef.current);
      const eyebrow = q("[data-pd-eyebrow]");
      const indexBadge = q("[data-pd-index]");
      const title = q("[data-pd-title]");
      const heroImg = q("[data-pd-hero-img]");
      const wireRoot = q("[data-pd-wire-root]");
      const wireExpand = q("[data-pd-wire-expand]");
      const wireTint = q("[data-pd-wire-tint]");
      const wireH = q("[data-pd-wire-h]");
      const wireAll = q("[data-pd-wire-expand], [data-pd-wire-tint], [data-pd-wire-h]");
      const reveals = q("[data-pd-reveal]");

      gsap.set([...eyebrow, ...indexBadge], {
        opacity: 0,
        clipPath: "inset(0 100% 0 0)",
      });
      gsap.set(title, { opacity: 0 });
      gsap.set([...heroImg, ...wireH], { opacity: 0 });
      gsap.set([...wireExpand, ...wireTint], { opacity: 0, width: "0%" });

      const heroTl = gsap.timeline({ paused: waitForCurtain });
      heroTl.to(
        [...wireExpand, ...wireTint],
        { opacity: 1, duration: 0.1, ease: "power1.out" },
        0.04
      );
      heroTl.to(
        [...wireExpand, ...wireTint],
        { width: "100%", duration: 0.56, ease: "power3.inOut" },
        0.04
      );
      heroTl.to(
        wireH,
        { opacity: 1, duration: 0.3, ease: "power2.out" },
        0.12
      );
      heroTl.to(
        eyebrow,
        {
          opacity: 1,
          clipPath: "inset(0 0% 0 0)",
          duration: 0.3,
          ease: "power2.out",
          clearProps: "clipPath,opacity",
        },
        0.12
      );
      heroTl.to(
        title,
        {
          opacity: 1,
          duration: 0.44,
          ease: "power2.out",
          clearProps: "opacity",
        },
        0.18
      );
      heroTl.to(
        indexBadge,
        {
          opacity: 1,
          clipPath: "inset(0 0% 0 0)",
          duration: 0.28,
          ease: "power2.out",
          clearProps: "clipPath,opacity",
        },
        0.34
      );
      heroTl.to(
        heroImg,
        {
          opacity: 1,
          duration: 0.44,
          ease: "power2.out",
          clearProps: "opacity",
        },
        0.58
      );
      heroTl.to(
        wireAll,
        { opacity: 0, duration: 0.34, ease: "power2.out" },
        0.58
      );
      heroTl.set(wireRoot, { display: "none" }, 0.94);

      if (waitForCurtain) {
        const startHero = () => {
          if (revealFailsafe) {
            window.clearTimeout(revealFailsafe);
            revealFailsafe = 0;
          }
          if (revealHandler) {
            window.removeEventListener("project-transition-reveal", revealHandler);
            revealHandler = null;
          }
          heroTl.play(0);
        };
        revealHandler = startHero;
        window.addEventListener("project-transition-reveal", revealHandler, {
          once: true,
        });
        revealFailsafe = window.setTimeout(startHero, 1600);
      }

      // Play-once opacity-only reveals keep text crisp under ClearType/DirectWrite.
      reveals.forEach((el) => {
        gsap.set(el, { opacity: 0 });
        const trigger = ScrollTrigger.create({
          trigger: el,
          start: "top 85%",
          once: true,
          onEnter: () => {
            gsap.to(el, {
              opacity: 1,
              duration: 0.52,
              ease: "power2.out",
              clearProps: "opacity",
            });
          },
        });
        if (trigger.isActive) {
          gsap.to(el, {
            opacity: 1,
            duration: 0.52,
            ease: "power2.out",
            clearProps: "opacity",
          });
        }
      });
    }, rootRef);

    return () => {
      if (revealFailsafe) window.clearTimeout(revealFailsafe);
      if (revealHandler) {
        window.removeEventListener("project-transition-reveal", revealHandler);
      }
      ctx.revert();
    };
  }, [project.id]);

  return (
    <main
      ref={rootRef}
      className="flex-1 min-h-[100svh] bg-white text-black overflow-clip"
    >
      {/* Band 1: Dark atmospheric blurred hero banner + overlapping sharp showcase frame */}
      <header className="relative w-full">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 bottom-[26%] sm:bottom-[28%] bg-black overflow-hidden"
        >
          <Image
            src={project.bannerImage}
            alt=""
            fill
            sizes="100vw"
            preload
            fetchPriority="high"
            unoptimized
            className="object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/35 via-black/15 to-black/30" />
        </div>

        <div className="relative z-10 mx-auto w-full max-w-[880px] xl:max-w-[920px] px-6 sm:px-8 pt-28 sm:pt-32 lg:pt-36">
          <span
            data-pd-eyebrow
            className="font-mono text-[10px] sm:text-[11px] tracking-[0.06em] text-white/80 mb-1.5 inline-block"
          >
            [ What I have done ]
          </span>

          <h1
            data-pd-title
            className="font-serif font-normal uppercase text-white text-4xl sm:text-5xl lg:text-[52px] leading-[0.95] tracking-[0.01em] pr-[0.06em]"
          >
            {project.title}
          </h1>

          <div className="relative mt-3">
            <span
              data-pd-index
              aria-hidden="true"
              className="hidden md:block pointer-events-none absolute -right-6 top-1 font-mono text-[10px] sm:text-[11px] tracking-[0.06em] text-white/90 [writing-mode:vertical-rl]"
            >
              {indexLabel}
            </span>

            {/* Blueprint entrance overlay — sweeps left -> right then dissolves and hides */}
            <div
              data-pd-wire-root
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-20 motion-reduce:hidden"
            >
              <span
                data-pd-wire-h
                className="absolute top-0 -left-[100vw] -right-[100vw] border-t border-dashed border-white/25"
              />
              <span
                data-pd-wire-h
                className="absolute bottom-0 -left-[100vw] -right-[100vw] border-b border-dashed border-black/15"
              />
              <div
                data-pd-wire-tint
                className="absolute inset-y-0 left-0 w-full bg-white/10"
              />
              <div
                data-pd-wire-expand
                className="absolute inset-y-0 left-0 w-full"
              >
                <span className="absolute left-0 -top-[100vh] -bottom-[100vh] border-l border-dashed border-black/15" />
                <span className="absolute right-0 -top-[100vh] -bottom-[100vh] border-r border-dashed border-black/15" />
                <span className="absolute inset-0 border border-dashed border-white/55" />
                <span className="absolute -top-[2.5px] -left-[2.5px] h-[5px] w-[5px] bg-white" />
                <span className="absolute -top-[2.5px] -right-[2.5px] h-[5px] w-[5px] bg-white" />
                <span className="absolute -bottom-[2.5px] -left-[2.5px] h-[5px] w-[5px] bg-black" />
                <span className="absolute -bottom-[2.5px] -right-[2.5px] h-[5px] w-[5px] bg-black" />
              </div>
            </div>

            <div
              data-pd-hero-img
              style={{
                aspectRatio: `${project.videoWidth} / ${project.videoHeight}`,
              }}
              className="relative z-10 isolate w-full overflow-hidden bg-black"
            >
              <video
                ref={videoRef}
                src={project.heroVideo}
                poster={project.heroImage}
                autoPlay
                loop
                muted={isMuted}
                playsInline
                preload="metadata"
                aria-label={`${project.title} demo video`}
                className="block h-full w-full object-cover"
              />
              <button
                type="button"
                onClick={handleToggleMute}
                aria-pressed={!isMuted}
                aria-label={
                  isMuted ? "Unmute project video" : "Mute project video"
                }
                className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 z-20 inline-flex items-center gap-2 h-8 px-3 bg-black/90 hover:bg-black text-white border border-dashed border-white/40 hover:border-white/80 font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.06em] transition-colors cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2"
              >
                <span
                  aria-hidden="true"
                  className={`block h-[5px] w-[5px] shrink-0 transition-colors ${
                    isMuted ? "bg-white/35" : "bg-[#518135]"
                  }`}
                />
                {isMuted ? (
                  <RiVolumeMuteLine size={14} aria-hidden="true" />
                ) : (
                  <RiVolumeUpLine size={14} aria-hidden="true" />
                )}
                <span>{isMuted ? "Muted" : "Sound"}</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Band 2: Editorial overview row (quote left / specs right) */}
      <section
        data-pd-reveal
        aria-label="Project overview"
        className="mx-auto w-full max-w-[880px] xl:max-w-[920px] px-6 sm:px-8 mt-14 sm:mt-16 lg:mt-20"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 items-start">
          <p className="text-[13px] sm:text-sm leading-[1.52] font-normal text-[#1A1A1A] max-w-[320px] md:text-right">
            {project.quote}
          </p>

          <dl className="md:justify-self-end grid grid-cols-[62px_1fr] gap-x-4 gap-y-1 text-[13px] sm:text-sm leading-[1.45]">
            <dt className="font-bold text-black">Stack</dt>
            <dd className="text-[#333333]">{project.stack}</dd>
            <dt className="font-bold text-black">Tools</dt>
            <dd className="text-[#333333]">{project.tools}</dd>
            <dt className="font-bold text-black">Platform</dt>
            <dd className="text-[#333333]">{project.platform}</dd>
          </dl>
        </div>
      </section>

      {/* Band 3: Alternating asymmetric editorial showcase rows */}
      <section
        aria-label="Project showcase"
        className="mx-auto w-full max-w-[880px] xl:max-w-[920px] px-6 sm:px-8"
      >
        {/* Row A: right-aligned caption left, sharp showcase image right */}
        <div
          data-pd-reveal
          className="mt-20 sm:mt-28 lg:mt-32 grid grid-cols-1 md:grid-cols-[minmax(0,34%)_minmax(0,66%)] gap-8 md:gap-10 items-end"
        >
          <p className="md:text-right md:justify-self-end md:pb-4 max-w-[280px] text-[13px] sm:text-sm leading-[1.52] font-normal text-[#1A1A1A]">
            {project.captions[0]}
          </p>
          <div
            style={{
              aspectRatio: `${project.showcaseImages[0].width} / ${project.showcaseImages[0].height}`,
            }}
            className="relative w-full overflow-hidden bg-black/5"
          >
            <Image
              src={project.showcaseImages[0].src}
              alt={`${project.title} preview 1`}
              width={project.showcaseImages[0].width}
              height={project.showcaseImages[0].height}
              unoptimized
              className="block w-full h-auto"
            />
          </div>
        </div>

        {/* Row B: sharp showcase image left, left-aligned caption right */}
        <div
          data-pd-reveal
          className="mt-16 sm:mt-20 lg:mt-24 grid grid-cols-1 md:grid-cols-[minmax(0,66%)_minmax(0,34%)] gap-8 md:gap-10 items-end"
        >
          <div
            style={{
              aspectRatio: `${project.showcaseImages[1].width} / ${project.showcaseImages[1].height}`,
            }}
            className="relative w-full overflow-hidden bg-black/5"
          >
            <Image
              src={project.showcaseImages[1].src}
              alt={`${project.title} preview 2`}
              width={project.showcaseImages[1].width}
              height={project.showcaseImages[1].height}
              unoptimized
              className="block w-full h-auto"
            />
          </div>
          <p className="md:pb-2 max-w-[280px] text-[13px] sm:text-sm leading-[1.52] font-normal text-[#1A1A1A]">
            {project.captions[1]}
          </p>
        </div>
      </section>

      {/* Band 4: [ Project Links ] strip matching Skills.jsx split tiles */}
      <section
        data-pd-reveal
        aria-label="Project links"
        className="mt-24 sm:mt-28 lg:mt-32 flex flex-col items-center px-6"
      >
        <span className="font-mono text-[11px] tracking-[0.06em] text-[#737373] mb-6">
          [ Project Links ]
        </span>

        <div className="flex flex-wrap items-start justify-center gap-6 sm:gap-10">
          {PROJECT_LINK_TILES.map((item) => {
            const { Icon } = item;
            return (
              <a
                key={item.key}
                href={project.links[item.key]}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${item.label} for ${project.title}`}
                style={{
                  "--tile-icon-bg": item.iconBg,
                  "--tile-label-bg": item.labelBg,
                  "--tile-dark-bg": item.darkBg,
                }}
                className="group h-[52px] w-[164px] lg:h-[50px] lg:w-[150px] xl:h-[56px] xl:w-[168px] shrink-0 flex items-stretch cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-black focus-visible:outline-offset-2"
              >
                <span className="w-[52px] lg:w-[50px] xl:w-[56px] shrink-0 flex items-center justify-center bg-[var(--tile-icon-bg)] text-white group-hover:bg-[var(--tile-label-bg)] group-hover:text-[var(--tile-dark-bg)] group-focus-visible:bg-[var(--tile-label-bg)] group-focus-visible:text-[var(--tile-dark-bg)] transition-colors duration-200 ease-out">
                  <Icon size={20} aria-hidden="true" />
                </span>
                <span className="flex-1 flex items-center justify-center px-1.5 xl:px-2 font-mono text-[10.5px] xl:text-[11px] font-medium tracking-[0.04em] uppercase whitespace-nowrap bg-[var(--tile-label-bg)] text-[#111111] group-hover:bg-[var(--tile-dark-bg)] group-hover:text-[var(--tile-label-bg)] group-focus-visible:bg-[var(--tile-dark-bg)] group-focus-visible:text-[var(--tile-label-bg)] transition-colors duration-200 ease-out">
                  {item.label}
                </span>
              </a>
            );
          })}
        </div>
      </section>

      {/* Band 5: Minimal hairline copyright footer */}
      <footer className="mt-24 sm:mt-28 px-6 md:px-10 lg:px-14 pb-8">
        <div className="border-t border-black/40 pt-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] sm:text-[11px] tracking-[0.04em] text-[#222222]">
          <span>© 2026 All rights reserved.</span>
          <span>Designed &amp; built by Rahul</span>
        </div>
      </footer>
    </main>
  );
}
