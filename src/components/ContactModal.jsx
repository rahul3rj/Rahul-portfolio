"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import gsap from "gsap";
import { IconArrowLeft, IconArrowUpRight } from "@tabler/icons-react";
import { getLenisInstance, releaseActiveScrollLock } from "@/lib/scrollLock";
import { playUiSound } from "@/lib/uiSound";

const CELL = 6;
const COLS = 22; // 22 * 6 = 132px submit button width; 6 * 6 = 36px height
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

function GmailIcon() {
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      className="block shrink-0"
    >
      <path fill="#4285F4" d="M2 18.1V8.6l4.5 3.4v7.5H3.4A1.4 1.4 0 0 1 2 18.1Z" />
      <path fill="#34A853" d="M17.5 19.5V12L22 8.6v9.5a1.4 1.4 0 0 1-1.4 1.4h-3.1Z" />
      <path fill="#EA4335" d="M6.5 6.4L12 10.6l5.5-4.2V12L12 16.2L6.5 12V6.4Z" />
      <path fill="#C5221F" d="M2 6.8c0-1.65 1.88-2.6 3.2-1.6L6.5 6.4V12L2 8.6V6.8Z" />
      <path fill="#FBBC04" d="M22 6.8c0-1.65-1.88-2.6-3.2-1.6L17.5 6.4V12L22 8.6V6.8Z" />
    </svg>
  );
}

function OutlookIcon() {
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      className="block shrink-0"
    >
      <path fill="#0078D4" d="M9 7h12a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H9V7Z" />
      <path fill="#28A8EA" d="M9 7l6.5 4.9L22 7H9Z" />
      <path fill="#50D9FF" d="M15.5 11.9L22 17V7l-6.5 4.9Z" />
      <rect x="2" y="6" width="11.5" height="12" rx="1.5" fill="#0364B8" />
      <circle
        cx="7.75"
        cy="12"
        r="3"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="1.65"
      />
    </svg>
  );
}

function YahooIcon() {
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      className="block shrink-0"
    >
      <rect x="2" y="2" width="20" height="20" rx="4.5" fill="#6001D2" />
      <path
        fill="#FFFFFF"
        d="M5.6 7.5h2.55L10 11.8l1.85-4.3h2.45l-3.25 6.85V17H8.85v-2.65L5.6 7.5Z"
      />
      <path fill="#FFFFFF" d="M15.85 7.2l2.55.55-1.65 5.45-1.95-.42L15.85 7.2Z" />
      <circle cx="15.3" cy="15.65" r="1.25" fill="#FFFFFF" />
    </svg>
  );
}

