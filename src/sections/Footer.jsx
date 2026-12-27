"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const GooeyRevealCanvas = dynamic(
  () => import("@/components/GooeyRevealCanvas"),
  { ssr: false }
);

const SOCIAL_LINKS = [
  { label: "GITHUB", href: "https://github.com/rahul3rj", external: true },
  {
    label: "LINKEDIN",
    href: "https://www.linkedin.com/in/rahul-jha-049945257/",
    external: true,
  },
  { label: "X", href: "https://x.com/rahul_3rj", external: true },
];

const NAV_LINKS = [
  { label: "ABOUT", href: "/#about", external: false },
  { label: "PROJECTS", href: "/#projects", external: false },
  { label: "RESUME", href: "/resume", external: false },
];

function FooterRollLink({ href, label, external = false }) {
  const linkRef = useRef(null);
  const charRefs = useRef([]);
  const tlRef = useRef(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ paused: true });
      tl.to(charRefs.current, {
        yPercent: -100,
        duration: 0.34,
        stagger: 0.02,
        ease: "power3.inOut",
      });
      tlRef.current = tl;
    }, linkRef);

    return () => {
      tlRef.current = null;
      ctx.revert();
    };
  }, []);

  const handleEnter = () => tlRef.current?.play();
  const handleLeave = () => tlRef.current?.reverse();

  const inner = (
    <>
      <span className="sr-only">{label}</span>
      <span
        aria-hidden="true"
        className="inline-flex overflow-hidden leading-[1.15]"
      >
        {label.split("").map((ch, idx) => (
          <span
            key={idx}
            ref={(el) => {
              charRefs.current[idx] = el;
            }}
            className="relative inline-block"
          >
            <span className="block">{ch === " " ? "\u00A0" : ch}</span>
            <span className="block absolute left-0 top-full">
              {ch === " " ? "\u00A0" : ch}
            </span>
          </span>
        ))}
      </span>
    </>
  );

  const className =
    "inline-flex items-center font-sans font-semibold text-xs uppercase tracking-[0.04em] text-white/95 hover:text-white transition-colors";

  if (external) {
    return (
      <a
        ref={linkRef}
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        onMouseEnter={handleEnter}
        onMouseLeave={handleLeave}
        onFocus={handleEnter}
        onBlur={handleLeave}
        className={className}
      >
        {inner}
      </a>
    );
  }

  return (
    <Link
      ref={linkRef}
      href={href}
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
      onFocus={handleEnter}
      onBlur={handleLeave}
      className={className}
    >
      {inner}
    </Link>
  );
}

