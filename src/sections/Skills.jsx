"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  IconBrandFramerMotion,
  IconBrandHtml5,
  IconBrandJavascript,
  IconBrandMongodb,
  IconBrandNextjs,
  IconBrandNodejs,
  IconBrandPrisma,
  IconBrandReact,
  IconBrandRust,
  IconBrandSupabase,
  IconBrandTailwind,
  IconBrandTypescript,
  IconPlugConnected,
  IconSql,
} from "@tabler/icons-react";
import { getJumpTarget, lockScrollToSection } from "@/lib/scrollLock";

// Module-level guard so the Skills entrance plays once per page load (resets only on full reload).
let hasCompletedSkillsEntrance = false;

function GsapMark({ size = 20 }) {
  return (
    <span
      aria-hidden="true"
      style={{ fontSize: Math.round(size * 0.48) }}
      className="font-sans font-extrabold leading-none tracking-[-0.04em] text-current select-none"
    >
      GSAP
    </span>
  );
}

function ExpressMark({ size = 20 }) {
  return (
    <span
      aria-hidden="true"
      style={{ fontSize: Math.round(size * 0.68) }}
      className="font-sans font-medium leading-none tracking-[-0.04em] text-current select-none"
    >
      ex
    </span>
  );
}

function T3Mark({ size = 20 }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      className="block shrink-0"
    >
      <path
        d="M33.1875 0H2.8125C1.25859 0 0 1.25859 0 2.8125V33.1875C0 34.7414 1.25859 36 2.8125 36H33.1875C34.7414 36 36 34.7414 36 33.1875V2.8125C36 1.25859 34.7414 0 33.1875 0ZM18.0914 13.3734H13.05V26.1562H9.40781V13.3734H4.36641V10.4062H18.0914V13.3734ZM30.2203 23.8359C29.7562 24.6023 29.0461 25.2211 28.0828 25.7063C27.1195 26.1844 25.8961 26.4234 24.3914 26.4234C23.2945 26.4234 22.2117 26.2828 21.1289 25.9945C20.0461 25.6922 19.132 25.2773 18.3867 24.7359L19.807 21.9445C20.4047 22.3805 21.1078 22.725 21.9023 22.9781C22.6992 23.2312 23.5008 23.3578 24.307 23.3578C25.2211 23.3578 25.9453 23.175 26.4656 22.8164C26.993 22.4578 27.2531 21.9586 27.2531 21.3328C27.2531 20.7352 27.0211 20.257 26.557 19.9125C26.093 19.568 25.3406 19.3922 24.307 19.3922H22.6406V16.9875L25.875 13.3172H19.1742V10.4062H30.1992V12.7688L26.6555 16.8047C27.8086 16.9875 28.7367 17.3813 29.4328 17.993C30.4242 18.8648 30.9164 19.9828 30.9164 21.3469C30.9164 22.2281 30.6844 23.0578 30.2203 23.8359Z"
        fill="currentColor"
      />
    </svg>
  );
}

