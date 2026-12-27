"use client";

import { useEffect, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

// All 12 project gallery images in public/gallery/ with exact measured aspect ratios.
const GALLERY_ITEMS = [
  { src: "/gallery/prj1.png", aspect: 1.791 },
  { src: "/gallery/prj2.png", aspect: 2.026 },
  { src: "/gallery/prj3.png", aspect: 1.859 },
  { src: "/gallery/prj4.png", aspect: 2.035 },
  { src: "/gallery/prj5.png", aspect: 1.788 },
  { src: "/gallery/prj6.png", aspect: 1.788 },
  { src: "/gallery/prj7.png", aspect: 2.109 },
  { src: "/gallery/prj8.png", aspect: 1.787 },
  { src: "/gallery/prj9.png", aspect: 1.786 },
  { src: "/gallery/prj10.png", aspect: 1.79 },
  { src: "/gallery/prj11.png", aspect: 1.788 },
  { src: "/gallery/prj12.png", aspect: 1.252 },
];

// 5x5 toroidal matrix with zero adjacent duplicates (even across wrap edges).
// Center cell (col=2, row=2) = prj1.png; right neighbor (col=3, row=2) = prj12.png.
const GRID_ASSIGNMENT = [
  [1, 2, 3, 4, 5],
  [6, 7, 8, 9, 10],
  [3, 4, 0, 11, 2],
  [8, 9, 5, 6, 7],
  [10, 11, 1, 2, 3],
];

const COLS = 5;
const ROWS = 5;
const STEP_X = 3.3;
const STEP_Y = 2.08;
const PERIOD_X = COLS * STEP_X;
const PERIOD_Y = ROWS * STEP_Y;
const CAM_Z = 6.5;
const FOCUS_Z = 0.85;
const BOX_ASPECT = 16 / 9;
const CENTER_CELL_IDX = 12; // row=2, col=2 (prj1.png)

// Module-level guard so the shake + radial blast plays once per page load (resets only on full reload).
let hasCompletedGalleryBlast = false;

function seeded(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function backOut(t, s = 1.65) {
  const x = t - 1;
  return 1 + (s + 1) * x * x * x + s * x * x;
}

function elasticOut(t) {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1;
}

const CELLS = (() => {
  const list = [];
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const itemIndex = GRID_ASSIGNMENT[row][col];
      const isCenter = col === 2 && row === 2;
      const isRightOfCenter = col === 3 && row === 2;
      const s1 = seeded(row * 17 + col * 31 + 1);
      const s2 = seeded(row * 29 + col * 13 + 7);
      const s3 = seeded(row * 43 + col * 19 + 11);
      const s4 = seeded(row * 53 + col * 23 + 5);

      const cx = col - 2;
      const cy = row - 2;
      const rowStagger =
        row === 2 ? 0 : row % 2 === 1 ? 0.36 : -0.24;
      const jitterX =
        isCenter || isRightOfCenter ? 0 : (s1 - 0.5) * 0.38;
      const jitterY = isCenter ? 0 : (s2 - 0.5) * 0.24;
      const scale = isCenter ? 1 : 0.84 + s3 * 0.14;
      const radialDist = Math.hypot(cx, cy);
      const blastDelay = isCenter ? 0 : Math.min(0.16, radialDist * 0.048);
      const blastTilt = isCenter ? 0 : (s4 - 0.5) * 0.56;

      list.push({
        id: row * COLS + col,
        itemIndex,
        baseX: cx * STEP_X + rowStagger + jitterX,
        baseY: -cy * STEP_Y + jitterY,
        scale,
        blastDelay,
        blastTilt,
      });
    }
  }
  return list;
})();