export default function Footer() {
  const sectionRef = useRef(null);
  const [isVisible, setIsVisible] = useState(false);
  const [isReduced, setIsReduced] = useState(false);
  const [canvasReady, setCanvasReady] = useState(false);
  const [isHovering, setIsHovering] = useState(false);

  // Only expose the fixed underneath footer while its scroll window overlaps the viewport.
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setIsReduced(mq.matches);
    const onMqChange = (e) => setIsReduced(e.matches);
    mq.addEventListener("change", onMqChange);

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
    return () => {
      mq.removeEventListener("change", onMqChange);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      // Hide fixed Navbar cleanly once Footer reaches the top band so Footer's links take over.
      const hideNavTrigger = ScrollTrigger.create({
        trigger: sectionRef.current,
        start: "top 96px",
        onEnter: () => {
          window.dispatchEvent(
            new CustomEvent("navbar-hidden", { detail: true })
          );
        },
        onLeaveBack: () => {
          window.dispatchEvent(
            new CustomEvent("navbar-hidden", { detail: false })
          );
        },
      });
      if (hideNavTrigger.isActive) {
        window.dispatchEvent(
          new CustomEvent("navbar-hidden", { detail: true })
        );
      }
    }, sectionRef);

    return () => {
      ctx.revert();
      window.dispatchEvent(
        new CustomEvent("navbar-hidden", { detail: false })
      );
    };
  }, []);

  const handleOpenContact = () => {
    window.dispatchEvent(new CustomEvent("open-contact-modal"));
  };

  return (
    <footer
      id="footer"
      ref={sectionRef}
      className="relative h-[100svh] min-h-[640px] w-full pointer-events-none motion-reduce:h-[100svh]"
    >
      <div
        className={`fixed inset-0 overflow-hidden bg-black text-white select-none motion-reduce:relative motion-reduce:inset-auto motion-reduce:h-full motion-reduce:min-h-[640px] motion-reduce:z-10 motion-reduce:visible motion-reduce:pointer-events-auto ${
          isVisible
            ? "z-10 visible pointer-events-auto"
            : "-z-10 invisible pointer-events-none"
        }`}
      >
        <div className="relative h-full w-full">
          {/* Top 3-column links bar */}
          <div className="relative z-40 w-full px-6 md:px-10 lg:px-14 pt-8 md:pt-11 grid grid-cols-2 md:grid-cols-3 items-start gap-y-6 md:gap-y-5 gap-x-4">
            <div className="col-span-2 pb-5 border-b border-white/15 md:col-span-1 md:pb-0 md:border-0">
              <span className="block font-sans font-semibold text-xs uppercase tracking-[0.04em] text-white">
                EMAIL
              </span>
              <button
                type="button"
                aria-haspopup="dialog"
                onClick={handleOpenContact}
                className="mt-1.5 inline-block p-0 border-0 bg-transparent font-sans text-xs font-medium text-white/95 underline underline-offset-[3px] decoration-white/60 hover:decoration-white transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2"
              >
                rahul9rj@gmail.com
              </button>
            </div>

            <div className="md:justify-self-center flex flex-col items-start gap-2.5 md:gap-1.5">
              {SOCIAL_LINKS.map((item) => (
                <FooterRollLink
                  key={item.label}
                  href={item.href}
                  label={item.label}
                  external={item.external}
                />
              ))}
            </div>

            <div className="justify-self-end md:justify-self-end flex flex-col items-end md:items-start gap-2.5 md:gap-1.5">
              {NAV_LINKS.map((item) => (
                <FooterRollLink
                  key={item.label}
                  href={item.href}
                  label={item.label}
                  external={item.external}
                />
              ))}
            </div>
          </div>

          {/* Flush bottom-anchored native 16:9 stage: zero stretch, zero bottom crop, full width */}
          <div className="absolute inset-x-0 bottom-0 h-[360px] sm:h-[420px] md:h-auto md:w-full md:aspect-[16/9]">
            {/* Wordmark layer behind the transparent mossy log PNG */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-10"
            >
              <span className="absolute left-5 bottom-[58%] text-[17.5vw] md:left-[4.2%] md:bottom-[49.5%] font-sans font-normal text-white md:text-[16.8vw] leading-[0.82] tracking-[-0.03em]">
                Rahul
              </span>
              <span className="absolute right-5 bottom-[58%] text-[17.5vw] md:right-[4.2%] md:bottom-[49.5%] pr-[0.04em] font-serif font-normal text-white md:text-[16.8vw] leading-[0.82] tracking-[-0.02em]">
                Jha<span className="text-[#518135]">.</span>
              </span>
            </div>

            {/* Foreground transparent PNG mossy log layered in front of the wordmarks */}
            <div className="absolute left-1/2 -translate-x-1/2 w-[170vw] max-w-none aspect-[16/9] -bottom-[20px] md:left-0 md:translate-x-0 md:inset-x-0 md:w-full md:aspect-auto md:-bottom-[5.6%] md:h-full z-20">
              <Image
                src="/footer/footer_bg.png"
                alt=""
                width={2688}
                height={1512}
                unoptimized
                className={`block h-full w-full pointer-events-none transition-opacity duration-200 ${
                  canvasReady && !isReduced ? "opacity-0" : "opacity-100"
                }`}
              />
              {!isReduced && (
                <GooeyRevealCanvas
                  baseSrc="/footer/footer_bg.png"
                  revealSrc="/footer/reveal.png"
                  baseWidth={2688}
                  baseHeight={1512}
                  revealWidth={2688}
                  revealHeight={1353}
                  isVisible={isVisible}
                  onReady={() => setCanvasReady(true)}
                  onHoverChange={setIsHovering}
                  className="absolute inset-0"
                />
              )}
            </div>

            {/* Exact-metric invisible mirror locking [ Hover over here ] flush under l in Rahul */}
            <span
              aria-hidden="true"
              className="hidden md:inline-block pointer-events-none absolute left-[4.2%] bottom-[49.5%] z-30 font-sans font-normal text-transparent text-[16.8vw] leading-[0.82] tracking-[-0.03em] select-none"
            >
              Rahul
              <span
                className={`absolute right-0 top-[calc(100%-0.09em)] font-mono text-[10px] sm:text-[11px] leading-none tracking-[0.06em] text-white whitespace-nowrap transition-opacity duration-300 ${
                  isHovering ? "opacity-30" : "opacity-85"
                }`}
              >
                [ Hover over here ]
              </span>
            </span>
          </div>

          {/* Copyright hairline bar blended directly against the mossy floor via mix-blend-difference */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-40 mix-blend-difference px-6 md:px-10 lg:px-14 pb-6 md:pb-8">
            <div className="border-t border-white/70 pt-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] sm:text-[11px] tracking-[0.04em] text-white">
              <span>© 2026 All rights reserved.</span>
              <span>Designed &amp; built by Rahul</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