function CodexMark({ size = 20 }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      className="block shrink-0"
    >
      <path
        d="M12.1277 0.68865C13.5728 0.0940898 15.1461 -0.120721 16.6977 0.0646645C18.6977 0.294659 20.4797 1.14464 22.0437 2.61461C22.0637 2.63461 22.0917 2.64861 22.1177 2.65661C22.146 2.66355 22.1755 2.66355 22.2037 2.65661C24.2371 2.13154 26.3894 2.32585 28.2958 3.20659L28.3898 3.25059L28.6218 3.36459C30.6173 4.37598 32.1739 6.08256 32.9978 8.16248C33.4158 9.18246 33.6238 10.2444 33.6278 11.3524C33.6579 12.1764 33.5676 13.0004 33.3598 13.7984C33.3496 13.8386 33.3497 13.8809 33.3602 13.9211C33.3707 13.9613 33.3912 13.9982 33.4198 14.0283C34.6078 15.2423 35.3958 16.6883 35.7858 18.3683C36.3638 21.2182 35.7718 23.7881 34.0118 26.0761L33.7398 26.4081C32.5741 27.7423 31.0442 28.7071 29.3378 29.184C29.3008 29.1949 29.2668 29.2143 29.2386 29.2407C29.2105 29.2671 29.189 29.2997 29.1758 29.336C28.7938 30.438 28.4098 31.382 27.6958 32.3239C25.8958 34.6979 23.2518 36.0159 20.2737 35.9999C17.8997 35.9879 15.7957 35.1199 13.9597 33.3959C13.9321 33.3701 13.8981 33.352 13.8612 33.3436C13.8243 33.3351 13.7858 33.3366 13.7497 33.3479C12.9737 33.5979 12.1897 33.6339 11.3417 33.6239C9.99102 33.6131 8.66061 33.2943 7.45167 32.6919C6.18532 32.0644 5.08278 31.1502 4.23165 30.022C3.92765 29.618 3.62565 29.238 3.40365 28.788C3.10058 28.1705 2.85294 27.5274 2.66364 26.8661C2.26405 25.3613 2.25441 23.7796 2.63564 22.2702C2.64818 22.2342 2.65229 22.1959 2.64764 22.1582C2.6408 22.1211 2.6218 22.0873 2.59364 22.0622C1.66978 21.1271 0.963651 19.9996 0.525634 18.7602C0.234333 17.9968 0.0649293 17.1923 0.0236312 16.3763C-0.0490273 15.3015 0.0461128 14.2219 0.305633 13.1764C0.979636 10.9524 2.26964 9.20646 4.17165 7.94049C4.59565 7.65849 4.99766 7.4385 5.37366 7.2805C5.80366 7.10251 6.23366 6.95251 6.66567 6.82651C6.69654 6.81694 6.72456 6.79987 6.74725 6.77684C6.76993 6.75381 6.78656 6.72553 6.79567 6.69451C7.12369 5.51663 7.68779 4.41773 8.45367 3.46459C9.41915 2.23863 10.6846 1.28251 12.1277 0.68865ZM19.0917 21.8182C18.7667 21.8364 18.461 21.9784 18.2373 22.2149C18.0137 22.4514 17.8891 22.7646 17.8891 23.0901C17.8891 23.4157 18.0137 23.7288 18.2373 23.9654C18.461 24.2019 18.7667 24.3439 19.0917 24.3621H26.3638C26.5368 24.3718 26.71 24.3461 26.8728 24.2866C27.0355 24.227 27.1845 24.1349 27.3104 24.0159C27.4363 23.8968 27.5366 23.7533 27.6052 23.5941C27.6738 23.4349 27.7091 23.2635 27.7091 23.0901C27.7091 22.9168 27.6738 22.7453 27.6052 22.5862C27.5366 22.427 27.4363 22.2835 27.3104 22.1644C27.1845 22.0454 27.0355 21.9532 26.8728 21.8937C26.71 21.8342 26.5368 21.8085 26.3638 21.8182H19.0917ZM10.9237 12.4604C10.7506 12.1785 10.4747 11.975 10.1542 11.8929C9.83379 11.8108 9.49398 11.8565 9.20666 12.0204C8.91934 12.1843 8.70704 12.4536 8.61466 12.7712C8.52229 13.0888 8.55708 13.4299 8.71168 13.7224L11.2557 18.1703L8.72368 22.4422C8.63845 22.586 8.58238 22.7451 8.55867 22.9106C8.53495 23.0761 8.54407 23.2446 8.58548 23.4065C8.6269 23.5684 8.6998 23.7206 8.80004 23.8544C8.90028 23.9882 9.02588 24.1009 9.16968 24.1861C9.31348 24.2713 9.47265 24.3274 9.63812 24.3511C9.80359 24.3748 9.97211 24.3657 10.1341 24.3243C10.296 24.2829 10.4482 24.21 10.582 24.1098C10.7157 24.0095 10.8285 23.8839 10.9137 23.7401L13.8217 18.8302C13.9364 18.6368 13.9977 18.4165 13.9994 18.1916C14.0012 17.9668 13.9433 17.7455 13.8317 17.5503L10.9237 12.4604Z"
        fill="currentColor"
      />
    </svg>
  );
}

function ClaudeMark({ size = 20 }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 -7 36 36"
      fill="none"
      className="block shrink-0"
    >
      <path
        d="M31.5 8.8H36V13.2H31.5V17.6H29.25V22H27V17.6H24.75V22H22.5V17.6H13.5V22H11.25V17.6H9V22H6.75V17.6H4.5V13.2H0V8.8H4.5V0H31.5V8.8ZM9 8.8H11.25V4.4H9V8.8ZM24.75 8.8H27V4.4H24.75V8.8Z"
        fill="currentColor"
      />
    </svg>
  );
}

