const SOUND_URLS = {
  click: "/Click.mp3",
  hover: "/Hover.mp3",
  back: "/Back.mp3",
};

const SOUND_VOLUMES = {
  click: 0.9,
  hover: 0.65,
  back: 0.9,
};

const SOUND_COOLDOWNS_MS = {
  click: 45,
  hover: 55,
  back: 45,
};

let audioCtx = null;
let hasPrimed = false;
const rawBuffers = { click: null, hover: null, back: null };
const decodedBuffers = { click: null, hover: null, back: null };
const fetchPromises = { click: null, hover: null, back: null };
const decodePromises = { click: null, hover: null, back: null };
const lastPlayedAt = { click: 0, hover: 0, back: 0 };
let activeBackNode = null;

function getAudioContext() {
  if (typeof window === "undefined") return null;
  if (audioCtx) return audioCtx;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  try {
    audioCtx = new AudioCtx();
  } catch {
    return null;
  }
  return audioCtx;
}

function decodeSound(type, ctx) {
  if (!ctx || decodedBuffers[type] || !rawBuffers[type]) return null;
  if (decodePromises[type]) return decodePromises[type];

  const promise = Promise.resolve()
    .then(() => ctx.decodeAudioData(rawBuffers[type].slice(0)))
    .then((buffer) => {
      decodedBuffers[type] = buffer;
      decodePromises[type] = null;
      return buffer;
    })
    .catch(() => {
      decodePromises[type] = null;
      return null;
    });

  decodePromises[type] = promise;
  return promise;
}

function fetchSound(type) {
  if (typeof window === "undefined") return null;
  if (rawBuffers[type]) return Promise.resolve(rawBuffers[type]);
  if (fetchPromises[type]) return fetchPromises[type];

  const promise = fetch(SOUND_URLS[type])
    .then((res) => (res.ok ? res.arrayBuffer() : null))
    .then((data) => {
      if (data) {
        rawBuffers[type] = data;
        const ctx = getAudioContext();
        if (ctx) decodeSound(type, ctx);
      }
      fetchPromises[type] = null;
      return data;
    })
    .catch(() => {
      fetchPromises[type] = null;
      return null;
    });

  fetchPromises[type] = promise;
  return promise;
}

function primeAudioContext(ctx) {
  if (!ctx || hasPrimed || ctx.state !== "running") return;
  hasPrimed = true;
  try {
    const buffer = ctx.createBuffer(1, 1, ctx.sampleRate || 22050);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.onended = () => {
      source.disconnect();
    };
    source.start(0);
  } catch {
    hasPrimed = false;
  }
}

export function initUiSounds() {
  if (typeof window === "undefined") return;
  const ctx = getAudioContext();
  if (ctx && ctx.state === "suspended") {
    ctx.resume().catch(() => {});
  }
  for (const type of Object.keys(SOUND_URLS)) {
    if (rawBuffers[type]) {
      if (ctx) decodeSound(type, ctx);
    } else {
      fetchSound(type);
    }
  }
}

export function unlockUiSounds() {
  if (typeof window === "undefined") return;
  const ctx = getAudioContext();
  if (!ctx) return;

  if (ctx.state === "suspended") {
    ctx
      .resume()
      .then(() => {
        if (ctx.state === "running") primeAudioContext(ctx);
      })
      .catch(() => {});
  } else if (ctx.state === "running") {
    primeAudioContext(ctx);
  }
  for (const type of Object.keys(SOUND_URLS)) {
    if (rawBuffers[type]) {
      decodeSound(type, ctx);
    } else {
      fetchSound(type);
    }
  }
}

function playFallbackAudio(type) {
  try {
    const audio = new Audio(SOUND_URLS[type]);
    audio.volume = Math.min(1, SOUND_VOLUMES[type]);
    audio.play().catch(() => {});
  } catch {
    // Ignore playback errors (autoplay restrictions, unsupported format, etc.).
  }
}

function startBuffer(type, ctx) {
  const buffer = decodedBuffers[type];
  if (!ctx || !buffer) return false;

  try {
    if (type === "back" && activeBackNode) {
      const prev = activeBackNode;
      activeBackNode = null;
      const t = ctx.currentTime;
      try {
        prev.gain.gain.cancelScheduledValues(t);
        prev.gain.gain.setValueAtTime(prev.gain.gain.value, t);
        prev.gain.gain.linearRampToValueAtTime(0, t + 0.03);
        prev.source.stop(t + 0.035);
      } catch {
        // Ignore if previous source already stopped.
      }
    }

    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = buffer;
    gain.gain.value = SOUND_VOLUMES[type];
    source.connect(gain);
    gain.connect(ctx.destination);

    const entry = type === "back" ? { source, gain } : null;
    if (entry) activeBackNode = entry;

    source.onended = () => {
      source.disconnect();
      gain.disconnect();
      if (entry && activeBackNode === entry) {
        activeBackNode = null;
      }
    };

    source.start(0);
    return true;
  } catch {
    return false;
  }
}

export function playUiSound(type) {
  if (typeof window === "undefined") return;
  if (!Object.prototype.hasOwnProperty.call(SOUND_URLS, type)) return;

  const now = performance.now();
  if (now - lastPlayedAt[type] < SOUND_COOLDOWNS_MS[type]) return;

  const ctx = getAudioContext();

  // Never queue unactivated hovers; resume on hover only when the browser has user activation.
  if (type === "hover") {
    if (!ctx || !decodedBuffers.hover) return;
    if (ctx.state !== "running") {
      const hasActivation =
        typeof navigator !== "undefined" &&
        Boolean(navigator.userActivation?.hasBeenActive);
      if (!hasActivation) return;

      lastPlayedAt.hover = now;
      ctx
        .resume()
        .then(() => {
          if (ctx.state === "running" && decodedBuffers.hover) {
            startBuffer("hover", ctx);
          }
        })
        .catch(() => {});
      return;
    }

    lastPlayedAt.hover = now;
    startBuffer("hover", ctx);
    return;
  }

  if (ctx && ctx.state === "suspended") {
    ctx.resume().catch(() => {});
  }

  lastPlayedAt[type] = now;

  if (!ctx || !decodedBuffers[type]) {
    initUiSounds();
    playFallbackAudio(type);
    return;
  }

  if (!startBuffer(type, ctx)) {
    playFallbackAudio(type);
  }
}