function AppleMailIcon() {
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      className="block shrink-0"
    >
      <rect x="2" y="2" width="20" height="20" rx="5" fill="#1B8AF7" />
      <rect x="5" y="7" width="14" height="10" rx="1.2" fill="#FFFFFF" />
      <path
        d="M5.4 7.7L12 12.6l6.6-4.9"
        fill="none"
        stroke="#1B8AF7"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const RECIPIENT_EMAIL = "rahul9rj@gmail.com";
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const EMAIL_PLATFORMS = [
  {
    id: "gmail",
    name: "Gmail",
    mode: "web",
    Icon: GmailIcon,
    buildUrl: ({ subject, body }) =>
      `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
        RECIPIENT_EMAIL
      )}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`,
  },
  {
    id: "outlook",
    name: "Outlook",
    mode: "system",
    Icon: OutlookIcon,
    buildUrl: ({ subject, body }) =>
      `mailto:${RECIPIENT_EMAIL}?subject=${encodeURIComponent(
        subject
      )}&body=${encodeURIComponent(body)}`,
  },
  {
    id: "yahoo",
    name: "Yahoo Mail",
    mode: "web",
    Icon: YahooIcon,
    buildUrl: ({ subject, body }) =>
      `https://compose.mail.yahoo.com/?to=${encodeURIComponent(
        RECIPIENT_EMAIL
      )}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(
        body
      )}`,
  },
  {
    id: "apple",
    name: "Apple Mail",
    mode: "system",
    Icon: AppleMailIcon,
    buildUrl: ({ subject, body }) =>
      `mailto:${RECIPIENT_EMAIL}?subject=${encodeURIComponent(
        subject
      )}&body=${encodeURIComponent(body)}`,
  },
];

const EMPTY_FORM = {
  name: "",
  email: "",
  website: "",
  message: "",
};

const EMPTY_INVALID = {
  name: false,
  email: false,
};

const INPUT_CLASS =
  "w-full rounded-none bg-[#EBEBEB] px-4 font-sans font-normal text-xs sm:text-[13px] text-black placeholder:text-[#8E8E8E] focus:bg-[#E5E5E5] focus:outline-none focus:ring-1 focus:ring-black/30 transition-colors";

export default function ContactModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [step, setStep] = useState("form");
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [validationError, setValidationError] = useState("");
  const [invalidFields, setInvalidFields] = useState(EMPTY_INVALID);
  const [selectedPlatform, setSelectedPlatform] = useState(null);
  const [lockedHeight, setLockedHeight] = useState(null);

  const backdropRef = useRef(null);
  const frameRef = useRef(null);
  const stageRef = useRef(null);
  const firstInputRef = useRef(null);
  const emailInputRef = useRef(null);
  const firstProviderRef = useRef(null);
  const eyebrowRef = useRef(null);
  const rowRefs = useRef([]);
  const trailRefs = useRef([]);
  const activeTlRef = useRef(null);
  const stepTlRef = useRef(null);
  const submitTlRef = useRef(null);
  const isClosingRef = useRef(false);
  const isOpenRef = useRef(false);
  const isTransitioningStepRef = useRef(false);
  const stepDirRef = useRef(null);
  const reducedMotionRef = useRef(false);
  const previouslyFocusedRef = useRef(null);
  const shouldRestoreFocusRef = useRef(false);
  const closeTimerRef = useRef(null);

  useEffect(() => {
    isOpenRef.current = isOpen;
  }, [isOpen]);

  // Listen globally for Navbar "GET IN TOUCH" triggers.
  useEffect(() => {
    const onOpen = () => {
      if (isOpenRef.current) return;
      const active = document.activeElement;
      previouslyFocusedRef.current = active;
      shouldRestoreFocusRef.current = Boolean(
        active?.matches?.(":focus-visible")
      );
      isClosingRef.current = false;
      isTransitioningStepRef.current = false;
      stepDirRef.current = null;
      setStep("form");
      setValidationError("");
      setInvalidFields(EMPTY_INVALID);
      setSelectedPlatform(null);
      setLockedHeight(null);
      setIsOpen(true);
    };
    window.addEventListener("open-contact-modal", onOpen);
    return () => window.removeEventListener("open-contact-modal", onOpen);
  }, []);

  const finishClose = useCallback(() => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    activeTlRef.current?.kill();
    activeTlRef.current = null;
    stepTlRef.current?.kill();
    stepTlRef.current = null;
    isClosingRef.current = false;
    isTransitioningStepRef.current = false;
    stepDirRef.current = null;
    setIsOpen(false);
    setStep("form");
    setFormData(EMPTY_FORM);
    setValidationError("");
    setInvalidFields(EMPTY_INVALID);
    setSelectedPlatform(null);
    setLockedHeight(null);

    const prev = previouslyFocusedRef.current;
    const shouldRestore = shouldRestoreFocusRef.current;
    previouslyFocusedRef.current = null;
    shouldRestoreFocusRef.current = false;
    if (shouldRestore && prev && typeof prev.focus === "function") {
      prev.focus();
    }
  }, []);

  const handleClose = useCallback(() => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;

    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    stepTlRef.current?.kill();
    stepTlRef.current = null;

    const frame = frameRef.current;
    if (reducedMotionRef.current || !frame) {
      finishClose();
      return;
    }

    activeTlRef.current?.kill();
    const q = gsap.utils.selector(frame);
    const card = q("[data-modal-card]");
    const wireLines = q("[data-modal-wire-line]");
    const hLines = q("[data-modal-h]");
    const expand = q("[data-modal-expand]");
    const tint = q("[data-modal-tint]");
    const content = q(
      "[data-modal-stage], [data-modal-stagger], [data-modal-field], [data-modal-submit], [data-modal-eyebrow]"
    );

    const tl = gsap.timeline({
      onComplete: finishClose,
    });
    activeTlRef.current = tl;

    // 1. Fade inner content out cleanly.
    tl.to(content, { opacity: 0, duration: 0.16, ease: "power2.in" }, 0);

    // 2. Re-emerge blueprint dotted lines & tint while white card dissolves.
    tl.to(
      [...wireLines, ...hLines, ...tint],
      { opacity: 1, duration: 0.16, ease: "power2.out" },
      0.08
    );
    tl.to(card, { opacity: 0, duration: 0.18, ease: "power2.in" }, 0.08);

    // 3. Collapse dotted box & right corner squares right -> left.
    tl.to(
      [...expand, ...tint],
      { width: "0%", duration: 0.34, ease: "power3.inOut" },
      0.24
    );
    tl.to(hLines, { opacity: 0, duration: 0.28, ease: "power2.in" }, 0.24);

    // 4. Dissolve backdrop and remaining wireframe origin.
    tl.to(
      backdropRef.current,
      { opacity: 0, duration: 0.24, ease: "power2.inOut" },
      0.4
    );
    tl.to(
      [...expand, ...tint],
      { opacity: 0, duration: 0.12, ease: "power1.in" },
      0.48
    );
  }, [finishClose]);

  // Lock background scroll (Lenis-native), trap focus, handle Escape, and run blueprint entrance.
  useEffect(() => {
    if (!isOpen) return;

    reducedMotionRef.current = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    releaseActiveScrollLock();
    const lenis = getLenisInstance();
    lenis?.lock();

    const onWheelOrTouch = (e) => {
      if (e.target?.closest?.("textarea")) return;
      if (e.cancelable) e.preventDefault();
    };

    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        playUiSound("back");
        handleClose();
        return;
      }
      if (e.key !== "Tab" || !frameRef.current) return;

      const focusables = frameRef.current.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (focusables.length === 0) return;

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey) {
        if (
          document.activeElement === first ||
          !frameRef.current.contains(document.activeElement)
        ) {
          e.preventDefault();
          last.focus();
        }
      } else if (
        document.activeElement === last ||
        !frameRef.current.contains(document.activeElement)
      ) {
        e.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("wheel", onWheelOrTouch, {
      passive: false,
      capture: true,
    });
    window.addEventListener("touchmove", onWheelOrTouch, {
      passive: false,
      capture: true,
    });
    window.addEventListener("keydown", onKeyDown, true);

    const ctx = gsap.context(() => {
      if (reducedMotionRef.current) {
        firstInputRef.current?.focus();
        return;
      }

      const q = gsap.utils.selector(frameRef.current);
      const card = q("[data-modal-card]");
      const wireLines = q("[data-modal-wire-line]");
      const hLines = q("[data-modal-h]");
      const expand = q("[data-modal-expand]");
      const tint = q("[data-modal-tint]");
      const staggerItems = q("[data-modal-stagger]");
      const fields = q("[data-modal-field]");
      const submitBtn = q("[data-modal-submit]");
      const eyebrow = q("[data-modal-eyebrow]");

      gsap.set(backdropRef.current, { opacity: 0 });
      gsap.set(card, { opacity: 0 });
      gsap.set(hLines, { opacity: 0 });
      gsap.set([...expand, ...tint], { opacity: 0, width: "0%" });
      gsap.set(wireLines, { opacity: 1 });
      gsap.set([...staggerItems, ...fields], { opacity: 0, y: 8 });
      gsap.set(submitBtn, { opacity: 0 });
      gsap.set(eyebrow, { opacity: 0, clipPath: "inset(0 100% 0 0)" });

      const openTl = gsap.timeline({
        onComplete: () => {
          activeTlRef.current = null;
          if (!isClosingRef.current) {
            firstInputRef.current?.focus();
          }
        },
      });
      activeTlRef.current = openTl;

      // 1. Blurred dark backdrop fades in.
      openTl.to(
        backdropRef.current,
        { opacity: 1, duration: 0.24, ease: "power2.out" },
        0
      );

      // 2. Blueprint dotted box sweeps left -> right dragging right corner dots.
      openTl.to(
        [...expand, ...tint],
        { opacity: 1, duration: 0.1, ease: "power1.out" },
        0.04
      );
      openTl.to(
        [...expand, ...tint],
        { width: "100%", duration: 0.44, ease: "power3.inOut" },
        0.04
      );
      openTl.to(hLines, { opacity: 1, duration: 0.26, ease: "power2.out" }, 0.1);

      // 3. White card fades in while dashed lines & tint dissolve (4 outer white corner squares persist).
      openTl.to(
        card,
        {
          opacity: 1,
          duration: 0.24,
          ease: "power2.out",
          clearProps: "opacity",
        },
        0.44
      );
      openTl.to(
        [...wireLines, ...hLines, ...tint],
        { opacity: 0, duration: 0.26, ease: "power2.out" },
        0.44
      );

      // 4. Staggered reveal of heading, close button, inputs, submit button, and eyebrow.
      openTl.to(
        staggerItems,
        {
          y: 0,
          opacity: 1,
          duration: 0.26,
          stagger: 0.05,
          ease: "power2.out",
          clearProps: "transform,opacity",
        },
        0.5
      );
      openTl.to(
        fields,
        {
          y: 0,
          opacity: 1,
          duration: 0.24,
          stagger: 0.045,
          ease: "power2.out",
          clearProps: "transform,opacity",
        },
        0.54
      );
      openTl.to(
        submitBtn,
        {
          opacity: 1,
          duration: 0.22,
          ease: "power2.out",
          clearProps: "opacity",
        },
        0.72
      );
      openTl.to(
        eyebrow,
        {
          opacity: 1,
          clipPath: "inset(0 0% 0 0)",
          duration: 0.26,
          ease: "power2.out",
          clearProps: "clipPath,opacity",
        },
        0.74
      );
    }, frameRef);

    return () => {
      if (closeTimerRef.current) {
        window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
      activeTlRef.current?.kill();
      activeTlRef.current = null;
      stepTlRef.current?.kill();
      stepTlRef.current = null;
      window.removeEventListener("wheel", onWheelOrTouch, { capture: true });
      window.removeEventListener("touchmove", onWheelOrTouch, {
        capture: true,
      });
      window.removeEventListener("keydown", onKeyDown, true);
      getLenisInstance()?.unlock();
      ctx.revert();
    };
  }, [isOpen, handleClose]);

  // Re-bind the green pixel hover sweep whenever Step 1 is mounted (including after returning from Step 2).
  useEffect(() => {
    if (!isOpen || step !== "form") return;

    const ctx = gsap.context(() => {
      const btnTl = gsap.timeline({ paused: true });
      PIXEL_ROWS.forEach((row, i) => {
        const frontSteps = COLS - row.length;
        const trailSteps = COLS - TRAIL_ROWS[i].length;
        const start = i * 0.012;
        btnTl.to(
          rowRefs.current[i],
          { x: frontSteps * CELL, duration: 0.22, ease: `steps(${frontSteps})` },
          start
        );
        btnTl.to(
          trailRefs.current[i],
          { x: trailSteps * CELL, duration: 0.22, ease: `steps(${trailSteps})` },
          start + 0.024
        );
      });
      submitTlRef.current = btnTl;
    }, frameRef);

    return () => {
      submitTlRef.current = null;
      ctx.revert();
    };
  }, [isOpen, step]);

  // Incoming horizontal sweep transition between Step 1 (form) and Step 2 (platform picker).
  useEffect(() => {
    if (!isOpen || stepDirRef.current === null) return;
    const dir = stepDirRef.current;
    stepDirRef.current = null;

    const stage = stageRef.current;
    if (!stage || reducedMotionRef.current) {
      isTransitioningStepRef.current = false;
      if (dir === "forward") {
        firstProviderRef.current?.focus();
      } else {
        firstInputRef.current?.focus();
      }
      return;
    }

    stepTlRef.current?.kill();
    const tl = gsap.timeline({
      onComplete: () => {
        stepTlRef.current = null;
        isTransitioningStepRef.current = false;
        if (isClosingRef.current) return;
        if (dir === "forward") {
          firstProviderRef.current?.focus();
        } else {
          firstInputRef.current?.focus();
        }
      },
    });
    stepTlRef.current = tl;

    if (dir === "forward") {
      tl.fromTo(
        stage,
        { x: -40, opacity: 0 },
        {
          x: 0,
          opacity: 1,
          duration: 0.36,
          ease: "power3.out",
          clearProps: "transform,opacity",
        },
        0
      );
      const providers = stage.querySelectorAll("[data-modal-provider]");
      if (providers.length > 0) {
        tl.fromTo(
          providers,
          { x: -10, opacity: 0 },
          {
            x: 0,
            opacity: 1,
            duration: 0.28,
            stagger: 0.04,
            ease: "power2.out",
            clearProps: "transform,opacity",
          },
          0.08
        );
      }
    } else {
      tl.fromTo(
        stage,
        { x: 40, opacity: 0 },
        {
          x: 0,
          opacity: 1,
          duration: 0.34,
          ease: "power3.out",
          clearProps: "transform,opacity",
        },
        0
      );
    }
  }, [isOpen, step]);

  const handleSubmitHoverEnter = () => {
    if (reducedMotionRef.current) {
      submitTlRef.current?.progress(1);
    } else {
      submitTlRef.current?.play();
    }
  };

  const handleSubmitHoverLeave = () => {
    if (reducedMotionRef.current) {
      submitTlRef.current?.progress(0);
    } else {
      submitTlRef.current?.reverse();
    }
  };

  const shakeEyebrow = () => {
    if (reducedMotionRef.current || !eyebrowRef.current) return;
    gsap.fromTo(
      eyebrowRef.current,
      { x: -4 },
      {
        x: 0,
        duration: 0.35,
        ease: "elastic.out(1.2, 0.35)",
        clearProps: "transform",
      }
    );
  };

  const handleChange = (field) => (e) => {
    const value = e.target.value;
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (validationError) setValidationError("");
    if (field === "name" || field === "email") {
      setInvalidFields((prev) =>
        prev[field] ? { ...prev, [field]: false } : prev
      );
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isClosingRef.current || isTransitioningStepRef.current) return;

    const trimmedName = formData.name.trim();
    const trimmedEmail = formData.email.trim();
    const nameMissing = !trimmedName;
    const emailMissing = !trimmedEmail;
    const emailInvalid = !emailMissing && !EMAIL_REGEX.test(trimmedEmail);

    if (nameMissing || emailMissing) {
      setInvalidFields({ name: nameMissing, email: emailMissing });
      setValidationError("Name & Email are mandatory");
      if (nameMissing) {
        firstInputRef.current?.focus();
      } else {
        emailInputRef.current?.focus();
      }
      shakeEyebrow();
      return;
    }

    if (emailInvalid) {
      setInvalidFields({ name: false, email: true });
      setValidationError("Enter a valid email");
      emailInputRef.current?.focus();
      shakeEyebrow();
      return;
    }

    setInvalidFields(EMPTY_INVALID);
    setValidationError("");
    setSelectedPlatform(null);
    handleSubmitHoverLeave();

    const measured = stageRef.current?.offsetHeight || null;
    if (measured) setLockedHeight(measured);

    if (reducedMotionRef.current || !stageRef.current) {
      stepDirRef.current = "forward";
      setStep("choose");
      return;
    }

    isTransitioningStepRef.current = true;
    stepTlRef.current?.kill();
    stepTlRef.current = gsap.to(stageRef.current, {
      x: 48,
      opacity: 0,
      duration: 0.28,
      ease: "power3.in",
      onComplete: () => {
        stepTlRef.current = null;
        stepDirRef.current = "forward";
        setStep("choose");
      },
    });
  };

  const handleBack = () => {
    if (isClosingRef.current || isTransitioningStepRef.current) return;
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setSelectedPlatform(null);

    if (reducedMotionRef.current || !stageRef.current) {
      stepDirRef.current = "back";
      setStep("form");
      return;
    }

    isTransitioningStepRef.current = true;
    stepTlRef.current?.kill();
    stepTlRef.current = gsap.to(stageRef.current, {
      x: -44,
      opacity: 0,
      duration: 0.24,
      ease: "power3.in",
      onComplete: () => {
        stepTlRef.current = null;
        stepDirRef.current = "back";
        setStep("form");
      },
    });
  };

  const handleSelectPlatform = (platform) => {
    if (isClosingRef.current || selectedPlatform) return;

    const trimmedName = formData.name.trim();
    const trimmedEmail = formData.email.trim();
    const trimmedWebsite = formData.website.trim();
    const trimmedMessage =
      formData.message.trim() || "Hi Rahul, I'd love to connect about a project.";

    const subject = `Project inquiry from ${trimmedName}`;
    const bodyLines = [
      `Name: ${trimmedName}`,
      `Email: ${trimmedEmail}`,
      ...(trimmedWebsite ? [`Website: ${trimmedWebsite}`] : []),
      "",
      trimmedMessage,
    ];
    const url = platform.buildUrl({
      subject,
      body: bodyLines.join("\n"),
    });

    if (platform.mode === "web") {
      window.open(url, "_blank", "noopener,noreferrer");
    } else {
      const link = document.createElement("a");
      link.href = url;
      link.click();
    }

    setSelectedPlatform(platform.name);
    if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      handleClose();
    }, 900);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 sm:p-6">
      <div
        ref={backdropRef}
        onClick={handleClose}
        aria-hidden="true"
        data-sound="back"
        data-sound-hover="none"
        className="absolute inset-0 bg-black/45 backdrop-blur-[10px]"
      />

      <div
        ref={frameRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="contact-modal-title"
        className="relative w-[min(92vw,520px)]"
      >
        {/* Architectural blueprint dotted frame + persistent 4 outer white corner squares */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20"
        >
          <span
            data-modal-h
            className="absolute top-0 -left-[100vw] -right-[100vw] border-t border-dashed border-white/25 motion-reduce:hidden"
          />
          <span
            data-modal-h
            className="absolute bottom-0 -left-[100vw] -right-[100vw] border-b border-dashed border-white/25 motion-reduce:hidden"
          />

          <div
            data-modal-tint
            className="absolute inset-y-0 left-0 w-full bg-white/[0.08] motion-reduce:hidden"
          />

          <div data-modal-expand className="absolute inset-y-0 left-0 w-full">
            <span
              data-modal-wire-line
              className="absolute left-0 -top-[100vh] -bottom-[100vh] border-l border-dashed border-white/25 motion-reduce:hidden"
            />
            <span
              data-modal-wire-line
              className="absolute right-0 -top-[100vh] -bottom-[100vh] border-r border-dashed border-white/25 motion-reduce:hidden"
            />
            <span
              data-modal-wire-line
              className="absolute inset-0 border border-dashed border-white/75 motion-reduce:hidden"
            />
            <span className="absolute -top-[6px] -left-[6px] h-[6px] w-[6px] bg-white" />
            <span className="absolute -top-[6px] -right-[6px] h-[6px] w-[6px] bg-white" />
            <span className="absolute -bottom-[6px] -left-[6px] h-[6px] w-[6px] bg-white" />
            <span className="absolute -bottom-[6px] -right-[6px] h-[6px] w-[6px] bg-white" />
          </div>
        </div>

        {/* White modal card */}
        <div
          data-modal-card
          className="relative z-10 bg-white text-black px-7 py-7 sm:px-9 sm:py-8"
        >
          {/* Stationary close button */}
          <button
            data-modal-stagger
            type="button"
            aria-label="Close contact form"
            data-sound="back"
            onClick={handleClose}
            className="absolute top-6 right-5 sm:top-7 sm:right-7 z-20 h-8 w-8 inline-flex items-center justify-center text-black/75 hover:text-black transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-black"
          >
            <svg
              aria-hidden="true"
              width="14"
              height="14"
              viewBox="0 0 14 14"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.25"
              strokeLinecap="square"
            >
              <path d="M1 1L13 13M13 1L1 13" />
            </svg>
          </button>

          <div className="overflow-hidden">
            <div
              ref={stageRef}
              data-modal-stage
              style={lockedHeight ? { minHeight: lockedHeight } : undefined}
              className={step === "choose" ? "flex flex-col" : undefined}
            >
              {step === "form" ? (
                <>
                  <h2 id="contact-modal-title" className="pr-10">
                    <span
                      data-modal-stagger
                      className="block font-sans font-bold text-[26px] sm:text-[28px] leading-[1.02] tracking-[-0.02em] text-black"
                    >
                      Let&apos;s work
                    </span>
                    <span
                      data-modal-stagger
                      className="block font-serif font-normal text-[28px] sm:text-[30px] leading-[1.02] tracking-[-0.01em] text-black pr-[0.04em]"
                    >
                      together.
                    </span>
                  </h2>

                  <form
                    noValidate
                    onSubmit={handleSubmit}
                    className="mt-5 flex flex-col gap-2.5"
                  >
                    <div>
                      <label htmlFor="contact-name" className="sr-only">
                        Name
                      </label>
                      <input
                        ref={firstInputRef}
                        id="contact-name"
                        name="name"
                        type="text"
                        aria-required="true"
                        aria-invalid={invalidFields.name}
                        autoComplete="name"
                        placeholder="Name"
                        value={formData.name}
                        onChange={handleChange("name")}
                        data-modal-field
                        className={`${INPUT_CLASS} h-[38px] sm:h-[40px] ${
                          invalidFields.name ? "ring-1 ring-[#B42318]/60" : ""
                        }`}
                      />
                    </div>

                    <div>
                      <label htmlFor="contact-email" className="sr-only">
                        Email
                      </label>
                      <input
                        ref={emailInputRef}
                        id="contact-email"
                        name="email"
                        type="email"
                        aria-required="true"
                        aria-invalid={invalidFields.email}
                        autoComplete="email"
                        placeholder="Email"
                        value={formData.email}
                        onChange={handleChange("email")}
                        data-modal-field
                        className={`${INPUT_CLASS} h-[38px] sm:h-[40px] ${
                          invalidFields.email ? "ring-1 ring-[#B42318]/60" : ""
                        }`}
                      />
                    </div>

                    <div>
                      <label htmlFor="contact-website" className="sr-only">
                        Website
                      </label>
                      <input
                        id="contact-website"
                        name="website"
                        type="text"
                        inputMode="url"
                        placeholder="Website"
                        value={formData.website}
                        onChange={handleChange("website")}
                        data-modal-field
                        className={`${INPUT_CLASS} h-[38px] sm:h-[40px]`}
                      />
                    </div>

                    <div>
                      <label htmlFor="contact-message" className="sr-only">
                        Your message
                      </label>
                      <textarea
                        id="contact-message"
                        name="message"
                        rows={4}
                        placeholder="Your message"
                        value={formData.message}
                        onChange={handleChange("message")}
                        data-lenis-prevent
                        data-modal-field
                        className={`${INPUT_CLASS} h-[108px] sm:h-[118px] py-3 resize-none block`}
                      />
                    </div>

                    <div className="mt-2.5 flex items-end justify-between gap-4">
                      <div data-modal-submit className="shrink-0">
                        <button
                          type="submit"
                          onMouseEnter={handleSubmitHoverEnter}
                          onMouseLeave={handleSubmitHoverLeave}
                          onFocus={handleSubmitHoverEnter}
                          onBlur={handleSubmitHoverLeave}
                          className="relative inline-flex items-center justify-center w-[132px] h-[36px] bg-black text-white overflow-hidden select-none cursor-pointer focus-visible:outline-2 focus-visible:outline-black focus-visible:outline-offset-2"
                        >
                          {/* Trailing echo squares */}
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 z-10"
                          >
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
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 z-[12]"
                          >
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

                          <span className="relative z-20 inline-flex items-center gap-[7px] pl-2.5 text-white font-medium text-xs tracking-normal uppercase leading-none">
                            <span>Submit</span>
                            <Image
                              src="/arrow.png"
                              alt=""
                              width={13}
                              height={11}
                              unoptimized
                              className="h-[11px] w-[13px] shrink-0 object-contain"
                            />
                          </span>
                        </button>
                      </div>

                      <span
                        ref={eyebrowRef}
                        data-modal-eyebrow
                        aria-live="polite"
                        className={`font-mono text-[10px] sm:text-[11px] tracking-[0.04em] leading-none pb-0.5 text-right select-none transition-colors ${
                          validationError
                            ? "text-[#B42318] font-medium"
                            : "text-black/45"
                        }`}
                      >
                        [ {validationError || "Let's Connect"} ]
                      </span>
                    </div>
                  </form>
                </>
              ) : (
                <>
                  <h2 id="contact-modal-title" className="pr-10">
                    <span className="block font-sans font-bold text-[26px] sm:text-[28px] leading-[1.02] tracking-[-0.02em] text-black">
                      Choose your
                    </span>
                    <span className="block font-serif font-normal text-[28px] sm:text-[30px] leading-[1.02] tracking-[-0.01em] text-black pr-[0.04em]">
                      mail app.
                    </span>
                  </h2>

                  <div className="mt-5 flex flex-col gap-2.5">
                    {EMAIL_PLATFORMS.map((platform, idx) => {
                      const { Icon } = platform;
                      const isActive = selectedPlatform === platform.name;
                      return (
                        <button
                          key={platform.id}
                          ref={idx === 0 ? firstProviderRef : undefined}
                          data-modal-provider
                          type="button"
                          onClick={() => handleSelectPlatform(platform)}
                          className={`group h-[50px] sm:h-[52px] w-full px-4 flex items-center justify-between transition-colors duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-black ${
                            isActive
                              ? "bg-black text-white"
                              : "bg-[#EBEBEB] text-black hover:bg-black hover:text-white"
                          }`}
                        >
                          <span className="inline-flex items-center gap-3.5">
                            <Icon />
                            <span className="font-sans font-medium text-xs sm:text-[13px] tracking-[-0.01em]">
                              {platform.name}
                            </span>
                          </span>

                          <IconArrowUpRight
                            size={15}
                            stroke={1.65}
                            aria-hidden="true"
                            className={`shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${
                              isActive
                                ? "text-white"
                                : "text-black/45 group-hover:text-white"
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-auto pt-5 flex items-center justify-between gap-4">
                    <button
                      type="button"
                      data-sound="back"
                      onClick={handleBack}
                      className="inline-flex items-center gap-1.5 font-mono text-[10px] sm:text-[11px] tracking-[0.04em] text-black/65 hover:text-black transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-black"
                    >
                      <IconArrowLeft size={13} stroke={1.8} aria-hidden="true" />
                      <span>Back</span>
                    </button>

                    <span
                      aria-live="polite"
                      className={`font-mono text-[10px] sm:text-[11px] tracking-[0.04em] leading-none text-right select-none ${
                        selectedPlatform
                          ? "text-[#2D5226] font-medium"
                          : "text-black/45"
                      }`}
                    >
                      [{" "}
                      {selectedPlatform
                        ? `Opening ${selectedPlatform}...`
                        : "Choose Platform"}{" "}
                      ]
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