// Positioned on a 21×4 modular grid (1 U = 44px lg / 54px xl / 58px 2xl; every tile spans 3 U × 1 U)
// so intentional stepped overhangs and adjacent seams snap flush on desktop.
const SKILLS = [
  // Row 1: flanks the lower portion of the centered black inspector card
  {
    id: "react",
    col: 1,
    row: 1,
    label: "REACT",
    iconBg: "#355E2A",
    labelBg: "#7ED348",
    darkBg: "#12260D",
    Icon: IconBrandReact,
    usedIn: "5 Projects",
    proficiency: "Advanced",
    category: "Frontend",
    featuredIn: ["Project OS", "GeoRadar", "Xplode"],
  },
  {
    id: "tailwind",
    col: 18,
    row: 1,
    label: "TAILWIND CSS",
    iconBg: "#7D7400",
    labelBg: "#FDE800",
    darkBg: "#2E2A00",
    Icon: IconBrandTailwind,
    usedIn: "5 Projects",
    proficiency: "Advanced",
    category: "Styling",
    featuredIn: ["Project OS", "Silkroad", "Xplode"],
  },
  // Row 2
  {
    id: "typescript",
    col: 3,
    row: 2,
    label: "TYPESCRIPT",
    iconBg: "#2A6794",
    labelBg: "#32A8FF",
    darkBg: "#0B2235",
    Icon: IconBrandTypescript,
    usedIn: "2 Projects",
    proficiency: "Intermediate",
    category: "Programming Language",
    featuredIn: ["Silkroad", "LimitlesStudio"],
  },
  {
    id: "nextjs",
    col: 8,
    row: 2,
    label: "NEXT.JS",
    iconBg: "#59467A",
    labelBg: "#B085FF",
    darkBg: "#1F162E",
    Icon: IconBrandNextjs,
    usedIn: "2 Projects",
    proficiency: "Intermediate",
    category: "Frontend",
    featuredIn: ["Silkroad", "LimitlesStudio"],
  },
  {
    id: "motion",
    col: 13,
    row: 2,
    label: "MOTION",
    iconBg: "#7E194D",
    labelBg: "#FF4DA6",
    darkBg: "#30081D",
    Icon: IconBrandFramerMotion,
    usedIn: "2 Projects",
    proficiency: "Intermediate",
    category: "Animation",
    featuredIn: ["Silkroad", "Xplode"],
  },
  {
    id: "gsap",
    col: 16,
    row: 2,
    label: "GSAP",
    iconBg: "#2A4E22",
    labelBg: "#68B84B",
    darkBg: "#11220E",
    Icon: GsapMark,
    usedIn: "3 Projects",
    proficiency: "Intermediate",
    category: "Animation",
    featuredIn: ["LimitlesStudio", "Project OS", "Xplode"],
  },
  // Row 3
  {
    id: "javascript",
    col: 2,
    row: 3,
    label: "JAVASCRIPT",
    iconBg: "#4B7E16",
    labelBg: "#94F714",
    darkBg: "#1A2E06",
    Icon: IconBrandJavascript,
    usedIn: "5 Projects",
    proficiency: "Advanced",
    category: "Programming Language",
    featuredIn: ["GeoRadar", "Project OS", "Funda"],
  },
  {
    id: "html-css",
    col: 5,
    row: 3,
    label: "HTML & CSS",
    iconBg: "#7E2C2C",
    labelBg: "#FF6B6B",
    darkBg: "#300D0D",
    Icon: IconBrandHtml5,
    usedIn: "5 Projects",
    proficiency: "Advanced",
    category: "Frontend",
    featuredIn: ["Funda", "Project OS", "LimitlesStudio"],
  },
  {
    id: "nodejs",
    col: 10,
    row: 3,
    label: "NODE.JS",
    iconBg: "#0E6F85",
    labelBg: "#00D5FF",
    darkBg: "#05262E",
    Icon: IconBrandNodejs,
    usedIn: "3 Projects",
    proficiency: "Intermediate",
    category: "Backend",
    featuredIn: ["GeoRadar", "Xplode", "Silkroad"],
  },
  {
    id: "express",
    col: 14,
    row: 3,
    label: "EXPRESS.JS",
    iconBg: "#5C5C5C",
    labelBg: "#E6E6E6",
    darkBg: "#222222",
    Icon: ExpressMark,
    usedIn: "2 Projects",
    proficiency: "Intermediate",
    category: "Backend",
    featuredIn: ["GeoRadar", "Xplode"],
  },
  {
    id: "websockets",
    col: 19,
    row: 3,
    label: "WEBSOCKETS",
    iconBg: "#3C4694",
    labelBg: "#8596FF",
    darkBg: "#141838",
    Icon: IconPlugConnected,
    usedIn: "2 Projects",
    proficiency: "Intermediate",
    category: "Real-time Communication",
    featuredIn: ["GeoRadar", "Xplode"],
  },
  // Row 4
  {
    id: "mongodb",
    col: 1,
    row: 4,
    label: "MONGODB",
    iconBg: "#096B40",
    labelBg: "#00DE82",
    darkBg: "#042918",
    Icon: IconBrandMongodb,
    usedIn: "2 Projects",
    proficiency: "Intermediate",
    category: "Database",
    featuredIn: ["GeoRadar", "Xplode"],
  },
  {
    id: "postgresql",
    col: 6,
    row: 4,
    label: "POSTGRESQL",
    iconBg: "#1E4F8A",
    labelBg: "#5CA8FF",
    darkBg: "#0A1C33",
    Icon: IconSql,
    usedIn: "1 Project",
    proficiency: "Intermediate",
    category: "Database",
    featuredIn: ["Silkroad"],
  },
  {
    id: "prisma",
    col: 11,
    row: 4,
    label: "PRISMA",
    iconBg: "#8A4F08",
    labelBg: "#FFB32C",
    darkBg: "#331D03",
    Icon: IconBrandPrisma,
    usedIn: "1 Project",
    proficiency: "Intermediate",
    category: "ORM",
    featuredIn: ["Silkroad"],
  },
  {
    id: "supabase",
    col: 15,
    row: 4,
    label: "SUPABASE",
    iconBg: "#6B7A18",
    labelBg: "#D4F331",
    darkBg: "#252B06",
    Icon: IconBrandSupabase,
    usedIn: "2 Projects",
    proficiency: "Beginner",
    category: "Backend & Storage",
    featuredIn: ["Project OS", "Silkroad"],
  },
  {
    id: "rust",
    col: 18,
    row: 4,
    label: "RUST",
    iconBg: "#8A2B04",
    labelBg: "#FF6A2B",
    darkBg: "#331002",
    Icon: IconBrandRust,
    usedIn: "1 Project",
    proficiency: "Beginner",
    category: "Systems Programming",
    featuredIn: ["Xplode"],
  },
];

