"use client";

import Image from "next/image";
import Link from "next/link";
import {
  RiGithubFill,
  RiLinkedinBoxFill,
  RiTwitterXFill,
} from "@remixicon/react";

function BoxGuides({ group, showBottomHorizontal = true }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-20 motion-reduce:hidden"
    >
      {/* Extended faint dashed horizontal shadow lines aligned 1:1 with top/bottom edges */}
      <span
        data-wireframe-h={group}
        className="absolute top-0 -left-[100vw] -right-[100vw] border-t border-dashed border-black/[0.12]"
      />
      {showBottomHorizontal && (
        <span
          data-wireframe-h={group}
          className="absolute bottom-0 -left-[100vw] -right-[100vw] border-b border-dashed border-black/[0.12]"
        />
      )}

      {/* Expanding wrapper drags right edge, right corner dots, and right vertical shadow line left -> right */}
      <div
        data-wireframe-expand={group}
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

export default function About({ mediaRef }) {
  return (
    <section className="relative h-full w-full bg-white text-black overflow-hidden flex flex-col justify-center px-6 md:px-10 lg:px-12 pt-20 pb-8 md:pt-24 md:pb-10">
      {/* Main 2-column About grid (65% showcase media / 30% bio) */}
      <div className="relative z-10 w-full grid grid-cols-1 lg:grid-cols-[minmax(0,65fr)_minmax(0,30fr)] gap-5 lg:gap-4 items-end lg:pr-10">
        {/* Left column: caption header + showcase media */}
        <div className="flex flex-col">
          <div className="flex items-start justify-between gap-4 mb-2">
            <p
              data-media-caption
              className="text-xs sm:text-[13px] lg:text-sm leading-[1.35] text-black font-medium"
            >
              Quiet creator, bringing ideas to life,
              <br />
              through motion, detail and softness.
            </p>
            <span
              data-media-index
              className="font-mono text-[11px] sm:text-xs tracking-wider text-black/80 shrink-0"
            >
              [ 01 ]
            </span>
          </div>

          <div className="relative aspect-[1251/698] w-full">
            <div
              data-wireframe-tint="media"
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-full bg-[#FBFDF9] motion-reduce:hidden"
            />
            <BoxGuides group="media" />

            <div
              ref={mediaRef}
              className="relative h-full w-full overflow-hidden z-10"
            >
              <Image
                src="/about/vedioSection.png"
                alt="Featured project showcase — OS"
                fill
                sizes="(max-width: 1024px) 92vw, 64vw"
                loading="eager"
                unoptimized
                className="object-cover"
              />
            </div>
          </div>
        </div>

        {/* Right column: Who Am I label above dashed box containing bio, socials & Comforter Brush signature */}
        <div className="flex flex-col justify-end">
          <span
            data-who-label
            className="font-mono text-[11px] tracking-[0.06em] text-black/40 mb-1.5 ml-2.5 inline-block w-fit"
          >
            [ Who Am I ]
          </span>

          <div className="relative px-2.5 pt-2.5 pb-2.5">
            <div
              data-wireframe-tint="bio"
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-full bg-[#FBFDF9]/75 motion-reduce:hidden"
            />
            <BoxGuides group="bio" showBottomHorizontal={false} />

            {/* shortcut: placeholder email URL, replace with real email when ready */}
            <div className="relative z-10 space-y-0 text-sm lg:text-[15px] leading-[1.48] text-black font-normal max-w-[36ch]">
              <p data-about-para>
                I&apos;m Rahul, a Software engineer helping startups ship
                faster, better-built interfaces.
              </p>
              <p data-about-para>
                I design and build websites and products for early-stage teams,
                from branding and UI to the final code. I&apos;m currently open
                to new projects.
              </p>
              <p data-about-para>
                Want to see more? Browse my{" "}
                <Link
                  href="/#projects"
                  className="underline underline-offset-2 hover:opacity-65 transition-opacity"
                >
                  experiments
                </Link>
                , or say hello by{" "}
                <a
                  href="mailto:hello@rahuljha.dev"
                  className="underline underline-offset-2 hover:opacity-65 transition-opacity"
                >
                  email
                </a>{" "}
                or on{" "}
                <a
                  href="https://x.com/rahul_3rj"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-2 hover:opacity-65 transition-opacity"
                >
                  X
                </a>
                .
              </p>
            </div>

            <div className="relative z-10 mt-7 flex items-end justify-between gap-4">
              <div className="flex items-center gap-4 text-black">
                <a
                  data-bio-social
                  href="https://github.com/rahul3rj"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="GitHub"
                  className="hover:opacity-60 transition-opacity"
                >
                  <RiGithubFill size={18} aria-hidden="true" />
                </a>

                <a
                  data-bio-social
                  href="https://www.linkedin.com/in/rahul-jha-049945257/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="LinkedIn"
                  className="hover:opacity-60 transition-opacity"
                >
                  <RiLinkedinBoxFill size={18} aria-hidden="true" />
                </a>

                <a
                  data-bio-social
                  href="https://x.com/rahul_3rj"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="X"
                  className="hover:opacity-60 transition-opacity"
                >
                  <RiTwitterXFill size={18} aria-hidden="true" />
                </a>
              </div>

              <span
                data-bio-signature
                className="font-signature text-[34px] lg:text-[40px] leading-none text-[#3F7A33] -rotate-6 select-none pr-0.5"
              >
                Rahul
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
