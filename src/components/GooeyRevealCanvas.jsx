"use client";

import { useEffect, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

const TRAIL_COUNT = 10;
const BOUNDARY_PARTICLE_COUNT = 2200;
const WAKE_PARTICLE_COUNT = 1400;
const AMBIENT_COUNT = 80;

// Shared GLSL mask calculation injected verbatim into both the image reveal shader
// and the boundary-locked GPU particle vertex shader so fluid edges align 1:1.
const SHARED_MASK_GLSL = /* glsl */ `
  #define TRAIL_COUNT ${TRAIL_COUNT}

  vec3 permute(vec3 x) {
    return mod(((x * 34.0) + 1.0) * x, 289.0);
  }

  float snoise(vec2 v) {
    const vec4 C = vec4(
      0.211324865405187,
      0.366025403784439,
      -0.577350269189626,
      0.024390243902439
    );
    vec2 i = floor(v + dot(v, C.yy));
    vec2 x0 = v - i + dot(i, C.xx);
    vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vec4 x12 = x0.xyxy + C.xxzz;
    x12.xy -= i1;
    i = mod(i, 289.0);
    vec3 p = permute(
      permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0)
    );
    vec3 m = max(
      0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)),
      0.0
    );
    m = m * m;
    m = m * m;
    vec3 x = 2.0 * fract(p * C.www) - 1.0;
    vec3 h = abs(x) - 0.5;
    vec3 ox = floor(x + 0.5);
    vec3 a0 = x - ox;
    m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
    vec3 g;
    g.x = a0.x * x0.x + h.x * x0.y;
    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
    return 130.0 * dot(m, g);
  }

  float smin(float a, float b, float k) {
    float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
    return mix(b, a, h) - k * h * (1.0 - h);
  }

  vec2 curl2D(vec2 p) {
    float eps = 0.015;
    float n1 = snoise(vec2(p.x, p.y + eps));
    float n2 = snoise(vec2(p.x, p.y - eps));
    float n3 = snoise(vec2(p.x + eps, p.y));
    float n4 = snoise(vec2(p.x - eps, p.y));
    float dx = (n1 - n2) / (2.0 * eps);
    float dy = (n4 - n3) / (2.0 * eps);
    vec2 v = vec2(dx, dy);
    float len = length(v);
    return len > 0.0001 ? v / max(len, 1.0) : vec2(0.0);
  }

  float gooeySDF(
    vec2 uv,
    float aspect,
    vec3 trail[TRAIL_COUNT],
    vec2 pulseOrigin,
    float pulseRadius,
    float pulseStrength,
    float radius,
    float reveal,
    float time
  ) {
    vec2 p = vec2(uv.x * aspect, uv.y);
    float d = 10.0;

    for (int i = 0; i < TRAIL_COUNT; i++) {
      vec3 node = trail[i];
      if (node.z > 0.004) {
        float r = radius * node.z;
        float di = length(p - vec2(node.x * aspect, node.y)) - r;
        d = smin(d, di, 0.075);
      }
    }

    if (pulseStrength > 0.004) {
      vec2 po = vec2(pulseOrigin.x * aspect, pulseOrigin.y);
      float pDist = length(p - po);
      float bandHalf = 0.068 * pulseStrength;
      float ringD = abs(pDist - pulseRadius) - bandHalf + (1.0 - pulseStrength) * 0.14;
      d = smin(d, ringD, 0.062);
    }

    float activeAmt = max(reveal, pulseStrength);
    vec2 q = p * 3.6;
    float warp = snoise(q * 0.72 + vec2(time * 0.14, -time * 0.11));
    float n1 = snoise(q + vec2(warp * 0.58 + time * 0.22, -time * 0.17));
    float n2 = snoise(q * 2.15 + vec2(-time * 0.32, warp * 0.45 + time * 0.2));
    float disp = (n1 * 0.66 + n2 * 0.34) * 0.056 * smoothstep(0.0, 0.24, activeAmt);

    return d - disp;
  }
`;

const IMAGE_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const IMAGE_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uBaseMap;
  uniform sampler2D uRevealMap;
  uniform float uRevealYScale;
  uniform float uAspect;
  uniform vec3 uTrail[${TRAIL_COUNT}];
  uniform vec2 uPulseOrigin;
  uniform float uPulseRadius;
  uniform float uPulseStrength;
  uniform float uRadius;
  uniform float uReveal;
  uniform float uTime;
  varying vec2 vUv;

  ${SHARED_MASK_GLSL}

  vec4 sampleReveal(vec2 uv) {
    float revY = 1.0 - (1.0 - uv.y) * uRevealYScale;
    if (revY < 0.0 || revY > 1.0 || uv.x < 0.0 || uv.x > 1.0) {
      return vec4(0.0);
    }
    return texture2D(uRevealMap, vec2(uv.x, revY), -0.5);
  }

  void main() {
    float activeAmt = max(uReveal, uPulseStrength);
    vec4 base = texture2D(uBaseMap, vUv, -0.5);

    if (activeAmt < 0.004) {
      if (base.a <= 0.002) discard;
      gl_FragColor = base;
      #include <colorspace_fragment>
      return;
    }

    float d = gooeySDF(
      vUv, uAspect, uTrail, uPulseOrigin, uPulseRadius, uPulseStrength,
      uRadius, uReveal, uTime
    );

    // Hardware derivative SDF normal for crisp liquid meniscus refraction.
    vec2 grad = vec2(dFdx(d), dFdy(d));
    vec2 n = normalize(grad + vec2(1e-5, 0.0));

    float activeSmooth = smoothstep(0.0, 0.16, activeAmt);
    float mask = (1.0 - smoothstep(-0.024, 0.018, d)) * activeSmooth;

    // Tight liquid meniscus distortion + micro-chromatic split strictly on the boundary.
    float rimZone = exp(-d * d * 460.0) * activeSmooth;
    vec2 refractOff = n * rimZone * 0.0075;
    vec2 chromaOff = n * rimZone * 0.0018;

    vec4 rev;
    if (rimZone > 0.015) {
      vec4 rCol = sampleReveal(vUv + refractOff + chromaOff);
      vec4 gCol = sampleReveal(vUv + refractOff);
      vec4 bCol = sampleReveal(vUv + refractOff - chromaOff);
      rev = vec4(rCol.r, gCol.g, bCol.b, gCol.a);
    } else {
      rev = sampleReveal(vUv);
    }

    // Premultiplied reveal-over-base keeps lower mushrooms/rocks intact where reveal.a == 0.
    vec3 basePremul = base.rgb * base.a;
    vec3 overPremul = rev.rgb * rev.a + basePremul * (1.0 - rev.a);
    float overA = rev.a + base.a * (1.0 - rev.a);

    vec3 outPremul = mix(basePremul, overPremul, mask);
    float outA = mix(base.a, overA, mask);

    // Localized sunlit chlorophyll warmth inside the newly revealed foliage.
    float interiorSun = smoothstep(0.02, -0.09, d) * activeSmooth * 0.075;
    outPremul += vec3(0.95, 0.92, 0.65) * interiorSun * outA;

    // Dual-tone ridge-modulated sap filament restricted to opaque log pixels.
    vec2 noiseCoord = vec2(vUv.x * uAspect, vUv.y) * 9.5 + vec2(uTime * 0.45, -uTime * 0.35);
    float ridge = 0.55 + 0.45 * abs(snoise(noiseCoord));

    float outerGold = exp(-pow((d - 0.007) / 0.012, 2.0)) * activeSmooth * ridge * 0.42;
    float innerMoss = exp(-pow((d + 0.011) / 0.014, 2.0)) * activeSmooth * ridge * 0.28;
    float specCrest = exp(-pow(d / 0.0045, 2.0)) * activeSmooth * 0.32;

    outPremul += (
      vec3(1.0, 0.80, 0.36) * outerGold +
      vec3(0.68, 0.92, 0.34) * innerMoss +
      vec3(1.0, 0.96, 0.86) * specCrest
    ) * outA;

    if (outA <= 0.002) discard;

    vec3 outRgb = outPremul / max(outA, 0.0001);
    gl_FragColor = vec4(outRgb, outA);
    #include <colorspace_fragment>
  }
`;

// Shared velocity-stretched anamorphic bokeh fragment shader for both GPU particle layers.
const BOKEH_PARTICLE_FRAGMENT_SHADER = /* glsl */ `
  varying float vAlpha;
  varying float vTemp;
  varying vec2 vVelDir;
  varying float vSpeed;

  void main() {
    if (vAlpha <= 0.004) discard;

    vec2 c = gl_PointCoord - 0.5;
    // Flip Y for point sprite orientation matching screen velocity.
    vec2 dir = vec2(vVelDir.x, -vVelDir.y);
    float along = dot(c, dir);
    vec2 perp = c - dir * along;

    // Fast droplets subtly elongate along their travel direction; slow spores stay round bokeh.
    float stretch = 1.0 + clamp(vSpeed * 1.45, 0.0, 1.85);
    float r2 = (along / stretch) * (along / stretch) + dot(perp, perp);
    if (r2 > 0.25) discard;

    float core = exp(-r2 * 30.0);
    float halo = exp(-r2 * 7.8) * 0.42;
    float glow = core + halo;

    vec3 deepGold = vec3(0.96, 0.77, 0.35);
    vec3 champagne = vec3(1.0, 0.90, 0.64);
    vec3 warmWhite = vec3(1.0, 0.97, 0.91);
    vec3 mossGold = vec3(0.72, 0.91, 0.41);

    vec3 col;
    if (vTemp < 0.45) {
      col = mix(deepGold, champagne, vTemp / 0.45);
    } else if (vTemp < 0.85) {
      col = mix(champagne, warmWhite, (vTemp - 0.45) / 0.4);
    } else {
      col = mix(champagne, mossGold, (vTemp - 0.85) / 0.15);
    }

    float alpha = clamp(glow * vAlpha, 0.0, 1.0);
    gl_FragColor = vec4(col, alpha);
    #include <colorspace_fragment>
  }
`;

// Layer A: boundary-locked curl-swirl micro-dust hugging the exact shared gooeySDF perimeter.
const BOUNDARY_VERTEX_SHADER = /* glsl */ `
  attribute vec4 aParams; // x: angle, y: ringBias, z: phase, w: speed
  attribute vec4 aStyle;  // x: sizeRand, y: colorTemp, z: lobePick, w: scatterSeed

  uniform float uAspect;
  uniform vec3 uTrail[${TRAIL_COUNT}];
  uniform vec2 uPulseOrigin;
  uniform float uPulseRadius;
  uniform float uPulseStrength;
  uniform vec2 uVel;
  uniform float uRadius;
  uniform float uReveal;
  uniform float uTime;
  uniform float uPixelRatio;

  varying float vAlpha;
  varying float vTemp;
  varying vec2 vVelDir;
  varying float vSpeed;

  ${SHARED_MASK_GLSL}

  void main() {
    float ang = aParams.x;
    float ringBias = aParams.y;
    float phase = aParams.z;
    float speed = aParams.w;

    float sizeRand = aStyle.x;
    float colorTemp = aStyle.y;
    float lobePick = aStyle.z;
    float scatterSeed = aStyle.w;

    float activeAmt = max(uReveal, uPulseStrength);
    float show = smoothstep(0.015, 0.2, activeAmt);
    if (show <= 0.002) {
      vAlpha = 0.0;
      vVelDir = vec2(1.0, 0.0);
      vSpeed = 0.0;
      gl_PointSize = 0.0;
      gl_Position = vec4(-2.0, -2.0, 0.0, 1.0);
      return;
    }

    vec2 dir = vec2(cos(ang), sin(ang));
    vec2 p;
    bool usePulse = (uPulseStrength > 0.06 && lobePick > 0.68);
    if (usePulse) {
      p = vec2(uPulseOrigin.x * uAspect, uPulseOrigin.y) + dir * max(0.02, uPulseRadius);
    } else {
      vec3 node = uTrail[0];
      if (lobePick > 0.54) node = uTrail[6];
      else if (lobePick > 0.36) node = uTrail[4];
      else if (lobePick > 0.18) node = uTrail[2];
      float energy = max(node.z, 0.25);
      p = vec2(node.x * uAspect, node.y) + dir * max(0.04, uRadius * energy * 0.85);
    }

    // 2 clamped Newton projection steps lock every particle onto exact d == 0.
    float eps = 0.004;
    vec2 n = dir;
    for (int i = 0; i < 2; i++) {
      vec2 sampleUv = vec2(p.x / uAspect, p.y);
      float d = gooeySDF(
        sampleUv, uAspect, uTrail, uPulseOrigin, uPulseRadius, uPulseStrength,
        uRadius, uReveal, uTime
      );
      float dx = gooeySDF(
        vec2((p.x + eps) / uAspect, p.y),
        uAspect, uTrail, uPulseOrigin, uPulseRadius, uPulseStrength,
        uRadius, uReveal, uTime
      ) - d;
      float dy = gooeySDF(
        vec2(p.x / uAspect, p.y + eps),
        uAspect, uTrail, uPulseOrigin, uPulseRadius, uPulseStrength,
        uRadius, uReveal, uTime
      ) - d;
      n = normalize(vec2(dx, dy) + vec2(1e-5, 0.0));
      p -= n * clamp(d, -0.22, 0.22);
    }

    float life = fract(phase + uTime * (0.22 + speed * 0.28));
    vec2 curl = curl2D(p * 3.8 + vec2(uTime * 0.22, phase * 7.0));
    float outward = ringBias * (0.012 + 0.088 * life);
    float buoyantY = (0.012 + 0.032 * speed) * life;

    vec2 velAspect = vec2(uVel.x * uAspect, uVel.y);
    float velMag = length(velAspect);
    float scatter = smoothstep(0.08, 0.65, scatterSeed) * min(velMag, 2.4) * (0.014 + 0.058 * life * (0.4 + ringBias));

    vec2 motion = n * (outward + scatter) + curl * (0.018 + 0.038 * life) + vec2(0.0, buoyantY) + velAspect * (-0.012 * life * scatterSeed);
    vec2 finalP = p + motion;
    vec2 particleUv = vec2(finalP.x / uAspect, finalP.y);

    vec2 flowDir = curl * 0.6 + n * (0.4 + scatter * 6.0) - velAspect * 0.35;
    float flowLen = length(flowDir);
    vVelDir = flowLen > 0.0001 ? flowDir / flowLen : n;
    vSpeed = clamp((velMag * scatterSeed * 0.6) + (usePulse ? uPulseStrength * 0.55 : 0.0), 0.0, 1.4);

    float fadeIn = smoothstep(0.0, 0.14, life);
    float fadeOut = 1.0 - smoothstep(0.55, 1.0, life);
    float distFade = exp(-ringBias * 2.2);
    float twinkle = 0.7 + 0.3 * sin(uTime * (2.8 + speed * 4.2) + phase * 31.4);

    vAlpha = clamp(fadeIn * fadeOut * (0.32 + 0.68 * distFade) * twinkle * show * 0.92, 0.0, 1.0);
    vTemp = colorTemp;

    float cssSize = mix(1.4, 6.2, sizeRand * sizeRand) * (0.85 + 0.4 * (1.0 - life * 0.55));
    gl_PointSize = cssSize * uPixelRatio * show;
    gl_Position = vec4(particleUv * 2.0 - 1.0, 0.0, 1.0);
  }
`;

// Layer B: real-physics curl-fluid spore wake + ambient forest fireflies.
const WAKE_VERTEX_SHADER = /* glsl */ `
  attribute vec4 aPosLife;  // xy: uv, z: age, w: maxLife (<0 inactive)
  attribute vec4 aVelStyle; // xy: vel, z: sizeSeed, w: colorTemp

  uniform float uPixelRatio;
  uniform float uTime;

  varying float vAlpha;
  varying float vTemp;
  varying vec2 vVelDir;
  varying float vSpeed;

  void main() {
    float age = aPosLife.z;
    float maxLife = aPosLife.w;
    if (maxLife <= 0.0) {
      vAlpha = 0.0;
      vVelDir = vec2(1.0, 0.0);
      vSpeed = 0.0;
      gl_PointSize = 0.0;
      gl_Position = vec4(-2.0, -2.0, 0.0, 1.0);
      return;
    }

    float t = clamp(age / maxLife, 0.0, 1.0);
    float isAmbient = step(900.0, maxLife);
    vec2 vel = aVelStyle.xy;
    float spd = length(vel);
    float sizeSeed = aVelStyle.z;

    vVelDir = spd > 0.0005 ? vel / spd : vec2(0.0, 1.0);
    vSpeed = isAmbient > 0.5 ? 0.0 : clamp(spd * 2.2, 0.0, 1.5);
    vTemp = aVelStyle.w;

    if (isAmbient > 0.5) {
      float pulse = 0.45 + 0.55 * sin(uTime * (0.9 + sizeSeed * 1.4) + age);
      vAlpha = clamp(pulse * 0.42, 0.0, 0.45);
      gl_PointSize = mix(1.5, 3.6, sizeSeed) * uPixelRatio;
    } else {
      float fadeIn = smoothstep(0.0, 0.08, t);
      float fadeOut = pow(1.0 - t, 1.35);
      vAlpha = clamp(fadeIn * fadeOut * 0.88, 0.0, 1.0);
      gl_PointSize = mix(1.8, 7.6, sizeSeed * sizeSeed) * (1.0 - t * 0.4) * uPixelRatio;
    }

    gl_Position = vec4(aPosLife.xy * 2.0 - 1.0, 0.0, 1.0);
  }
`;

function seeded(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

// Fast allocation-free 2D divergence-free curl-like flow field for stateful wake spores.
function sampleCurl(x, y, t) {
  const s = 5.4;
  const px = x * s + t * 0.25;
  const py = y * s - t * 0.18;
  const a = Math.sin(py * 1.7 + Math.cos(px * 1.3 + t * 0.4));
  const b = Math.cos(px * 1.6 - Math.sin(py * 1.4 - t * 0.35));
  return [a * 0.045, b * 0.045];
}

function GooeyRevealScene({
  baseSrc,
  revealSrc,
  revealYScale,
  pointerRef,
  pulseRef,
  onReady,
}) {
  const { gl, size, invalidate } = useThree();
  const planeRef = useRef(null);
  const boundaryRef = useRef(null);
  const wakeRef = useRef(null);
  const matsRef = useRef({ img: null, boundary: null, wake: null });
  const wakeAttrsRef = useRef({ posLife: null, velStyle: null, cursor: AMBIENT_COUNT });
  const readySentRef = useRef(false);
  const loadedCountRef = useRef(0);
  const onReadyRef = useRef(onReady);

  const simRef = useRef({
    trailX: new Float32Array(TRAIL_COUNT).fill(0.5),
    trailY: new Float32Array(TRAIL_COUNT).fill(0.5),
    trailZ: new Float32Array(TRAIL_COUNT).fill(0),
    vx: 0,
    vy: 0,
    reveal: 0,
    time: 0,
    spawnAccum: 0,
  });

  useEffect(() => {
    onReadyRef.current = onReady;
  }, [onReady]);

  // Build all 3 draw-call geometries, shaders, particle buffers, and textures inside useEffect.
  useEffect(() => {
    let disposed = false;
    gl.setClearColor(0x000000, 0);
    readySentRef.current = false;
    loadedCountRef.current = 0;

    const maxAnisotropy = Math.min(gl.capabilities.getMaxAnisotropy(), 16);
    const placeholder = new THREE.DataTexture(
      new Uint8Array([0, 0, 0, 0]),
      1,
      1,
      THREE.RGBAFormat
    );
    placeholder.needsUpdate = true;

    const trailUniforms = Array.from(
      { length: TRAIL_COUNT },
      () => new THREE.Vector3(0.5, 0.5, 0)
    );

    // Draw Call #1: Refractive Liquid Meniscus Image Blend Plane
    const planeGeo = new THREE.PlaneGeometry(2, 2);
    const imgMat = new THREE.ShaderMaterial({
      vertexShader: IMAGE_VERTEX_SHADER,
      fragmentShader: IMAGE_FRAGMENT_SHADER,
      uniforms: {
        uBaseMap: { value: placeholder },
        uRevealMap: { value: placeholder },
        uRevealYScale: { value: revealYScale },
        uAspect: { value: 16 / 9 },
        uTrail: { value: trailUniforms },
        uPulseOrigin: { value: new THREE.Vector2(0.5, 0.5) },
        uPulseRadius: { value: 0.0 },
        uPulseStrength: { value: 0.0 },
        uRadius: { value: 0.145 },
        uReveal: { value: 0.0 },
        uTime: { value: 0.0 },
      },
      transparent: true,
      toneMapped: false,
      depthTest: false,
      depthWrite: false,
    });

    // Draw Call #2: Boundary-Locked Curl-Swirl Micro-Dust (2,200 points)
    const bPos = new Float32Array(BOUNDARY_PARTICLE_COUNT * 3);
    const bParams = new Float32Array(BOUNDARY_PARTICLE_COUNT * 4);
    const bStyles = new Float32Array(BOUNDARY_PARTICLE_COUNT * 4);
    for (let i = 0; i < BOUNDARY_PARTICLE_COUNT; i++) {
      bParams[i * 4 + 0] = seeded(i * 1.13 + 1.7) * Math.PI * 2;
      bParams[i * 4 + 1] = Math.pow(seeded(i * 2.31 + 4.3), 2.75);
      bParams[i * 4 + 2] = seeded(i * 3.77 + 9.1);
      bParams[i * 4 + 3] = seeded(i * 5.09 + 2.9);

      bStyles[i * 4 + 0] = seeded(i * 7.19 + 6.7);
      bStyles[i * 4 + 1] = seeded(i * 9.41 + 11.3);
      bStyles[i * 4 + 2] = seeded(i * 11.83 + 5.5);
      bStyles[i * 4 + 3] = seeded(i * 13.57 + 8.1);
    }

    const bGeo = new THREE.BufferGeometry();
    bGeo.setAttribute("position", new THREE.BufferAttribute(bPos, 3));
    bGeo.setAttribute("aParams", new THREE.BufferAttribute(bParams, 4));
    bGeo.setAttribute("aStyle", new THREE.BufferAttribute(bStyles, 4));

    const bMat = new THREE.ShaderMaterial({
      vertexShader: BOUNDARY_VERTEX_SHADER,
      fragmentShader: BOKEH_PARTICLE_FRAGMENT_SHADER,
      uniforms: {
        uAspect: { value: 16 / 9 },
        uTrail: { value: trailUniforms },
        uPulseOrigin: { value: new THREE.Vector2(0.5, 0.5) },
        uPulseRadius: { value: 0.0 },
        uPulseStrength: { value: 0.0 },
        uVel: { value: new THREE.Vector2(0, 0) },
        uRadius: { value: 0.145 },
        uReveal: { value: 0.0 },
        uTime: { value: 0.0 },
        uPixelRatio: { value: gl.getPixelRatio() },
      },
      transparent: true,
      toneMapped: false,
      depthTest: false,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.SrcAlphaFactor,
      blendDst: THREE.OneFactor,
      blendSrcAlpha: THREE.OneFactor,
      blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    });

    // Draw Call #3: Stateful Curl-Fluid Wake Spores + Ambient Forest Fireflies (1,400 points)
    const wPos = new Float32Array(WAKE_PARTICLE_COUNT * 3);
    const wPosLife = new Float32Array(WAKE_PARTICLE_COUNT * 4);
    const wVelStyle = new Float32Array(WAKE_PARTICLE_COUNT * 4);

    for (let i = 0; i < AMBIENT_COUNT; i++) {
      wPosLife[i * 4 + 0] = 0.06 + seeded(i * 3.1 + 1.2) * 0.88;
      wPosLife[i * 4 + 1] = 0.15 + seeded(i * 4.7 + 2.8) * 0.53;
      wPosLife[i * 4 + 2] = seeded(i * 5.9 + 7.1) * Math.PI * 2;
      wPosLife[i * 4 + 3] = 999.0; // sentinel marking persistent ambient firefly

      wVelStyle[i * 4 + 0] = (seeded(i * 2.1 + 0.9) - 0.5) * 0.008;
      wVelStyle[i * 4 + 1] = 0.004 + seeded(i * 6.3 + 3.4) * 0.007;
      wVelStyle[i * 4 + 2] = seeded(i * 8.1 + 5.6);
      wVelStyle[i * 4 + 3] = seeded(i * 9.7 + 1.5) > 0.72 ? 0.92 : seeded(i * 7.3 + 2.1) * 0.7;
    }

    for (let i = AMBIENT_COUNT; i < WAKE_PARTICLE_COUNT; i++) {
      wPosLife[i * 4 + 0] = -2.0;
      wPosLife[i * 4 + 1] = -2.0;
      wPosLife[i * 4 + 2] = 0.0;
      wPosLife[i * 4 + 3] = -1.0;
    }

    const wPosLifeAttr = new THREE.BufferAttribute(wPosLife, 4);
    wPosLifeAttr.setUsage(THREE.DynamicDrawUsage);
    const wVelStyleAttr = new THREE.BufferAttribute(wVelStyle, 4);
    wVelStyleAttr.setUsage(THREE.DynamicDrawUsage);

    const wGeo = new THREE.BufferGeometry();
    wGeo.setAttribute("position", new THREE.BufferAttribute(wPos, 3));
    wGeo.setAttribute("aPosLife", wPosLifeAttr);
    wGeo.setAttribute("aVelStyle", wVelStyleAttr);

    const wMat = new THREE.ShaderMaterial({
      vertexShader: WAKE_VERTEX_SHADER,
      fragmentShader: BOKEH_PARTICLE_FRAGMENT_SHADER,
      uniforms: {
        uPixelRatio: { value: gl.getPixelRatio() },
        uTime: { value: 0.0 },
      },
      transparent: true,
      toneMapped: false,
      depthTest: false,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.SrcAlphaFactor,
      blendDst: THREE.OneFactor,
      blendSrcAlpha: THREE.OneFactor,
      blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    });

    matsRef.current = { img: imgMat, boundary: bMat, wake: wMat };
    wakeAttrsRef.current = {
      posLife: wPosLifeAttr,
      velStyle: wVelStyleAttr,
      cursor: AMBIENT_COUNT,
    };

    if (planeRef.current) {
      planeRef.current.geometry = planeGeo;
      planeRef.current.material = imgMat;
    }
    if (boundaryRef.current) {
      boundaryRef.current.geometry = bGeo;
      boundaryRef.current.material = bMat;
    }
    if (wakeRef.current) {
      wakeRef.current.geometry = wGeo;
      wakeRef.current.material = wMat;
    }

    const loadedTextures = [];
    const loader = new THREE.TextureLoader();

    const configureTex = (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = true;
      tex.anisotropy = maxAnisotropy;
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.needsUpdate = true;
    };

    const handleTexReady = () => {
      loadedCountRef.current += 1;
      invalidate();
    };

    loader.load(baseSrc, (tex) => {
      if (disposed) {
        tex.dispose();
        return;
      }
      configureTex(tex);
      loadedTextures.push(tex);
      imgMat.uniforms.uBaseMap.value = tex;
      handleTexReady();
    });

    loader.load(revealSrc, (tex) => {
      if (disposed) {
        tex.dispose();
        return;
      }
      configureTex(tex);
      loadedTextures.push(tex);
      imgMat.uniforms.uRevealMap.value = tex;
      handleTexReady();
    });

    return () => {
      disposed = true;
      loadedTextures.forEach((tex) => tex.dispose());
      placeholder.dispose();
      imgMat.dispose();
      bMat.dispose();
      wMat.dispose();
      planeGeo.dispose();
      bGeo.dispose();
      wGeo.dispose();
      matsRef.current = { img: null, boundary: null, wake: null };
      wakeAttrsRef.current = { posLife: null, velStyle: null, cursor: AMBIENT_COUNT };
    };
  }, [baseSrc, revealSrc, revealYScale, gl, invalidate]);

  useFrame((_, delta) => {
    const { img: imgMat, boundary: bMat, wake: wMat } = matsRef.current;
    const { posLife: posLifeAttr, velStyle: velStyleAttr } = wakeAttrsRef.current;
    if (!imgMat || !bMat || !wMat || !posLifeAttr || !velStyleAttr) return;

    const dt = Math.min(delta, 0.05);
    const s = simRef.current;
    const ptr = pointerRef.current;
    const pulse = pulseRef.current;
    const aspect = size.height > 0 ? size.width / size.height : 16 / 9;

    s.time += dt;

    // Snap ribbon nodes on entry so the fluid pool blooms right under the cursor.
    if (ptr.justEntered) {
      ptr.justEntered = false;
      if (s.reveal < 0.04) {
        s.trailX.fill(ptr.tx);
        s.trailY.fill(ptr.ty);
        s.trailZ.fill(0);
        s.vx = 0;
        s.vy = 0;
      }
    }

    const prevX = s.trailX[0];
    const prevY = s.trailY[0];

    // Smooth 10-node exponentially decaying metaball ribbon.
    const headAlpha = 1 - Math.exp(-12.5 * dt);
    s.trailX[0] += (ptr.tx - s.trailX[0]) * headAlpha;
    s.trailY[0] += (ptr.ty - s.trailY[0]) * headAlpha;

    const targetReveal = ptr.active ? 1 : 0;
    const rRate = targetReveal > s.reveal ? 5.6 : 2.6;
    s.reveal += (targetReveal - s.reveal) * (1 - Math.exp(-rRate * dt));
    if (s.reveal < 0.001 && targetReveal === 0) {
      s.reveal = 0;
    }

    s.trailZ[0] = s.reveal > 0.001 ? 0.5 + 0.5 * s.reveal : 0;

    for (let i = 1; i < TRAIL_COUNT; i++) {
      const followRate = Math.max(2.4, 11.2 - i * 0.92);
      const a = 1 - Math.exp(-followRate * dt);
      s.trailX[i] += (s.trailX[i - 1] - s.trailX[i]) * a;
      s.trailY[i] += (s.trailY[i - 1] - s.trailY[i]) * a;

      const decay = Math.max(0.28, 1 - i * 0.068);
      const targetZ = ptr.active ? s.trailZ[i - 1] * decay : s.trailZ[i] * Math.exp(-2.8 * dt);
      s.trailZ[i] += (targetZ - s.trailZ[i]) * (1 - Math.exp(-6.5 * dt));
      if (s.trailZ[i] < 0.003) s.trailZ[i] = 0;
    }

    const trailUniforms = imgMat.uniforms.uTrail.value;
    for (let i = 0; i < TRAIL_COUNT; i++) {
      trailUniforms[i].set(s.trailX[i], s.trailY[i], s.trailZ[i]);
    }

    const invDt = dt > 0.0001 ? 1 / dt : 60;
    const rawVx = (s.trailX[0] - prevX) * invDt;
    const rawVy = (s.trailY[0] - prevY) * invDt;
    const vAlpha = 1 - Math.exp(-7.5 * dt);
    s.vx += (rawVx - s.vx) * vAlpha;
    s.vy += (rawVy - s.vy) * vAlpha;
    const speed = Math.hypot(s.vx * aspect, s.vy);

    // Advance click/tap bloom shockwave ring.
    if (pulse.strength > 0.002) {
      pulse.radius += dt * 0.68;
      pulse.strength *= Math.exp(-1.55 * dt);
      if (pulse.strength < 0.004) {
        pulse.strength = 0;
        pulse.radius = 0;
      }
    }

    // Stateful curl-fluid wake simulation (pre-allocated typed arrays, zero per-frame allocations).
    const pl = posLifeAttr.array;
    const vs = velStyleAttr.array;
    const spawnSpore = (sx, sy, svx, svy, maxLife, sizeSeed, temp) => {
      const idx = wakeAttrsRef.current.cursor;
      const o = idx * 4;
      pl[o + 0] = sx;
      pl[o + 1] = sy;
      pl[o + 2] = 0;
      pl[o + 3] = maxLife;
      vs[o + 0] = svx;
      vs[o + 1] = svy;
      vs[o + 2] = sizeSeed;
      vs[o + 3] = temp;
      wakeAttrsRef.current.cursor =
        idx + 1 >= WAKE_PARTICLE_COUNT ? AMBIENT_COUNT : idx + 1;
    };

    // Click/tap radial spore burst (~220 glowing golden + sunlit-moss spores).
    if (pulse.pendingBurst) {
      pulse.pendingBurst = false;
      const burstCount = 220;
      for (let i = 0; i < burstCount; i++) {
        const ang = (i / burstCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.14;
        const r = 0.015 + Math.random() * 0.03;
        const burstSpd = 0.11 + Math.random() * 0.24;
        const vx = (Math.cos(ang) * burstSpd) / aspect;
        const vy = Math.sin(ang) * burstSpd + 0.02;
        const maxLife = 1.15 + Math.random() * 1.45;
        const temp = Math.random() > 0.86 ? 0.92 : Math.random() * 0.82;
        spawnSpore(
          pulse.x + (Math.cos(ang) * r) / aspect,
          pulse.y + Math.sin(ang) * r,
          vx,
          vy,
          maxLife,
          Math.random(),
          temp
        );
      }
    }

    // Continuous rim wake emissions along the moving fluid trail.
    if (s.reveal > 0.08) {
      s.spawnAccum += (6.0 + Math.min(speed * 18.0, 22.0)) * dt * 60.0 * 0.35;
      const emitCount = Math.min(20, Math.floor(s.spawnAccum));
      s.spawnAccum -= emitCount;
      const baseR = 0.145 * Math.max(0.45, s.trailZ[0]);
      for (let i = 0; i < emitCount; i++) {
        const nodeIdx = Math.min(3, Math.floor(Math.random() * 4));
        const ang = Math.random() * Math.PI * 2;
        const rJitter = baseR * (0.76 + Math.random() * 0.42);
        const nx = Math.cos(ang);
        const ny = Math.sin(ang);
        const sx = s.trailX[nodeIdx] + (nx * rJitter) / aspect;
        const sy = s.trailY[nodeIdx] + ny * rJitter;
        const outwardSpd = 0.018 + Math.random() * 0.048 + Math.min(speed * 0.08, 0.14);
        const swirlSpd = (Math.random() - 0.5) * 0.05;
        const svx = (nx * outwardSpd - ny * swirlSpd) / aspect + s.vx * 0.24;
        const svy = ny * outwardSpd + nx * swirlSpd + s.vy * 0.24 + 0.018;
        const temp = Math.random() > 0.88 ? 0.92 : Math.random() * 0.82;
        spawnSpore(sx, sy, svx, svy, 1.4 + Math.random() * 1.8, Math.random(), temp);
      }
    }

    // Update ambient forest fireflies (indices 0..AMBIENT_COUNT-1).
    for (let i = 0; i < AMBIENT_COUNT; i++) {
      const o = i * 4;
      const [cx, cy] = sampleCurl(pl[o + 0], pl[o + 1], s.time * 0.45 + i * 0.1);
      pl[o + 0] += (vs[o + 0] + cx * 0.18) * dt;
      pl[o + 1] += (vs[o + 1] + cy * 0.18) * dt;
      if (pl[o + 1] > 0.7) pl[o + 1] = 0.14;
      if (pl[o + 0] < 0.03) pl[o + 0] = 0.97;
      if (pl[o + 0] > 0.97) pl[o + 0] = 0.03;
    }

    // Update free-drifting curl-fluid wake spores (indices AMBIENT_COUNT..WAKE_PARTICLE_COUNT-1).
    const drag = Math.exp(-2.1 * dt);
    for (let i = AMBIENT_COUNT; i < WAKE_PARTICLE_COUNT; i++) {
      const o = i * 4;
      const maxLife = pl[o + 3];
      if (maxLife <= 0) continue;
      const age = pl[o + 2] + dt;
      if (age >= maxLife) {
        pl[o + 3] = -1.0;
        continue;
      }
      pl[o + 2] = age;

      const px = pl[o + 0];
      const py = pl[o + 1];
      const [cx, cy] = sampleCurl(px, py, s.time);

      const nvx = vs[o + 0] * drag + (cx / aspect) * dt * 2.1;
      const nvy = vs[o + 1] * drag + (cy + 0.016) * dt * 2.1;
      vs[o + 0] = nvx;
      vs[o + 1] = nvy;
      pl[o + 0] = px + nvx * dt;
      pl[o + 1] = py + nvy * dt;
    }

    posLifeAttr.needsUpdate = true;
    velStyleAttr.needsUpdate = true;

    const iu = imgMat.uniforms;
    iu.uAspect.value = aspect;
    iu.uPulseOrigin.value.set(pulse.x, pulse.y);
    iu.uPulseRadius.value = pulse.radius;
    iu.uPulseStrength.value = pulse.strength;
    iu.uReveal.value = s.reveal;
    iu.uTime.value = s.time;

    const bu = bMat.uniforms;
    bu.uAspect.value = aspect;
    bu.uPulseOrigin.value.set(pulse.x, pulse.y);
    bu.uPulseRadius.value = pulse.radius;
    bu.uPulseStrength.value = pulse.strength;
    bu.uVel.value.set(s.vx, s.vy);
    bu.uReveal.value = s.reveal;
    bu.uTime.value = s.time;
    bu.uPixelRatio.value = gl.getPixelRatio();

    wMat.uniforms.uPixelRatio.value = gl.getPixelRatio();
    wMat.uniforms.uTime.value = s.time;

    if (loadedCountRef.current >= 2 && !readySentRef.current) {
      readySentRef.current = true;
      onReadyRef.current?.();
    }
  });

  return (
    <>
      <mesh ref={planeRef} frustumCulled={false} renderOrder={1} />
      <points ref={boundaryRef} frustumCulled={false} renderOrder={2} />
      <points ref={wakeRef} frustumCulled={false} renderOrder={3} />
    </>
  );
}

export default function GooeyRevealCanvas({
  baseSrc,
  revealSrc,
  baseWidth,
  baseHeight,
  revealWidth,
  revealHeight,
  isVisible = true,
  onReady,
  onHoverChange,
  className = "",
}) {
  const containerRef = useRef(null);
  const pointerRef = useRef({
    tx: 0.5,
    ty: 0.5,
    active: false,
    justEntered: false,
  });
  const pulseRef = useRef({
    x: 0.5,
    y: 0.5,
    radius: 0,
    strength: 0,
    pendingBurst: false,
  });

  const revealYScale =
    baseWidth > 0 && revealWidth > 0 && revealHeight > 0
      ? baseHeight / baseWidth / (revealHeight / revealWidth)
      : 1;

  const updatePointerUv = (e) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerRef.current.tx = Math.max(
      0,
      Math.min(1, (e.clientX - rect.left) / rect.width)
    );
    pointerRef.current.ty = Math.max(
      0,
      Math.min(1, 1 - (e.clientY - rect.top) / rect.height)
    );
  };

  const handlePointerEnter = (e) => {
    if (e.pointerType === "touch") return;
    updatePointerUv(e);
    if (!pointerRef.current.active) {
      pointerRef.current.justEntered = true;
    }
    pointerRef.current.active = true;
    onHoverChange?.(true);
  };

  const handlePointerMove = (e) => {
    updatePointerUv(e);
    if (e.pointerType !== "touch" && !pointerRef.current.active) {
      pointerRef.current.justEntered = true;
      pointerRef.current.active = true;
      onHoverChange?.(true);
    }
  };

  const handlePointerLeave = (e) => {
    if (e.pointerType === "touch") return;
    pointerRef.current.active = false;
    onHoverChange?.(false);
  };

  const handlePointerDown = (e) => {
    updatePointerUv(e);
    pointerRef.current.justEntered = true;
    pointerRef.current.active = true;
    pulseRef.current.x = pointerRef.current.tx;
    pulseRef.current.y = pointerRef.current.ty;
    pulseRef.current.radius = 0.02;
    pulseRef.current.strength = 1.0;
    pulseRef.current.pendingBurst = true;
    onHoverChange?.(true);
  };

  const handlePointerUp = (e) => {
    if (e.pointerType === "touch") {
      pointerRef.current.active = false;
      onHoverChange?.(false);
    }
  };

  return (
    <div
      ref={containerRef}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className={className || "relative h-full w-full"}
    >
      <Canvas
        flat
        dpr={[1.5, 2]}
        frameloop={isVisible ? "always" : "demand"}
        gl={{
          alpha: true,
          antialias: true,
          premultipliedAlpha: true,
          powerPreference: "high-performance",
        }}
      >
        <GooeyRevealScene
          baseSrc={baseSrc}
          revealSrc={revealSrc}
          revealYScale={revealYScale}
          pointerRef={pointerRef}
          pulseRef={pulseRef}
          onReady={onReady}
        />
      </Canvas>
    </div>
  );
}