const HARNESSES = [
  {
    id: "t3-code",
    label: "T3 CODE",
    iconBg: "#3A3A3A",
    labelBg: "#A3A3A3",
    darkBg: "#1C1C1C",
    Icon: T3Mark,
    usedIn: "Daily Driver",
    proficiency: "Advanced",
    category: "Harness",
    featuredIn: ["Portfolio", "Project OS", "GeoRadar"],
  },
  {
    id: "codex",
    label: "CODEX",
    iconBg: "#5B5B8A",
    labelBg: "#B4B0FF",
    darkBg: "#1E1E36",
    Icon: CodexMark,
    usedIn: "Agentic Builds",
    proficiency: "Advanced",
    category: "Harness",
    featuredIn: ["Silkroad", "Xplode", "Funda"],
  },
  {
    id: "claude-code",
    label: "CLAUDE CODE",
    iconBg: "#7D4533",
    labelBg: "#E07D5A",
    darkBg: "#2E1710",
    Icon: ClaudeMark,
    usedIn: "Deep Refactors",
    proficiency: "Advanced",
    category: "Harness",
    featuredIn: ["Portfolio", "GeoRadar", "Project OS"],
  },
];

const DEFAULT_ACTIVE = SKILLS[0];

function SkillTileButton({ item, isActive, onSelect }) {
  const { Icon } = item;
  const handleHover = () => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(pointer: fine)").matches
    ) {
      onSelect(item);
    }
  };

  return (
    <button
      data-skill-btn
      type="button"
      aria-pressed={isActive}
      onClick={() => onSelect(item)}
      onFocus={() => onSelect(item)}
      onMouseEnter={handleHover}
      style={{
        "--tile-icon-bg": item.iconBg,
        "--tile-label-bg": item.labelBg,
        "--tile-dark-bg": item.darkBg,
      }}
      className="group h-[52px] w-[164px] lg:h-[44px] lg:w-[132px] xl:h-[54px] xl:w-[162px] 2xl:h-[58px] 2xl:w-[174px] shrink-0 flex items-stretch cursor-pointer focus-visible:outline-2 focus-visible:outline-black focus-visible:outline-offset-2"
    >
      <span className="w-[52px] lg:w-[44px] xl:w-[54px] 2xl:w-[58px] shrink-0 flex items-center justify-center bg-[var(--tile-icon-bg)] text-white group-hover:bg-[var(--tile-label-bg)] group-hover:text-[var(--tile-dark-bg)] group-focus-visible:bg-[var(--tile-label-bg)] group-focus-visible:text-[var(--tile-dark-bg)] transition-colors duration-200 ease-out">
        <Icon size={20} stroke={1.85} aria-hidden="true" />
      </span>
      <span className="flex-1 flex items-center justify-center px-1.5 xl:px-2 font-mono text-[10.5px] lg:text-[9.5px] xl:text-[10.5px] 2xl:text-[11px] font-medium tracking-[0.04em] uppercase whitespace-nowrap bg-[var(--tile-label-bg)] text-[#111111] group-hover:bg-[var(--tile-dark-bg)] group-hover:text-[var(--tile-label-bg)] group-focus-visible:bg-[var(--tile-dark-bg)] group-focus-visible:text-[var(--tile-label-bg)] transition-colors duration-200 ease-out">
        {item.label}
      </span>
    </button>
  );
}

