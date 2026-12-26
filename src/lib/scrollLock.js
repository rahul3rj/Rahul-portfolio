import gsap from "gsap";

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

let jumpTarget = null;
let jumpTimer = null;
let lenisInstance = null;
let activeUnlock = null;

export function setLenisInstance(instance) {
  lenisInstance = instance;
}

export function getLenisInstance() {
  return lenisInstance;
}

export function setJumpTarget(secId, durationMs = 1200) {
  activeUnlock?.();
  jumpTarget = secId;
  if (typeof window === "undefined") return;
  if (jumpTimer) window.clearTimeout(jumpTimer);
  jumpTimer = window.setTimeout(() => {
    if (jumpTarget === secId) jumpTarget = null;
    jumpTimer = null;
  }, durationMs);
}

export function getJumpTarget() {
  return jumpTarget;
}

export function releaseActiveScrollLock() {
  activeUnlock?.();
}

/**
 * Smoothly aligns the viewport to `target` (DOM Element or Y coordinate) and temporarily locks
 * scroll input while a one-time section entrance animation plays. Returns an idempotent unlock function.
 */
export function lockScrollToSection(target, maxDurationMs = 3000) {
  if (target == null || typeof window === "undefined") return () => {};

  const rawTargetY =
    typeof target === "number"
      ? target
      : target.getBoundingClientRect().top + window.scrollY;
  if (!Number.isFinite(rawTargetY)) return () => {};

  activeUnlock?.();

  const lenis = getLenisInstance();
  const maxScroll = lenis
    ? lenis.limit
    : Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  const targetY = Math.max(0, Math.min(Math.round(rawTargetY), maxScroll));

  let unlocked = false;
  let aligned = false;
  let alignTween = null;

  const prevent = (e) => {
    if (e.cancelable) e.preventDefault();
  };

  const preventKey = (e) => {
    if (SCROLL_KEYS.has(e.key) || SCROLL_KEYS.has(e.code)) {
      e.preventDefault();
    }
  };

  const guardScroll = () => {
    if (!aligned || unlocked) return;
    if (Math.abs(window.scrollY - targetY) > 1) {
      const activeLenis = getLenisInstance();
      if (activeLenis) {
        if (Math.abs(activeLenis.targetScroll - targetY) < 0.01) {
          activeLenis.targetScroll = targetY + 1;
        }
        activeLenis.scrollTo(targetY, { immediate: true, force: true });
      } else {
        window.scrollTo(0, targetY);
      }
    }
  };

  window.addEventListener("wheel", prevent, { passive: false, capture: true });
  window.addEventListener("touchmove", prevent, {
    passive: false,
    capture: true,
  });
  window.addEventListener("keydown", preventKey, {
    passive: false,
    capture: true,
  });
  window.addEventListener("scroll", guardScroll, { passive: true });

  if (lenis) {
    lenis.lock();
    const currentY = lenis.animatedScroll;
    if (Math.abs(currentY - targetY) <= 0.5) {
      aligned = true;
      if (Math.abs(lenis.targetScroll - targetY) < 0.01) {
        lenis.targetScroll = targetY + 1;
      }
      lenis.scrollTo(targetY, { immediate: true, force: true });
    } else {
      if (Math.abs(lenis.targetScroll - targetY) < 0.01) {
        lenis.targetScroll = currentY;
      }
      lenis.scrollTo(targetY, {
        lerp: 0.16,
        force: true,
        onComplete: () => {
          if (!unlocked) aligned = true;
        },
      });
    }
  } else if (Math.abs(window.scrollY - targetY) <= 0.5) {
    aligned = true;
    window.scrollTo(0, targetY);
  } else {
    const proxy = { y: window.scrollY };
    alignTween = gsap.to(proxy, {
      y: targetY,
      duration: 0.35,
      ease: "power3.out",
      onUpdate: () => {
        if (!unlocked) window.scrollTo(0, Math.round(proxy.y));
      },
      onComplete: () => {
        aligned = true;
        if (!unlocked) window.scrollTo(0, targetY);
      },
    });
  }

  const unlock = () => {
    if (unlocked) return;
    unlocked = true;
    if (activeUnlock === unlock) activeUnlock = null;
    window.clearTimeout(timer);
    alignTween?.kill();
    window.removeEventListener("wheel", prevent, { capture: true });
    window.removeEventListener("touchmove", prevent, { capture: true });
    window.removeEventListener("keydown", preventKey, { capture: true });
    window.removeEventListener("scroll", guardScroll);
    const activeLenis = getLenisInstance();
    if (activeLenis) {
      if (!aligned) activeLenis.reset();
      activeLenis.unlock();
    }
  };

  const timer = window.setTimeout(unlock, maxDurationMs);
  activeUnlock = unlock;

  return unlock;
}
