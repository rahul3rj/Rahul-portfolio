"use client";

import { useEffect } from "react";
import { initUiSounds, playUiSound, unlockUiSounds } from "@/lib/uiSound";

const HOVER_SELECTOR =
  'a[href], button, [role="button"], [role="link"], [data-sound]';
const CLICK_SELECTOR =
  'a[href], button, [role="button"], [role="link"], input, textarea, select, label, [data-sound]';
const UNLOCK_EVENTS = [
  "pointerdown",
  "pointerup",
  "mousedown",
  "touchstart",
  "keydown",
  "click",
];

function isDisabled(el) {
  return (
    el.matches(":disabled") ||
    el.getAttribute("aria-disabled") === "true" ||
    el.getAttribute("data-sound") === "none"
  );
}

export default function UiSoundEffects() {
  useEffect(() => {
    initUiSounds();

    let lastHoverKey = null;

    const onGestureUnlock = () => {
      unlockUiSounds();
    };

    const onPageShow = () => {
      initUiSounds();
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        initUiSounds();
      }
    };

    const onPointerOver = (e) => {
      if (e.pointerType !== "mouse") return;
      const target =
        e.target instanceof Element ? e.target.closest(HOVER_SELECTOR) : null;
      if (
        !target ||
        isDisabled(target) ||
        target.getAttribute("data-sound-hover") === "none"
      ) {
        return;
      }

      const hoverKey = target.closest("[data-sound-hover-group]") || target;
      if (hoverKey === lastHoverKey) return;

      lastHoverKey = hoverKey;
      playUiSound("hover");
    };

    const onPointerOut = (e) => {
      if (e.pointerType !== "mouse" || !lastHoverKey) return;
      if (
        !(e.relatedTarget instanceof Node) ||
        !lastHoverKey.contains(e.relatedTarget)
      ) {
        lastHoverKey = null;
      }
    };

    const onClick = (e) => {
      if (e.button !== 0) return;
      const target =
        e.target instanceof Element ? e.target.closest(CLICK_SELECTOR) : null;
      if (!target || isDisabled(target)) return;

      const explicit =
        target.getAttribute("data-sound") ||
        target.closest("[data-sound]")?.getAttribute("data-sound");
      if (explicit === "none") return;

      playUiSound(explicit === "back" ? "back" : "click");
    };

    for (const evt of UNLOCK_EVENTS) {
      window.addEventListener(evt, onGestureUnlock, {
        capture: true,
        passive: true,
      });
    }
    window.addEventListener("pageshow", onPageShow);
    document.addEventListener("visibilitychange", onVisibilityChange);
    document.addEventListener("pointerover", onPointerOver, { passive: true });
    document.addEventListener("pointerout", onPointerOut, { passive: true });
    document.addEventListener("click", onClick, true);

    return () => {
      for (const evt of UNLOCK_EVENTS) {
        window.removeEventListener(evt, onGestureUnlock, true);
      }
      window.removeEventListener("pageshow", onPageShow);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      document.removeEventListener("pointerover", onPointerOver);
      document.removeEventListener("pointerout", onPointerOut);
      document.removeEventListener("click", onClick, true);
    };
  }, []);

  return null;
}