function wrapCoord(val, period) {
  return ((((val + period / 2) % period) + period) % period) - period / 2;
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

const VERTEX_SHADER = `
  uniform vec2 uVel;
  uniform float uBend;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;
    pos.z -= ((uv.x - 0.5) * uVel.x + (uv.y - 0.5) * uVel.y) * uBend;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  uniform sampler2D uMap;
  uniform vec2 uSize;
  uniform float uRadius;
  uniform float uBrightness;
  uniform float uAlpha;
  varying vec2 vUv;

  float sdRoundedBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + vec2(r);
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }

  void main() {
    vec2 p = (vUv - 0.5) * uSize;
    vec2 halfSize = uSize * 0.5;
    float d = sdRoundedBox(p, halfSize, min(uRadius, min(halfSize.x, halfSize.y)));
    float aa = max(fwidth(d), 0.004);
    float mask = 1.0 - smoothstep(-aa, aa, d);
    if (mask <= 0.001) discard;

    vec4 tex = texture2D(uMap, vUv, -0.65);
    gl_FragColor = vec4(tex.rgb * uBrightness, tex.a * mask * uAlpha);
    #include <colorspace_fragment>
  }
`;

function InfiniteGalleryScene({
  isReducedRef,
  stateRef,
  meshesRef,
  matsRef,
  camZRef,
  navTriggerRef,
  selectorBoxRef,
  blastRequestedRef,
  onBlastComplete,
}) {
  const { gl, camera, viewport, size, invalidate } = useThree();
  const groupRef = useRef(null);
  const readyRef = useRef(GALLERY_ITEMS.map(() => 0));
  const fadeRef = useRef(GALLERY_ITEMS.map(() => 0));
  const boxSizeRef = useRef({ w: 0, h: 0, lastW: 0, lastH: 0 });
  const tempVecRef = useRef(new THREE.Vector3());
  const onBlastCompleteRef = useRef(onBlastComplete);

  useEffect(() => {
    onBlastCompleteRef.current = onBlastComplete;
  }, [onBlastComplete]);

  // Build shared geometry, placeholder texture, shader materials, and async PNG textures inside useEffect for React 19 StrictMode safety.
  useEffect(() => {
    let disposed = false;
    const geometry = new THREE.PlaneGeometry(1, 1, 16, 16);
    const placeholder = new THREE.DataTexture(
      new Uint8Array([0, 0, 0, 0]),
      1,
      1,
      THREE.RGBAFormat
    );
    placeholder.needsUpdate = true;

    const maxAnisotropy = Math.min(gl.capabilities.getMaxAnisotropy(), 16);
    const materials = CELLS.map(
      () =>
        new THREE.ShaderMaterial({
          vertexShader: VERTEX_SHADER,
          fragmentShader: FRAGMENT_SHADER,
          uniforms: {
            uMap: { value: placeholder },
            uSize: { value: new THREE.Vector2(1.8, 1.0) },
            uRadius: { value: 0.075 },
            uBrightness: { value: 1.0 },
            uAlpha: { value: 0.0 },
            uVel: { value: new THREE.Vector2(0, 0) },
            uBend: { value: 0.0 },
          },
          transparent: true,
          toneMapped: false,
        })
    );
    matsRef.current = materials;

    for (let i = 0; i < CELLS.length; i++) {
      const mesh = meshesRef.current[i];
      if (!mesh) continue;
      mesh.geometry = geometry;
      mesh.material = materials[i];
    }

    const loadedTextures = [];
    const loader = new THREE.TextureLoader();

    GALLERY_ITEMS.forEach((item, itemIdx) => {
      loader.load(item.src, (tex) => {
        if (disposed) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.generateMipmaps = true;
        tex.anisotropy = maxAnisotropy;
        tex.needsUpdate = true;
        loadedTextures.push(tex);

        for (let i = 0; i < CELLS.length; i++) {
          if (CELLS[i].itemIndex === itemIdx) {
            materials[i].uniforms.uMap.value = tex;
          }
        }
        readyRef.current[itemIdx] = 1;
        invalidate();
      });
    });

    return () => {
      disposed = true;
      loadedTextures.forEach((tex) => tex.dispose());
      placeholder.dispose();
      materials.forEach((mat) => mat.dispose());
      geometry.dispose();
      matsRef.current = [];
    };
  }, [gl, invalidate, matsRef, meshesRef]);

  // Expose click-to-center & arrow-key directional snap handlers referencing current camera projection.
  useEffect(() => {
    const findClosestToOrigin = (targetX, targetY) => {
      let bestDist = Infinity;
      let bestWx = 0;
      let bestWy = 0;
      for (let i = 0; i < CELLS.length; i++) {
        const wx = wrapCoord(CELLS[i].baseX + targetX, PERIOD_X);
        const wy = wrapCoord(CELLS[i].baseY + targetY, PERIOD_Y);
        const d = Math.hypot(wx, wy);
        if (d < bestDist) {
          bestDist = d;
          bestWx = wx;
          bestWy = wy;
        }
      }
      return { x: targetX - bestWx, y: targetY - bestWy };
    };

    if (isReducedRef.current || hasCompletedGalleryBlast) {
      stateRef.current.blastPhase = "done";
    }

    const triggerBlast = () => {
      const s = stateRef.current;
      if (s.blastPhase === "done") {
        onBlastCompleteRef.current?.();
        return;
      }
      if (s.blastPhase !== "idle") return;
      if (isReducedRef.current || hasCompletedGalleryBlast) {
        s.blastPhase = "done";
        onBlastCompleteRef.current?.();
        return;
      }
      s.blastPhase = "playing";
      s.blastTime = 0;
    };

    navTriggerRef.current = {
      triggerBlast,
      snapRelease: () => {
        const s = stateRef.current;
        if (s.blastPhase !== "done") return;
        const predX = s.pos.x + clamp(s.vel.x * 0.2, -STEP_X * 1.1, STEP_X * 1.1);
        const predY = s.pos.y + clamp(s.vel.y * 0.2, -STEP_Y * 1.1, STEP_Y * 1.1);
        s.snapTarget = findClosestToOrigin(predX, predY);
      },
      snapClick: (ndcX, ndcY) => {
        const s = stateRef.current;
        if (s.blastPhase !== "done") return;
        const v = tempVecRef.current;
        let hitIdx = -1;
        let hitZ = -Infinity;
        let nearestIdx = 0;
        let nearestDist = Infinity;

        for (let i = 0; i < CELLS.length; i++) {
          const mesh = meshesRef.current[i];
          if (!mesh || !mesh.visible) continue;
          const halfW = mesh.scale.x * 0.5;
          const halfH = mesh.scale.y * 0.5;
          v.copy(mesh.position).project(camera);
          const d = Math.hypot(ndcX - v.x, ndcY - v.y);
          if (d < nearestDist) {
            nearestDist = d;
            nearestIdx = i;
          }

          // Project bottom-left and top-right corners to check exact screen bounds hit.
          const vMin = new THREE.Vector3(
            mesh.position.x - halfW,
            mesh.position.y - halfH,
            mesh.position.z
          ).project(camera);
          const vMax = new THREE.Vector3(
            mesh.position.x + halfW,
            mesh.position.y + halfH,
            mesh.position.z
          ).project(camera);
          if (
            ndcX >= Math.min(vMin.x, vMax.x) &&
            ndcX <= Math.max(vMin.x, vMax.x) &&
            ndcY >= Math.min(vMin.y, vMax.y) &&
            ndcY <= Math.max(vMin.y, vMax.y) &&
            mesh.position.z > hitZ
          ) {
            hitZ = mesh.position.z;
            hitIdx = i;
          }
        }

        const chosen = hitIdx >= 0 ? hitIdx : nearestIdx;
        const cell = CELLS[chosen];
        const wx = wrapCoord(cell.baseX + s.pos.x, PERIOD_X);
        const wy = wrapCoord(cell.baseY + s.pos.y, PERIOD_Y);
        s.snapTarget = { x: s.pos.x - wx, y: s.pos.y - wy };
      },
      snapDirection: (dirX, dirY) => {
        const s = stateRef.current;
        if (s.blastPhase !== "done") return;
        const baseX = s.snapTarget ? s.snapTarget.x : s.pos.x;
        const baseY = s.snapTarget ? s.snapTarget.y : s.pos.y;
        let bestScore = Infinity;
        let bestWx = 0;
        let bestWy = 0;

        for (let i = 0; i < CELLS.length; i++) {
          const wx = wrapCoord(CELLS[i].baseX + baseX, PERIOD_X);
          const wy = wrapCoord(CELLS[i].baseY + baseY, PERIOD_Y);
          const matchesDir =
            (dirX > 0 && wx > 0.35) ||
            (dirX < 0 && wx < -0.35) ||
            (dirY > 0 && wy > 0.35) ||
            (dirY < 0 && wy < -0.35);
          if (!matchesDir) continue;

          const score =
            dirX !== 0
              ? Math.abs(wx) + Math.abs(wy) * 1.4
              : Math.abs(wy) + Math.abs(wx) * 1.4;
          if (score < bestScore) {
            bestScore = score;
            bestWx = wx;
            bestWy = wy;
          }
        }

        if (bestScore < Infinity) {
          s.snapTarget = { x: baseX - bestWx, y: baseY - bestWy };
        }
      },
    };

    // Handle direct reload/jump straight onto #gallery before dynamic chunk finished mounting.
    if (blastRequestedRef?.current) {
      triggerBlast();
    }

    return () => {
      navTriggerRef.current = null;
    };
  }, [blastRequestedRef, camera, isReducedRef, meshesRef, navTriggerRef, stateRef]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const s = stateRef.current;
    const isReduced = isReducedRef.current;

    // Advance comic-dramatic entrance clock when active.
    let phase = s.blastPhase;
    let t = s.blastTime;
    if (phase === "playing") {
      s.blastTime += dt;
      t = s.blastTime;
      if (t >= 1.65) {
        s.blastPhase = "done";
        phase = "done";
        hasCompletedGalleryBlast = true;
        if (groupRef.current) {
          groupRef.current.position.set(0, 0, 0);
        }
        if (selectorBoxRef?.current) {
          selectorBoxRef.current.style.transform = "";
        }
        onBlastCompleteRef.current?.();
      }
    }

    // 1. Physics update: drag pull-back vs critically-damped spring snap-to-center.
    const targetDragFactor = s.isDragging && !isReduced ? 1 : 0;
    s.dragFactor +=
      (targetDragFactor - s.dragFactor) * (1 - Math.exp(-8.5 * dt));

    if (phase === "done" && !s.isDragging && s.snapTarget) {
      if (isReduced) {
        const lerp = 1 - Math.exp(-16 * dt);
        s.pos.x += (s.snapTarget.x - s.pos.x) * lerp;
        s.pos.y += (s.snapTarget.y - s.pos.y) * lerp;
        s.vel.x = 0;
        s.vel.y = 0;
      } else {
        const ax = (s.snapTarget.x - s.pos.x) * 68 - s.vel.x * 16.5;
        const ay = (s.snapTarget.y - s.pos.y) * 68 - s.vel.y * 16.5;
        s.vel.x += ax * dt;
        s.vel.y += ay * dt;
        s.pos.x += s.vel.x * dt;
        s.pos.y += s.vel.y * dt;
      }
      if (
        Math.hypot(s.snapTarget.x - s.pos.x, s.snapTarget.y - s.pos.y) < 0.002 &&
        Math.hypot(s.vel.x, s.vel.y) < 0.005
      ) {
        s.pos.x = s.snapTarget.x;
        s.pos.y = s.snapTarget.y;
        s.vel.x = 0;
        s.vel.y = 0;
        s.snapTarget = null;
      }
    }

    // Compute comic shake / anticipation squash / recoil values during entrance playback.
    let shakeX = 0;
    let shakeY = 0;
    let shakeRotZ = 0;
    let centerScaleMul = 1;
    let centerZOffset = 0;
    let blastElapsed = 0;
    let shockX = 0;
    let shockY = 0;
    let shockZ = 0;

    if (phase === "playing") {
      if (t < 0.54) {
        // Phase A: vigorous ramping comic shake + pressure swell.
        const p = clamp(t / 0.54, 0, 1);
        const amp = Math.pow(p, 1.65);
        shakeX = Math.sin(t * 95) * 0.14 * amp + Math.sin(t * 147) * 0.04 * amp;
        shakeY =
          Math.cos(t * 113) * 0.11 * amp + Math.cos(t * 163) * 0.03 * amp;
        shakeRotZ = Math.sin(t * 78) * 0.065 * amp;
        centerScaleMul = 1 + 0.075 * amp;
        centerZOffset = 0.16 * amp;
        if (selectorBoxRef?.current) {
          selectorBoxRef.current.style.transform = `translate3d(${(
            shakeX * 95
          ).toFixed(1)}px, ${(-shakeY * 95).toFixed(1)}px, 0) rotate(${(
            -shakeRotZ * 42
          ).toFixed(2)}deg) scale(${centerScaleMul.toFixed(3)})`;
        }
      } else if (t < 0.66) {
        // Phase B: cartoon anticipation squash right before blast.
        const q = clamp((t - 0.54) / 0.12, 0, 1);
        const e = q * q * (3 - 2 * q);
        centerScaleMul = 1.075 - 0.185 * e;
        centerZOffset = 0.16 - 0.34 * e;
        if (selectorBoxRef?.current) {
          selectorBoxRef.current.style.transform = `scale(${centerScaleMul.toFixed(
            3
          )})`;
        }
      } else {
        // Phase C: radial blast outward from behind center + elastic recoil pop.
        blastElapsed = t - 0.66;
        const recoil = elasticOut(clamp(blastElapsed / 0.52, 0, 1));
        centerScaleMul = 0.89 + 0.11 * recoil;
        centerZOffset = -0.18 * (1 - recoil);
        shockZ =
          -0.52 *
          Math.exp(-blastElapsed * 6.5) *
          Math.sin(Math.min(blastElapsed * 18, Math.PI));
        const tremor = Math.exp(-blastElapsed * 18);
        shockX = Math.sin(blastElapsed * 90) * 0.08 * tremor;
        shockY = Math.cos(blastElapsed * 110) * 0.06 * tremor;

        if (selectorBoxRef?.current) {
          selectorBoxRef.current.style.transform =
            blastElapsed >= 0.55 ? "" : `scale(${centerScaleMul.toFixed(3)})`;
        }
      }
    }

    // Subtle scene pull-back while dragging + shockwave kick on blast without mutating useThree()'s camera.
    const targetCamZ = CAM_Z + s.dragFactor * 0.45;
    camZRef.current += (targetCamZ - camZRef.current) * (1 - Math.exp(-7 * dt));
    if (groupRef.current) {
      groupRef.current.position.set(
        shockX,
        shockY,
        -(camZRef.current - CAM_Z) + shockZ
      );
    }

    // 2. Balanced focus bounds so every aspect ratio (1.252 -> 2.109) hugs cleanly inside the dotted selector box.
    const isMobile = size.width < 768;
    const focusVp = viewport.getCurrentViewport(camera, [0, 0, FOCUS_Z]);
    const innerW = Math.min(
      focusVp.width * (isMobile ? 0.78 : 0.76),
      focusVp.height * 0.37 * BOX_ASPECT
    );
    const innerH = Math.min(focusVp.height * 0.4, innerW / BOX_ASPECT);

    // Smooth fade-in progress for newly loaded PNG textures.
    const fadeStep = 1 - Math.exp(-7.5 * dt);
    for (let tIdx = 0; tIdx < GALLERY_ITEMS.length; tIdx++) {
      if (readyRef.current[tIdx] > fadeRef.current[tIdx]) {
        fadeRef.current[tIdx] = Math.min(
          1,
          fadeRef.current[tIdx] +
            (readyRef.current[tIdx] - fadeRef.current[tIdx]) * fadeStep
        );
      }
    }

    const bend = isReduced
      ? 0
      : 0.028 * clamp(Math.hypot(s.vel.x, s.vel.y) / 6, 0, 1);
    const materials = matsRef.current;

    // Determine which cell the dotted selector box should hug (center card until blast completes).
    const boxRefX = s.snapTarget ? s.snapTarget.x : s.pos.x;
    const boxRefY = s.snapTarget ? s.snapTarget.y : s.pos.y;
    let targetCellIdx = CENTER_CELL_IDX;
    let minBoxDist = Infinity;

    // 3. Position & shade all 25 pooled toroidal tiles.
    for (let i = 0; i < CELLS.length; i++) {
      const mesh = meshesRef.current[i];
      const mat = materials[i];
      if (!mesh || !mat) continue;

      const cell = CELLS[i];
      const item = GALLERY_ITEMS[cell.itemIndex];
      const isCenter = i === CENTER_CELL_IDX;

      const wx = wrapCoord(cell.baseX + s.pos.x, PERIOD_X);
      const wy = wrapCoord(cell.baseY + s.pos.y, PERIOD_Y);

      if (phase === "done") {
        const bwx = wrapCoord(cell.baseX + boxRefX, PERIOD_X);
        const bwy = wrapCoord(cell.baseY + boxRefY, PERIOD_Y);
        const bDist = Math.hypot(bwx, bwy);
        if (bDist < minBoxDist) {
          minBoxDist = bDist;
          targetCellIdx = i;
        }
      }

      const dist = Math.hypot(wx / 2.2, wy / 1.45);
      const focus = Math.exp(-dist * dist * 1.35);

      const fitH = Math.min(innerH, innerW / item.aspect);
      const fitW = fitH * item.aspect;
      const idleH =
        (isMobile ? Math.min(1.18, innerH * 0.76) : 1.18) * cell.scale;
      const idleW = idleH * item.aspect;

      const width = idleW + (fitW - idleW) * focus;
      const height = idleH + (fitH - idleH) * focus;
      const z = -0.35 - dist * dist * 0.28 + focus * (FOCUS_Z + 0.35);
      const rotX = wy * 0.045 * (1 - focus);
      const rotY = -wx * 0.045 * (1 - focus);

      // Linear-space falloff so center stays natural 1.0 sRGB and surrounding tiles dim smoothly.
      const baseBrightness = Math.max(
        0.05,
        0.08 + 0.92 * Math.exp(-dist * dist * 0.65)
      );
      const u = mat.uniforms;

      if (phase === "idle") {
        if (!isCenter) {
          mesh.visible = false;
          continue;
        }
        mesh.visible = true;
        mesh.position.set(0, 0, FOCUS_Z);
        mesh.rotation.set(0, 0, 0);
        mesh.scale.set(fitW, fitH, 1);
        mesh.renderOrder = 100;
        u.uSize.value.set(fitW, fitH);
        u.uRadius.value = 0.09;
        u.uBrightness.value = 1.0;
        u.uAlpha.value = fadeRef.current[cell.itemIndex];
        u.uVel.value.set(0, 0);
        u.uBend.value = 0;
        continue;
      }

      if (phase === "playing") {
        if (isCenter) {
          mesh.visible = true;
          const cw = fitW * centerScaleMul;
          const ch = fitH * centerScaleMul;
          mesh.position.set(shakeX, shakeY, FOCUS_Z + centerZOffset);
          mesh.rotation.set(0, 0, shakeRotZ);
          mesh.scale.set(cw, ch, 1);
          mesh.renderOrder = 100;
          u.uSize.value.set(cw, ch);
          u.uRadius.value = 0.09 * centerScaleMul;
          u.uBrightness.value = 1.0;
          u.uAlpha.value = fadeRef.current[cell.itemIndex];
          u.uVel.value.set(0, 0);
          u.uBend.value = 0;
          continue;
        }

        if (t < 0.66) {
          mesh.visible = false;
          continue;
        }

        const localT = clamp((blastElapsed - cell.blastDelay) / 0.72, 0, 1);
        if (localT <= 0) {
          mesh.visible = false;
          continue;
        }

        const over = backOut(localT, 1.65);
        const popScale = 0.26 + 0.74 * backOut(localT, 1.35);
        const originZ = FOCUS_Z - 0.45;
        const curX = wx * over;
        const curY = wy * over;
        const curZ = originZ + (z - originZ) * clamp(over, 0, 1.08);
        const curW = width * popScale;
        const curH = height * popScale;
        const rotZ = cell.blastTilt * (1 - Math.min(1, localT * 1.35));
        const blastAlpha = clamp(localT / 0.14, 0, 1);

        mesh.visible = true;
        mesh.position.set(curX, curY, curZ);
        mesh.rotation.set(rotX, rotY, rotZ);
        mesh.scale.set(curW, curH, 1);
        mesh.renderOrder = Math.min(90, Math.round(focus * 90));
        u.uSize.value.set(curW, curH);
        u.uRadius.value = (0.065 + focus * 0.025) * popScale;
        u.uBrightness.value = baseBrightness;
        u.uAlpha.value = fadeRef.current[cell.itemIndex] * blastAlpha;
        u.uVel.value.set(0, 0);
        u.uBend.value = 0;
        continue;
      }

      mesh.visible = true;
      mesh.position.set(wx, wy, z);
      mesh.rotation.set(rotX, rotY, 0);
      mesh.scale.set(width, height, 1);
      mesh.renderOrder = Math.round(focus * 100);

      u.uSize.value.set(width, height);
      u.uRadius.value = 0.065 + focus * 0.025;
      u.uBrightness.value = baseBrightness;
      u.uAlpha.value = fadeRef.current[cell.itemIndex];
      u.uVel.value.set(clamp(s.vel.x, -8, 8), clamp(s.vel.y, -8, 8));
      u.uBend.value = bend * (1 - focus * 0.65);
    }

    // 4. Smoothly morph the HTML dotted selector box to hug the active/snapped image's exact dimensions.
    if (selectorBoxRef?.current && focusVp.width > 0 && focusVp.height > 0) {
      const activeItem = GALLERY_ITEMS[CELLS[targetCellIdx].itemIndex];
      const activeFitH = Math.min(innerH, innerW / activeItem.aspect);
      const activeFitW = activeFitH * activeItem.aspect;
      const dragPad = s.isDragging && !isReduced ? 14 : 0;
      const baseBoxPad = isMobile ? 14 : 18;
      const targetBoxW =
        (activeFitW / focusVp.width) * size.width + baseBoxPad + dragPad;
      const targetBoxH =
        (activeFitH / focusVp.height) * size.height + baseBoxPad + dragPad;

      const box = boxSizeRef.current;
      if (box.w === 0 || box.h === 0) {
        box.w = targetBoxW;
        box.h = targetBoxH;
      } else {
        const boxAlpha = isReduced ? 1 : 1 - Math.exp(-10 * dt);
        box.w += (targetBoxW - box.w) * boxAlpha;
        box.h += (targetBoxH - box.h) * boxAlpha;
      }

      const snapW = Math.round(box.w / 2) * 2;
      const snapH = Math.round(box.h / 2) * 2;
      if (snapW !== box.lastW || snapH !== box.lastH) {
        box.lastW = snapW;
        box.lastH = snapH;
        selectorBoxRef.current.style.width = `${snapW}px`;
        selectorBoxRef.current.style.height = `${snapH}px`;
      }
    }
  });

  return (
    <group ref={groupRef}>
      {CELLS.map((cell, i) => (
        <mesh
          key={cell.id}
          ref={(el) => {
            meshesRef.current[i] = el;
          }}
        />
      ))}
    </group>
  );
}