export default function Skills() {
  const sectionRef = useRef(null);
  const scaleBoxRef = useRef(null);
  const scaleStageRef = useRef(null);
  const rackRef = useRef(null);
  const inspectorCardRef = useRef(null);
  const inspectorTlRef = useRef(null);
  const hasMountedRef = useRef(false);
  const [activeItem, setActiveItem] = useState(DEFAULT_ACTIVE);

  // Smooth masked bottom-to-top reveal whenever the active skill changes inside the inspector card.
  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    const card = inspectorCardRef.current;
    if (
      !card ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    if (inspectorTlRef.current) {
      inspectorTlRef.current.kill();
      inspectorTlRef.current = null;
    }

    const iconEl = card.querySelector("[data-inspector-icon]");
    const titleEl = card.querySelector("[data-inspector-title]");
    const valEls = card.querySelectorAll("[data-inspector-val]");

    const tl = gsap.timeline();
    inspectorTlRef.current = tl;

    if (iconEl) {
      tl.fromTo(
        iconEl,
        { y: 10, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.34,
          ease: "power3.out",
          force3D: false,
          clearProps: "transform,opacity",
        },
        0
      );
    }
    if (titleEl) {
      tl.fromTo(
        titleEl,
        { y: 14, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.36,
          ease: "power3.out",
          force3D: false,
          clearProps: "transform,opacity",
        },
        0.03
      );
    }
    if (valEls.length > 0) {
      tl.fromTo(
        valEls,
        { y: 12, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.34,
          stagger: 0.04,
          ease: "power3.out",
          force3D: false,
          clearProps: "transform,opacity",
        },
        0.04
      );
    }

    return () => {
      tl.kill();
      if (inspectorTlRef.current === tl) inspectorTlRef.current = null;
    };
  }, [activeItem.id]);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    let isUnmounted = false;
    const sectionEl = sectionRef.current;
    const scaleBoxEl = scaleBoxRef.current;
    const scaleStageEl = scaleStageRef.current;

    const clearScaleStyles = () => {
      if (scaleStageEl) {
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

    const updateScale = () => {
      clearScaleStyles();
      if (
        window.innerWidth < 1024 ||
        !sectionEl ||
        !scaleBoxEl ||
        !scaleStageEl
      ) {
        return;
      }

      const vh = window.innerHeight;
      const MIN_TOP = 84;
      const MIN_BOT = 24;
      const MIN_PAD = MIN_TOP + MIN_BOT;
      const DEFAULT_PAD = 128;

      const naturalH = scaleStageEl.offsetHeight;
      const rackW = rackRef.current ? rackRef.current.offsetWidth : 0;
      const boxStyle = window.getComputedStyle(scaleBoxEl);
      const padL = parseFloat(boxStyle.paddingLeft) || 0;
      const padR = parseFloat(boxStyle.paddingRight) || 0;
      const availableW = Math.max(1, scaleBoxEl.clientWidth - padL - padR);

      const scaleX = rackW > availableW ? availableW / rackW : 1;
      const needsVerticalScale = naturalH + MIN_PAD > vh;

      if (!needsVerticalScale && scaleX >= 1) {
        if (naturalH + DEFAULT_PAD <= vh) {
          // Tall desktop viewport: preserve original 1x layout and spacing untouched.
          return;
        }
        const extra = vh - naturalH;
        sectionEl.style.paddingTop = `${Math.max(MIN_TOP, Math.round(extra * 0.62))}px`;
        sectionEl.style.paddingBottom = `${Math.max(MIN_BOT, Math.round(extra * 0.38))}px`;
        return;
      }

      const scaleY = needsVerticalScale ? (vh - MIN_PAD) / naturalH : 1;
      const s = Math.max(0.62, Math.min(1, scaleY, scaleX));
      scaleStageEl.style.transform = `scale(${s.toFixed(4)})`;
      scaleStageEl.style.transformOrigin = "top center";
      scaleBoxEl.style.height = `${Math.ceil(naturalH * s)}px`;
      sectionEl.style.paddingTop = `${MIN_TOP}px`;
      sectionEl.style.paddingBottom = `${MIN_BOT}px`;
    };

    const onResize = () => {
      updateScale();
      ScrollTrigger.refresh();
    };

    updateScale();
    window.addEventListener("resize", onResize);

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (isUnmounted) return;
        updateScale();
        ScrollTrigger.refresh();
      });
    }

    const isReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const ctx = gsap.context(() => {
      if (isReduced) return;

      // Keep top corners curved at 28px while rising over dark Gallery, flattening to 0px as Skills docks at viewport top.
      gsap.fromTo(
        sectionRef.current,
        {
          borderTopLeftRadius: 28,
          borderTopRightRadius: 28,
        },
        {
          borderTopLeftRadius: 0,
          borderTopRightRadius: 0,
          ease: "power2.out",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 18%",
            end: "top top",
            scrub: true,
            invalidateOnRefresh: true,
          },
        }
      );

      const q = gsap.utils.selector(sectionRef.current);
      const inspectorExpand = q('[data-skill-expand="inspector"]');
      const inspectorTint = q('[data-skill-tint="inspector"]');
      const inspectorH = q('[data-skill-h="inspector"]');
      const inspectorCard = q("[data-skill-inspector-card]");
      const shadowLines = q("[data-skill-shadow]");
      const labels = q("[data-skill-label]");
      const buttons = q("[data-skill-btn]");

      let skillsPlayed = hasCompletedSkillsEntrance;
      let skillsTl = null;
      let releaseScrollLock = null;

      if (hasCompletedSkillsEntrance) {
        gsap.set([...shadowLines, ...inspectorTint], { opacity: 0 });
      } else {
        // Initial hidden states (randomized sweep delays computed here inside useEffect to avoid SSR mismatch).
        gsap.set([...inspectorExpand, ...inspectorTint], {
          opacity: 0,
          width: "0%",
        });
        gsap.set([...inspectorH, ...inspectorCard], { opacity: 0 });
        gsap.set(labels, { opacity: 0, clipPath: "inset(0 100% 0 0)" });
        gsap.set(buttons, { clipPath: "inset(0 100% 0 0)" });

        skillsTl = gsap.timeline({
          paused: true,
          onComplete: () => {
            hasCompletedSkillsEntrance = true;
            releaseScrollLock?.();
            releaseScrollLock = null;
          },
        });

        // 1. Inspector dotted blueprint frame expands left -> right first.
        skillsTl.to(
          [...inspectorExpand, ...inspectorTint],
          { opacity: 1, duration: 0.12, ease: "power1.out" },
          0.05
        );
        skillsTl.to(
          [...inspectorExpand, ...inspectorTint],
          { width: "100%", duration: 0.6, ease: "power3.inOut" },
          0.05
        );
        skillsTl.to(
          inspectorH,
          { opacity: 1, duration: 0.35, ease: "power2.out" },
          0.15
        );

        // 2. Monospace labels clip open left -> right.
        skillsTl.to(
          labels,
          {
            opacity: 1,
            clipPath: "inset(0 0% 0 0)",
            duration: 0.3,
            stagger: 0.08,
            ease: "power2.out",
            clearProps: "clipPath,opacity",
          },
          0.58
        );

        // 3. Each skill & harness button sweeps left -> right at its own random delay.
        buttons.forEach((btn) => {
          const delay = 0.72 + Math.random() * 0.88;
          skillsTl.to(
            btn,
            {
              clipPath: "inset(0 0% 0 0)",
              duration: 0.44,
              ease: "power3.out",
              clearProps: "clipPath",
            },
            delay
          );
        });

        // 4. Black inspector card fades in while extended blueprint shadow lines & pale tint dissolve out.
        skillsTl.to(
          inspectorCard,
          { opacity: 1, duration: 0.42, ease: "power2.out", clearProps: "opacity" },
          1.22
        );
        skillsTl.to(
          [...shadowLines, ...inspectorTint],
          { opacity: 0, duration: 0.34, ease: "power2.out" },
          1.22
        );
      }

      const startEntrance = () => {
        if (skillsPlayed || !skillsTl) return;
        const jump = getJumpTarget();
        if (jump && jump !== "skills") return;
        skillsPlayed = true;
        releaseScrollLock = lockScrollToSection(sectionRef.current, 3200);
        skillsTl.play(0);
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
      window.removeEventListener("resize", onResize);
      clearScaleStyles();
      ctx.revert();
    };
  }, []);

  const ActiveIcon = activeItem.Icon;

  return (
    <section
      id="skills"
      ref={sectionRef}
      className="relative z-20 min-h-[100svh] w-full bg-white text-black overflow-clip motion-reduce:rounded-t-[28px] flex flex-col items-center justify-center px-6 md:px-10 lg:px-8 xl:px-12 pt-20 pb-14 lg:pt-20 lg:pb-12"
    >
      <h2 className="sr-only">Technologies, Tools &amp; AI Harnesses</h2>
      <div
        ref={scaleBoxRef}
        className="relative z-10 w-full flex justify-center lg:pr-6 xl:pr-8"
      >
        <div
          ref={scaleStageRef}
          className="relative w-full max-w-[1320px] shrink-0 origin-top"
        >
        <span
          data-skill-label
          className="block text-center font-mono text-[11px] tracking-[0.06em] text-black/45 mb-3"
        >
          [ What I Know ]
        </span>

        {/* Centered black spec inspector card framed by persistent dashed blueprint box */}
        <div className="mx-auto w-[336px] sm:w-[404px] lg:w-[444px] relative z-20">
          <div className="relative p-1.5">
            <div
              data-skill-tint="inspector"
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-full bg-[#FBFDF9] motion-reduce:hidden"
            />

            {/* Persistent inner dashed perimeter + 4 corner dots; extended shadow lines dissolve after entrance */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-20"
            >
              <span
                data-skill-shadow
                data-skill-h="inspector"
                className="absolute top-0 -left-[100vw] -right-[100vw] border-t border-dashed border-black/[0.12] motion-reduce:hidden"
              />
              <span
                data-skill-shadow
                data-skill-h="inspector"
                className="absolute bottom-0 -left-[100vw] -right-[100vw] border-b border-dashed border-black/[0.12] motion-reduce:hidden"
              />

              <div
                data-skill-expand="inspector"
                className="absolute inset-y-0 left-0 w-full"
              >
                <span
                  data-skill-shadow
                  className="absolute left-0 -top-[100vh] -bottom-[100vh] border-l border-dashed border-black/[0.12] motion-reduce:hidden"
                />
                <span
                  data-skill-shadow
                  className="absolute right-0 -top-[100vh] -bottom-[100vh] border-r border-dashed border-black/[0.12] motion-reduce:hidden"
                />
                <span className="absolute inset-0 border border-dashed border-black/55" />
                <span className="absolute -top-[2.5px] -left-[2.5px] h-[5px] w-[5px] bg-black" />
                <span className="absolute -top-[2.5px] -right-[2.5px] h-[5px] w-[5px] bg-black" />
                <span className="absolute -bottom-[2.5px] -left-[2.5px] h-[5px] w-[5px] bg-black" />
                <span className="absolute -bottom-[2.5px] -right-[2.5px] h-[5px] w-[5px] bg-black" />
              </div>
            </div>

            <div
              ref={inspectorCardRef}
              data-skill-inspector-card
              className="relative z-10 bg-black text-white p-6 min-h-[224px] lg:min-h-[228px] xl:min-h-[244px] flex flex-col justify-between"
            >
              <div
                className="text-white overflow-hidden"
                style={{ "--tile-icon-bg": "#000000" }}
              >
                <span data-inspector-icon className="inline-flex">
                  <ActiveIcon size={26} stroke={1.85} aria-hidden="true" />
                </span>
              </div>

              <div className="mt-4 flex items-end justify-between gap-4">
                <span className="overflow-hidden inline-flex">
                  <span
                    data-inspector-title
                    className="font-mono text-[11px] tracking-[0.08em] text-white/90 uppercase [writing-mode:vertical-rl] rotate-180 leading-none select-none inline-block"
                  >
                    {activeItem.label}
                  </span>
                </span>

                <dl className="grid grid-cols-[auto_minmax(160px,1fr)] gap-x-5 gap-y-2 text-xs leading-[1.35]">
                  <dt className="text-right font-bold uppercase tracking-[0.04em] text-white">
                    USED IN
                  </dt>
                  <dd className="text-white/60 overflow-hidden">
                    <span data-inspector-val className="block">
                      {activeItem.usedIn}
                    </span>
                  </dd>

                  <dt className="text-right font-bold uppercase tracking-[0.04em] text-white">
                    PROFICIENCY
                  </dt>
                  <dd className="text-white/60 overflow-hidden">
                    <span data-inspector-val className="block">
                      {activeItem.proficiency}
                    </span>
                  </dd>

                  <dt className="text-right font-bold uppercase tracking-[0.04em] text-white">
                    CATEGORY
                  </dt>
                  <dd className="text-white/60 overflow-hidden">
                    <span data-inspector-val className="block">
                      {activeItem.category}
                    </span>
                  </dd>

                  <dt className="text-right font-bold uppercase tracking-[0.04em] text-white">
                    FEATURED IN
                  </dt>
                  <dd className="text-white/60 min-h-[4.05em]">
                    {activeItem.featuredIn.map((proj) => (
                      <span key={proj} className="block overflow-hidden">
                        <span data-inspector-val className="block">
                          {proj}
                        </span>
                      </span>
                    ))}
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        {/* Stepped 4-row colored skill button rack snapped to a 21×4 modular grid (44px lg / 54px xl / 58px 2xl) */}
        <div
          ref={rackRef}
          className="relative mt-6 lg:mt-6 mx-auto flex flex-wrap justify-center gap-2.5 lg:grid lg:w-fit lg:grid-cols-[repeat(21,44px)] lg:grid-rows-[repeat(4,44px)] xl:grid-cols-[repeat(21,54px)] xl:grid-rows-[repeat(4,54px)] 2xl:grid-cols-[repeat(21,58px)] 2xl:grid-rows-[repeat(4,58px)] lg:gap-0"
        >
          {SKILLS.map((item) => (
            <div
              key={item.id}
              style={{ gridColumn: `${item.col} / span 3`, gridRow: item.row }}
            >
              <SkillTileButton
                item={item}
                isActive={activeItem.id === item.id}
                onSelect={setActiveItem}
              />
            </div>
          ))}

          <span
            data-skill-label
            aria-hidden="true"
            style={{ gridColumn: "20 / span 2", gridRow: 2 }}
            className="hidden lg:flex items-center justify-end pr-1 pointer-events-none font-mono text-[11px] tracking-[0.06em] text-black/80"
          >
            [ 04 ]
          </span>
        </div>

        {/* Favorite AI harnesses */}
        <div className="mt-10 lg:mt-12 xl:mt-14 flex flex-col items-center">
          <span
            data-skill-label
            className="font-mono text-[11px] tracking-[0.06em] text-black/45 mb-4 lg:mb-5"
          >
            [ Favorite harnesses ]
          </span>

          <div className="flex flex-wrap items-start justify-center gap-6 sm:gap-10">
            {HARNESSES.map((harness, idx) =>
              idx === 0 ? (
                <div key={harness.id} className="flex flex-col items-start">
                  <SkillTileButton
                    item={harness}
                    isActive={activeItem.id === harness.id}
                    onSelect={setActiveItem}
                  />
                  <span
                    data-skill-label
                    aria-hidden="true"
                    className="font-mono text-[11px] tracking-[0.06em] text-black/80 mt-2.5"
                  >
                    [ 05 ]
                  </span>
                </div>
              ) : (
                <SkillTileButton
                  key={harness.id}
                  item={harness}
                  isActive={activeItem.id === harness.id}
                  onSelect={setActiveItem}
                />
              )
            )}
          </div>
        </div>
        </div>
      </div>
    </section>
  );
}
