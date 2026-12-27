"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import gsap from "gsap";

const NAV_LINKS = [
  { label: "ABOUT", href: "/#about" },
  { label: "PROJECTS", href: "/#projects" },
  { label: "RESUME", href: "/resume" },
];

const CELL = 6;
const COLS = 25; // 25 * 6 = 150px button width; 6 * 6 = 36px button height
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

function RollNavLink({ href, label, onClick }) {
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
        duration: 0.36,
        stagger: 0.025,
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

  return (
    <Link
      ref={linkRef}
      href={href}
      onClick={onClick}
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
      onFocus={handleEnter}
      onBlur={handleLeave}
      className="inline-flex items-center font-medium text-xs tracking-[0.02em] uppercase text-white"
    >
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
    </Link>
  );
}

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [isHidden, setIsHidden] = useState(false);
  const pixelOverlayRef = useRef(null);
  const rowRefs = useRef([]);
  const trailRefs = useRef([]);
  const tlRef = useRef(null);
  const reducedMotionRef = useRef(false);

  useEffect(() => {
    const onHidden = (e) => {
      const hidden = Boolean(e.detail);
      setIsHidden(hidden);
      if (hidden) setOpen(false);
    };
    window.addEventListener("navbar-hidden", onHidden);
    return () => {
      window.removeEventListener("navbar-hidden", onHidden);
      setIsHidden(false);
    };
  }, []);

  useEffect(() => {
    reducedMotionRef.current = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ paused: true });
      PIXEL_ROWS.forEach((row, i) => {
        const frontSteps = COLS - row.length;
        const trailSteps = COLS - TRAIL_ROWS[i].length;
        const start = i * 0.012;
        tl.to(
          rowRefs.current[i],
          { x: frontSteps * CELL, duration: 0.22, ease: `steps(${frontSteps})` },
          start
        );
        tl.to(
          trailRefs.current[i],
          { x: trailSteps * CELL, duration: 0.22, ease: `steps(${trailSteps})` },
          start + 0.024
        );
      });
      tlRef.current = tl;
    }, pixelOverlayRef);

    return () => {
      tlRef.current = null;
      ctx.revert();
    };
  }, []);

  const handleEnter = () => {
    if (reducedMotionRef.current) {
      tlRef.current?.progress(1);
    } else {
      tlRef.current?.play();
    }
  };

  const handleLeave = () => {
    if (reducedMotionRef.current) {
      tlRef.current?.progress(0);
    } else {
      tlRef.current?.reverse();
    }
  };

  const handleOpenContact = () => {
    handleLeave();
    setOpen(false);
    window.dispatchEvent(new CustomEvent("open-contact-modal"));
  };

  const visibilityClass = isHidden
    ? "-translate-y-full opacity-0 pointer-events-none"
    : "opacity-100";

  return (
    <>
      {/* Layer 1: interactive nav with true mix-blend-difference across logo, links, button bg, and hamburger */}
      <header
        aria-hidden={isHidden}
        inert={isHidden || undefined}
        className={`fixed top-0 inset-x-0 z-[60] mix-blend-difference px-6 md:px-10 lg:px-12 py-6 transition-[transform,opacity] duration-300 ease-out motion-reduce:transition-none ${visibilityClass}`}
      >
        <nav aria-label="Primary" className="flex items-center justify-between">
          <Link href="/" aria-label="Rahul Jha home" className="shrink-0">
            <Image
              src="/Logo.svg"
              alt=""
              width={23}
              height={54}
              loading="eager"
              className="h-8 w-auto sm:h-9"
            />
          </Link>

          <div className="flex items-center gap-4 md:gap-9 lg:gap-12">
            <ul className="hidden md:flex items-center gap-9 lg:gap-12">
              {NAV_LINKS.map((item) => (
                <li key={item.href}>
                  <RollNavLink href={item.href} label={item.label} />
                </li>
              ))}
            </ul>

            <button
              type="button"
              aria-haspopup="dialog"
              onClick={handleOpenContact}
              onMouseEnter={handleEnter}
              onMouseLeave={handleLeave}
              onFocus={(e) => {
                if (e.currentTarget.matches(":focus-visible")) handleEnter();
              }}
              onBlur={handleLeave}
              className="relative inline-flex items-center justify-center w-[150px] h-[36px] bg-white select-none cursor-pointer"
            >
              <span className="sr-only">Get in touch</span>
            </button>

            <button
              type="button"
              onClick={() => setOpen((prev) => !prev)}
              aria-expanded={open}
              aria-controls="mobile-nav"
              aria-label="Toggle navigation menu"
              data-sound={open ? "back" : "click"}
              className="md:hidden inline-flex h-9 w-9 flex-col items-center justify-center gap-1.5 border border-white/25 text-white"
            >
              <span
                className={`block h-px w-4 bg-white transition-all duration-200 ${
                  open ? "translate-y-[3.5px] rotate-45" : ""
                }`}
              />
              <span
                className={`block h-px w-4 bg-white transition-all duration-200 ${
                  open ? "-translate-y-[3.5px] -rotate-45" : ""
                }`}
              />
            </button>
          </div>
        </nav>
      </header>

      {/* Layer 2: unblended sibling holding true green pixel squares + non-inverted mobile nav drawer */}
      <div
        aria-hidden={!open || isHidden}
        inert={isHidden || undefined}
        className={`fixed top-0 inset-x-0 z-[61] pointer-events-none px-6 md:px-10 lg:px-12 py-6 transition-[transform,opacity] duration-300 ease-out motion-reduce:transition-none ${visibilityClass}`}
      >
        <div className="flex items-center justify-end gap-4 md:gap-0">
          <div
            ref={pixelOverlayRef}
            aria-hidden="true"
            className="relative w-[150px] h-[36px] overflow-hidden shrink-0"
          >
            {/* Trailing echo squares */}
            <span className="pointer-events-none absolute inset-0 z-10">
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
            <span className="pointer-events-none absolute inset-0 z-[12]">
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
          </div>

          <span aria-hidden="true" className="md:hidden h-9 w-9 shrink-0" />
        </div>

        {open && (
          <ul
            id="mobile-nav"
            className="md:hidden pointer-events-auto mt-3 border px-6 py-4 flex flex-col gap-4 bg-black/95 border-white/15"
          >
            {NAV_LINKS.map((item) => (
              <li key={item.href}>
                <RollNavLink
                  href={item.href}
                  label={item.label}
                  onClick={() => setOpen(false)}
                />
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Layer 3: mix-blend-difference button label + arrow above unblended green squares */}
      <div
        aria-hidden="true"
        className={`fixed top-0 inset-x-0 z-[62] mix-blend-difference pointer-events-none px-6 md:px-10 lg:px-12 py-6 transition-[transform,opacity] duration-300 ease-out motion-reduce:transition-none ${visibilityClass}`}
      >
        <div className="flex items-center justify-end gap-4 md:gap-0">
          <div className="inline-flex items-center justify-center w-[150px] h-[36px] shrink-0 select-none">
            <span className="inline-flex items-center gap-[7px] text-white font-medium text-xs tracking-normal uppercase leading-none">
              <span>Get in touch</span>
              <Image
                src="/arrow.png"
                alt=""
                width={15}
                height={13}
                loading="eager"
                unoptimized
                className="h-[13px] w-[15px] shrink-0 object-contain"
              />
            </span>
          </div>

          <span className="md:hidden h-9 w-9 shrink-0" />
        </div>
      </div>
    </>
  );
}