export default function GalleryCanvas({
  isVisible,
  isReducedRef,
  onDragChange,
  navTriggerRef,
  selectorBoxRef,
  blastRequestedRef,
  onBlastComplete,
}) {
  const containerRef = useRef(null);
  const meshesRef = useRef([]);
  const matsRef = useRef([]);
  const camZRef = useRef(CAM_Z);
  const stateRef = useRef({
    pos: { x: 0, y: 0 },
    vel: { x: 0, y: 0 },
    snapTarget: null,
    isDragging: false,
    dragFactor: 0,
    blastPhase: hasCompletedGalleryBlast ? "done" : "idle",
    blastTime: 0,
    lastX: 0,
    lastY: 0,
    lastTime: 0,
    travel: 0,
    pointerId: null,
  });

  const handlePointerDown = (e) => {
    const s = stateRef.current;
    if (s.pointerId !== null || s.blastPhase !== "done") return;
    s.pointerId = e.pointerId;
    s.isDragging = true;
    s.snapTarget = null;
    s.vel.x = 0;
    s.vel.y = 0;
    s.lastX = e.clientX;
    s.lastY = e.clientY;
    s.lastTime = performance.now();
    s.travel = 0;
    e.currentTarget.setPointerCapture(e.pointerId);
    onDragChange?.(true);
  };

  const handlePointerMove = (e) => {
    const s = stateRef.current;
    if (!s.isDragging || e.pointerId !== s.pointerId) return;

    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const now = performance.now();
    const dt = Math.max((now - s.lastTime) / 1000, 0.008);
    const dxPx = e.clientX - s.lastX;
    const dyPx = e.clientY - s.lastY;
    s.lastX = e.clientX;
    s.lastY = e.clientY;
    s.lastTime = now;
    s.travel += Math.hypot(dxPx, dyPx);

    const worldH = 2 * Math.tan((45 * Math.PI) / 360) * camZRef.current;
    const worldW = worldH * (rect.width / rect.height);
    const dxW = (dxPx / rect.width) * worldW;
    const dyW = -(dyPx / rect.height) * worldH;

    s.pos.x += dxW;
    s.pos.y += dyW;

    const instVx = clamp(dxW / dt, -14, 14);
    const instVy = clamp(dyW / dt, -14, 14);
    s.vel.x = s.vel.x * 0.55 + instVx * 0.45;
    s.vel.y = s.vel.y * 0.55 + instVy * 0.45;
  };

  const finishDrag = (e) => {
    const s = stateRef.current;
    if (!s.isDragging || e.pointerId !== s.pointerId) return;
    s.isDragging = false;
    s.pointerId = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    onDragChange?.(false);

    if (s.travel < 6 && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ndcY = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      navTriggerRef.current?.snapClick(ndcX, ndcY);
    } else {
      navTriggerRef.current?.snapRelease();
    }
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      className="relative h-full w-full cursor-grab active:cursor-grabbing touch-none"
    >
      <Canvas
        flat
        dpr={[1.5, 2]}
        frameloop={isVisible ? "always" : "demand"}
        camera={{ position: [0, 0, CAM_Z], fov: 45, near: 0.1, far: 50 }}
        gl={{
          antialias: true,
          alpha: false,
          powerPreference: "high-performance",
        }}
      >
        <color attach="background" args={["#000000"]} />
        <InfiniteGalleryScene
          isReducedRef={isReducedRef}
          stateRef={stateRef}
          meshesRef={meshesRef}
          matsRef={matsRef}
          camZRef={camZRef}
          navTriggerRef={navTriggerRef}
          selectorBoxRef={selectorBoxRef}
          blastRequestedRef={blastRequestedRef}
          onBlastComplete={onBlastComplete}
        />
      </Canvas>
    </div>
  );
}
