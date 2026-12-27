"use client";

import { useEffect, useRef } from "react";

const INTERACTIVE_SELECTOR =
  'a[href], button:not(:disabled), [role="button"], [role="link"], label[for], select, summary, .cursor-pointer';
const TEXT_SELECTOR =
  'input:not([type="button"]):not([type="submit"]):not([type="reset"]):not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="color"]), textarea, [contenteditable="true"], p, h1, h2, h3, h4, h5, h6, li, dt, dd, blockquote';

function resolveCursorState(target) {
  if (!(target instanceof Element)) return "default";
  if (target.closest("object, iframe, embed")) return "native";
  if (target.closest('button:disabled, [aria-disabled="true"]')) {
    return "default";
  }
  if (target.closest(".cursor-grab, .cursor-grabbing")) return "grab";
  if (target.closest(INTERACTIVE_SELECTOR)) return "hover";
  if (target.closest(".select-none")) return "default";
  if (target.closest(TEXT_SELECTOR)) return "text";
  return "default";
}

export default function CustomCursor() {
  const rootRef = useRef(null);
  const innerRef = useRef(null);
  const defaultRef = useRef(null);
  const hoverRef = useRef(null);
  const textRef = useRef(null);
  const grabRef = useRef(null);

  useEffect(() => {
    const root = rootRef.current;
    const inner = innerRef.current;
    if (!root || !inner) return;

    const mq = window.matchMedia("(pointer: fine)");
    const docEl = document.documentElement;
    const svgMap = {
      default: defaultRef.current,
      hover: hoverRef.current,
      text: textRef.current,
      grab: grabRef.current,
    };

    let activeState = "default";
    let isVisible = false;
    let lastX = 0;
    let lastY = 0;
    let scrollRaf = 0;

    const setSvgState = (next) => {
      if (next === activeState) return;
      activeState = next;
      if (next === "native") return;
      for (const [key, el] of Object.entries(svgMap)) {
        if (!el) continue;
        if (key === next) {
          el.classList.remove("hidden");
          el.classList.add("block");
        } else {
          el.classList.remove("block");
          el.classList.add("hidden");
        }
      }
    };

    const syncOpacity = () => {
      root.style.opacity =
        isVisible && activeState !== "native" ? "1" : "0";
    };

    const hideCursor = (deactivate = false) => {
      isVisible = false;
      root.style.opacity = "0";
      inner.style.transform = "scale(1)";
      if (deactivate) {
        docEl.classList.remove("custom-cursor-active");
      }
    };

    const onPointerMove = (e) => {
      if (!mq.matches || e.pointerType !== "mouse") {
        hideCursor(true);
        return;
      }

      lastX = e.clientX;
      lastY = e.clientY;
      root.style.transform = `translate3d(${lastX}px, ${lastY}px, 0)`;

      if (!docEl.classList.contains("custom-cursor-active")) {
        docEl.classList.add("custom-cursor-active");
      }

      isVisible = true;
      setSvgState(resolveCursorState(e.target));
      syncOpacity();
    };

    const onPointerDown = (e) => {
      if (!mq.matches || e.pointerType !== "mouse" || e.button !== 0) return;
      inner.style.transform = "scale(0.86)";
    };

    const onPointerUp = () => {
      inner.style.transform = "scale(1)";
    };

    const onMouseLeave = () => {
      hideCursor(false);
    };

    const onBlur = () => {
      hideCursor(false);
    };

    const onScroll = () => {
      if (!isVisible || scrollRaf) return;
      scrollRaf = window.requestAnimationFrame(() => {
        scrollRaf = 0;
        if (!isVisible) return;
        const el = document.elementFromPoint(lastX, lastY);
        setSvgState(resolveCursorState(el));
        syncOpacity();
      });
    };

    const onMqChange = (e) => {
      if (!e.matches) {
        hideCursor(true);
      }
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    window.addEventListener("pointercancel", onPointerUp, { passive: true });
    docEl.addEventListener("mouseleave", onMouseLeave);
    window.addEventListener("blur", onBlur);
    window.addEventListener("scroll", onScroll, { passive: true });
    mq.addEventListener("change", onMqChange);

    return () => {
      if (scrollRaf) window.cancelAnimationFrame(scrollRaf);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      docEl.removeEventListener("mouseleave", onMouseLeave);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("scroll", onScroll);
      mq.removeEventListener("change", onMqChange);
      docEl.classList.remove("custom-cursor-active");
    };
  }, []);

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-[9999] select-none will-change-transform opacity-0"
    >
      <div
        ref={innerRef}
        className="origin-top-left transition-transform duration-100 ease-out motion-reduce:transition-none"
      >
        <svg
          ref={defaultRef}
          width="27"
          height="27"
          viewBox="0 0 27 27"
          fill="none"
          shapeRendering="geometricPrecision"
          className="block -translate-x-[2px] -translate-y-[2px]"
        >
          <path
            fill="#518135"
            d="M3 0L27 24L24 27L0 3ZM9 0L12 3L9 6L6 3ZM15 0L18 3L15 6L12 3ZM21 0L24 3L21 6L18 3ZM3 6L6 9L3 12L0 9ZM3 12L6 15L3 18L0 15ZM3 18L6 21L3 24L0 21Z"
          />
        </svg>

        <svg
          ref={hoverRef}
          width="27"
          height="27"
          viewBox="0 0 27 27"
          fill="none"
          shapeRendering="geometricPrecision"
          className="hidden -translate-x-[2px] -translate-y-[2px]"
        >
          <path
            fill="#518135"
            fillRule="evenodd"
            d="M3 0L6 3L9 0L12 3L15 0L18 3L15 6L12 9L15 12L12 15L9 12L6 15L3 18L0 15L3 12L0 9L3 6L0 3ZM8 6L10 8L8 10L6 8Z"
          />
          <path fill="#67914E" d="M19 16L22 19L19 22L16 19Z" />
          <path fill="#518135" d="M24 22L26 24L24 26L22 24Z" />
        </svg>

        <svg
          ref={textRef}
          width="26"
          height="26"
          viewBox="0 0 26 26"
          fill="none"
          shapeRendering="geometricPrecision"
          className="hidden -translate-x-[13px] -translate-y-[13px]"
        >
          <path
            fill="#518135"
            d="M9 1L11 3L9 5L7 3ZM13 1L15 3L13 5L11 3ZM17 1L19 3L17 5L15 3ZM12 4H14V22H12ZM9 21L11 23L9 25L7 23ZM13 21L15 23L13 25L11 23ZM17 21L19 23L17 25L15 23Z"
          />
          <path fill="#67914E" d="M13 11L15 13L13 15L11 13Z" />
        </svg>

        <svg
          ref={grabRef}
          width="26"
          height="26"
          viewBox="0 0 26 26"
          fill="none"
          shapeRendering="geometricPrecision"
          className="hidden -translate-x-[13px] -translate-y-[13px]"
        >
          <path
            fill="#518135"
            d="M13 2L16 5L13 8L10 5ZM21 10L24 13L21 16L18 13ZM13 18L16 21L13 24L10 21ZM5 10L8 13L5 16L2 13Z"
          />
          <path fill="#67914E" d="M13 11L15 13L13 15L11 13Z" />
        </svg>
      </div>
    </div>
  );
}
