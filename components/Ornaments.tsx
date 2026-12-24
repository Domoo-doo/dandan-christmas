import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TreeMode } from '../types';

interface OrnamentsProps {
  mode: TreeMode;
  count?: number;
}

// ============================================================================
// 1. Flowing Spiral Light Ribbons + Floor Stardust Vortex Ring Shader
// ============================================================================
const ribbonVertexShader = `
  uniform float uTime;
  uniform float uProgress;
  uniform float uPixelRatio;

  attribute vec3 aChaosPos;
  attribute vec3 aTargetPos;
  attribute float aPhase;
  attribute float aSize;
  attribute float aKind; // 0 = spiral ribbon, 1 = ground vortex ring
  attribute vec3 aColor;

  varying vec3 vColor;
  varying float vAlpha;

  float cubicInOut(float t) {
    return t < 0.5
      ? 4.0 * t * t * t
      : 1.0 - pow(-2.0 * t + 2.0, 3.0) / 2.0;
  }

  void main() {
    float localProgress = clamp(uProgress * 1.2 - fract(aPhase) * 0.2, 0.0, 1.0);
    float eased = cubicInOut(localProgress);

    vec3 pos = mix(aChaosPos, aTargetPos, eased);

    // Direction: ribbons rotate gently with the tree, ground vortex swirls counter-clockwise
    float rotSpeed = aKind < 0.5 ? 0.14 : -0.18;
    float angle = uTime * rotSpeed * (0.4 + 0.6 * eased);
    float c = cos(angle);
    float s = sin(angle);

    // Gentle liquid ripple on the ground vortex rings
    if (aKind > 0.5 && eased > 0.3) {
      float dist = length(pos.xz);
      pos.y += sin(dist * 1.15 - uTime * 1.8 + aPhase * 6.28) * 0.14 * eased;
    }

    vec3 rotated = vec3(
      pos.x * c - pos.z * s,
      pos.y,
      pos.x * s + pos.z * c
    );

    vec4 mvPosition = modelViewMatrix * vec4(rotated, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    // Flowing light pulse traveling upward along the spiral ribbons
    float flowWave = aKind < 0.5
      ? 0.58 + 0.48 * sin(aPhase * 18.0 - uTime * 3.4)
      : 0.55 + 0.45 * sin(aPhase * 12.0 + uTime * 2.0);

    float pointSize = aSize * (0.75 + 0.4 * flowWave);
    gl_PointSize = clamp(pointSize * uPixelRatio * (27.0 / max(-mvPosition.z, 1.0)), 1.3, 26.0);

    vec3 col = aColor;
    if (aKind < 0.5) {
      // Pearlescent highlight riding the silk ribbon wave
      col += vec3(0.22, 0.14, 0.19) * smoothstep(0.62, 1.06, flowWave);
    }

    // Gently soften spiral ribbons near the narrow tree apex so the top stays dreamy, not blown out
    float heightNorm = clamp(aTargetPos.y / 12.6, 0.0, 1.0);
    float apexSoften = aKind < 0.5 ? mix(1.0, 1.0 - 0.55 * smoothstep(0.65, 1.0, heightNorm), eased) : 1.0;

    vColor = col;
    vAlpha = (aKind < 0.5 ? 0.55 : 0.45) * apexSoften * clamp(flowWave, 0.25, 1.0);
  }
`;

const ribbonFragmentShader = `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;

    float glow = exp(-d * d * 15.0);
    float core = exp(-d * d * 55.0);
    gl_FragColor = vec4(vColor + vec3(0.14, 0.09, 0.12) * core, vAlpha * (glow * 0.68 + core * 0.58));
  }
`;

// ============================================================================
// 2. Artistic 4-Ray Diamond Starlight & Pink Bokeh Particle Ornaments Shader
//    (Dreamy pink base + delicate champagne-gold & ice-blue starlight color accents)
// ============================================================================
const flareVertexShader = `
  uniform float uTime;
  uniform float uProgress;
  uniform float uPixelRatio;

  attribute vec3 aChaosPos;
  attribute vec3 aTargetPos;
  attribute float aRandom;
  attribute float aSize;
  attribute vec3 aColor;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vTwinkle;
  varying float vIsStar;

  float cubicInOut(float t) {
    return t < 0.5
      ? 4.0 * t * t * t
      : 1.0 - pow(-2.0 * t + 2.0, 3.0) / 2.0;
  }

  void main() {
    float localProgress = clamp(uProgress * 1.25 - aRandom * 0.25, 0.0, 1.0);
    float eased = cubicInOut(localProgress);

    vec3 pos = mix(aChaosPos, aTargetPos, eased);

    // Subtle floating bob
    pos.y += sin(uTime * 1.8 + aRandom * 30.0) * 0.08;

    float angle = uTime * 0.14 * (0.4 + 0.6 * eased);
    float c = cos(angle);
    float s = sin(angle);
    vec3 rotated = vec3(
      pos.x * c - pos.z * s,
      pos.y,
      pos.x * s + pos.z * c
    );

    vec4 mvPosition = modelViewMatrix * vec4(rotated, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float twinkle = 0.55 + 0.45 * sin(uTime * (2.2 + aRandom * 3.5) + aRandom * 80.0);
    vTwinkle = twinkle;
    vIsStar = step(0.45, aRandom); // 55% delicate diamond star-flares, 45% dreamy soft bokeh orbs

    float size = aSize * (0.75 + 0.4 * twinkle);
    gl_PointSize = clamp(size * uPixelRatio * (33.0 / max(-mvPosition.z, 1.0)), 3.5, 50.0);

    float heightNorm = clamp(aTargetPos.y / 12.4, 0.0, 1.0);
    float apexSoften = mix(1.0, 1.0 - 0.48 * smoothstep(0.68, 1.0, heightNorm), eased);

    vColor = aColor;
    vAlpha = 0.72 * apexSoften * (0.55 + 0.45 * twinkle);
  }
`;

const flareFragmentShader = `
  varying vec3 vColor;
  varying float vAlpha;
  varying float vTwinkle;
  varying float vIsStar;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;

    // Soft dreamy bokeh halo
    float halo = exp(-d * d * 14.5);
    float core = exp(-d * d * 70.0);

    // Delicate 4-point diamond starlight rays for star ornaments
    float rayH = exp(-abs(uv.y) * 26.0) * exp(-abs(uv.x) * 6.8);
    float rayV = exp(-abs(uv.x) * 26.0) * exp(-abs(uv.y) * 6.8);
    float starRays = (rayH + rayV) * vIsStar * (0.55 + 0.45 * vTwinkle);

    // Translucent bokeh orb accent
    float bokehOrb = smoothstep(0.42, 0.18, d) * (1.0 - vIsStar) * 0.45;

    float alpha = clamp(halo * 0.58 + core * 0.75 + starRays * 0.8 + bokehOrb, 0.0, 1.0) * vAlpha;
    vec3 col = vColor + vec3(0.24, 0.16, 0.21) * (core + starRays * 0.45);

    gl_FragColor = vec4(col, alpha);
  }
`;

export const Ornaments: React.FC<OrnamentsProps> = ({ mode }) => {
  const ribbonRef = useRef<THREE.Points>(null);
  const flareRef = useRef<THREE.Points>(null);
  const progressRef = useRef(1);

  // 1. Twin Spiral Light Ribbons + Ground Stardust Vortex Ring
  const ribbonData = useMemo(() => {
    const ribbonCount = 5200;
    const vortexCount = 4400;
    const total = ribbonCount + vortexCount;

    const chaos = new Float32Array(total * 3);
    const target = new Float32Array(total * 3);
    const phase = new Float32Array(total);
    const size = new Float32Array(total);
    const kind = new Float32Array(total);
    const color = new Float32Array(total * 3);

    const cPearl = new THREE.Color('#fff5fa');
    const cSakura = new THREE.Color('#ff85c0');
    const cNeonPink = new THREE.Color('#ff3e9d');
    const cLavender = new THREE.Color('#f0c2ff');
    const cChampagne = new THREE.Color('#ffe4a3'); // Subtle champagne-gold shimmer accent
    const tmp = new THREE.Color();

    const height = 12.4;
    const maxRadius = 5.45;

    // A) Twin Flowing Spiral Stardust Ribbons wrapping the tree (spaced wider at bottom, sparser at narrow apex)
    for (let i = 0; i < ribbonCount; i++) {
      const linearT = i / ribbonCount;
      const t = 1.0 - Math.pow(1.0 - linearT, 0.62);
      const strand = i % 2; // Two intertwined silk light ribbons
      const y = t * height + 0.15;
      const baseR = maxRadius * Math.pow(1.0 - t, 0.9) + 0.22;

      // 5.5 graceful turns around the tree
      const theta = t * Math.PI * 11.0 + strand * Math.PI;
      const spreadR = (Math.random() - 0.5) * 0.34;
      const spreadY = (Math.random() - 0.5) * 0.22;
      const r = Math.max(0.08, baseR + spreadR);

      target[i * 3] = Math.cos(theta) * r;
      target[i * 3 + 1] = y + spreadY;
      target[i * 3 + 2] = Math.sin(theta) * r;

      // Chaos: expanding luminous pink ring cloud
      const cR = 11 + Math.random() * 14;
      const cA = theta + (Math.random() - 0.5) * 1.4;
      chaos[i * 3] = Math.cos(cA) * cR;
      chaos[i * 3 + 1] = 2 + Math.random() * 11;
      chaos[i * 3 + 2] = Math.sin(cA) * cR;

      phase[i] = t + strand * 0.5;
      kind[i] = 0.0;
      size[i] = 1.4 + Math.random() * 2.4;

      // Core of ribbon is luminous pearl-blush, edges bloom into sakura pink, with a delicate champagne gold hint on strand 1
      const edgeMix = Math.min(1, Math.abs(spreadR) / 0.17);
      tmp.copy(cPearl).lerp(strand === 0 ? cSakura : cLavender, 0.35 + edgeMix * 0.55);
      if (strand === 1 && Math.random() > 0.72) tmp.lerp(cChampagne, 0.55);
      else if (Math.random() > 0.72) tmp.lerp(cNeonPink, 0.35);

      color[i * 3] = tmp.r;
      color[i * 3 + 1] = tmp.g;
      color[i * 3 + 2] = tmp.b;
    }

    // B) Concentric Floor Stardust Vortex Rings beneath the tree
    for (let j = 0; j < vortexCount; j++) {
      const idx = ribbonCount + j;
      const ringBand = Math.floor(Math.random() * 5);
      const ringBaseR = 2.6 + ringBand * 1.55 + (Math.random() - 0.5) * 0.9;
      const r = Math.max(1.2, ringBaseR + Math.pow(Math.random(), 1.6) * 2.2);
      const theta = Math.random() * Math.PI * 2;

      target[idx * 3] = Math.cos(theta) * r;
      target[idx * 3 + 1] = -0.15 + (Math.random() - 0.5) * 0.16;
      target[idx * 3 + 2] = Math.sin(theta) * r;

      const cR = 14 + Math.random() * 14;
      chaos[idx * 3] = Math.cos(theta) * cR;
      chaos[idx * 3 + 1] = 5.5 + (Math.random() - 0.5) * 6.0;
      chaos[idx * 3 + 2] = Math.sin(theta) * cR;

      phase[idx] = theta / (Math.PI * 2);
      kind[idx] = 1.0;
      size[idx] = 1.1 + Math.random() * 2.1;

      const radialT = Math.min(1, (r - 2.0) / 8.5);
      tmp.copy(cSakura).lerp(cPearl, (1.0 - radialT) * 0.55);
      if (Math.random() > 0.65) tmp.lerp(cNeonPink, 0.4);
      if (Math.random() > 0.85) tmp.lerp(cLavender, 0.5);

      color[idx * 3] = tmp.r;
      color[idx * 3 + 1] = tmp.g;
      color[idx * 3 + 2] = tmp.b;
    }

    return { total, chaos, target, phase, size, kind, color };
  }, []);

  // 2. Ethereal Pink Bokeh & Diamond Starlight Ornaments with Champagne-Gold & Ice-Blue Accents
  const flareData = useMemo(() => {
    const count = 950;
    const chaos = new Float32Array(count * 3);
    const target = new Float32Array(count * 3);
    const randoms = new Float32Array(count);
    const sizes = new Float32Array(count);
    const colors = new Float32Array(count * 3);

    // Mostly dreamy pink/pearl/lilac, accented with soft champagne gold, warm peach & icy mint-blue sparkles
    const palette = [
      new THREE.Color('#fff5fb'), // Diamond milk-pink
      new THREE.Color('#ffc2e2'), // Soft sakura
      new THREE.Color('#ff7ab8'), // Luminous rose pink
      new THREE.Color('#ff4da6'), // Vibrant sakura pink
      new THREE.Color('#f2c6ff'), // Dreamy lilac pink
      new THREE.Color('#ffd6e8'), // Peach blush
      new THREE.Color('#ffe08c'), // Warm champagne gold accent
      new THREE.Color('#ffbf78'), // Soft amber-gold accent
      new THREE.Color('#8eeeff'), // Icy fairy-cyan accent
      new THREE.Color('#b5fff0'), // Pastel mint-blue accent
    ];

    const height = 12.1;
    const maxRadius = 5.35;

    for (let i = 0; i < count; i++) {
      const rVal = Math.random();
      randoms[i] = rVal;

      // Distribute ornaments uniformly by surface area so the top never clumps
      const yNorm = 1.0 - Math.pow(Math.random(), 0.58);
      const y = yNorm * height + 0.25;
      const tierPhase = (yNorm * 7.0) % 1.0;
      const tierFlare = 1.0 + 0.16 * Math.pow(1.0 - tierPhase, 1.35) * (1.0 - yNorm * 0.45);
      const r = maxRadius * Math.pow(1.0 - yNorm, 0.92) * tierFlare + (Math.random() - 0.3) * 0.45;
      const theta = y * 5.2 + Math.random() * Math.PI * 2;

      target[i * 3] = Math.cos(theta) * r;
      target[i * 3 + 1] = y;
      target[i * 3 + 2] = Math.sin(theta) * r;

      // Chaos: sparkling constellation floating around photos
      const cR = 9 + Math.random() * 16;
      const cTheta = Math.random() * Math.PI * 2;
      const cPhi = Math.acos(2 * Math.random() - 1);
      chaos[i * 3] = cR * Math.sin(cPhi) * Math.cos(cTheta);
      chaos[i * 3 + 1] = cR * Math.sin(cPhi) * Math.sin(cTheta) * 0.75 + 6.0;
      chaos[i * 3 + 2] = cR * Math.cos(cPhi);

      // Larger painterly bokeh orbs & crisp twinkling starlight points
      sizes[i] = rVal > 0.85 ? 5.2 + Math.random() * 3.8 : 2.6 + Math.random() * 3.0;

      // ~70% dreamy pink/pearl/lilac, ~18% champagne-gold, ~12% ice-blue/mint fairy accents
      const colorRoll = Math.random();
      let c: THREE.Color;
      if (colorRoll < 0.70) {
        c = palette[Math.floor(Math.random() * 6)];
      } else if (colorRoll < 0.88) {
        c = palette[6 + Math.floor(Math.random() * 2)];
      } else {
        c = palette[8 + Math.floor(Math.random() * 2)];
      }

      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    return { count, chaos, target, randoms, sizes, colors };
  }, []);

  const ribbonUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uProgress: { value: 1 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    }),
    []
  );

  const flareUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uProgress: { value: 1 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    }),
    []
  );

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const targetProgress = mode === TreeMode.FORMED ? 1 : 0;
    progressRef.current = THREE.MathUtils.lerp(progressRef.current, targetProgress, delta * 1.5);

    if (ribbonRef.current) {
      const mat = ribbonRef.current.material as THREE.ShaderMaterial;
      mat.uniforms.uTime.value = t;
      mat.uniforms.uProgress.value = progressRef.current;
    }
    if (flareRef.current) {
      const mat = flareRef.current.material as THREE.ShaderMaterial;
      mat.uniforms.uTime.value = t;
      mat.uniforms.uProgress.value = progressRef.current;
    }
  });

  return (
    <>
      {/* Twin Flowing Pink Spiral Light Ribbons & Ground Stardust Vortex */}
      <points ref={ribbonRef} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" count={ribbonData.total} array={ribbonData.target} itemSize={3} />
          <bufferAttribute attach="attributes-aChaosPos" count={ribbonData.total} array={ribbonData.chaos} itemSize={3} />
          <bufferAttribute attach="attributes-aTargetPos" count={ribbonData.total} array={ribbonData.target} itemSize={3} />
          <bufferAttribute attach="attributes-aPhase" count={ribbonData.total} array={ribbonData.phase} itemSize={1} />
          <bufferAttribute attach="attributes-aSize" count={ribbonData.total} array={ribbonData.size} itemSize={1} />
          <bufferAttribute attach="attributes-aKind" count={ribbonData.total} array={ribbonData.kind} itemSize={1} />
          <bufferAttribute attach="attributes-aColor" count={ribbonData.total} array={ribbonData.color} itemSize={3} />
        </bufferGeometry>
        {/* @ts-ignore */}
        <shaderMaterial
          vertexShader={ribbonVertexShader}
          fragmentShader={ribbonFragmentShader}
          uniforms={ribbonUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Ethereal Pink Bokeh & Diamond Starlight Ornaments with Gold & Ice-Blue Accents */}
      <points ref={flareRef} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" count={flareData.count} array={flareData.target} itemSize={3} />
          <bufferAttribute attach="attributes-aChaosPos" count={flareData.count} array={flareData.chaos} itemSize={3} />
          <bufferAttribute attach="attributes-aTargetPos" count={flareData.count} array={flareData.target} itemSize={3} />
          <bufferAttribute attach="attributes-aRandom" count={flareData.count} array={flareData.randoms} itemSize={1} />
          <bufferAttribute attach="attributes-aSize" count={flareData.count} array={flareData.sizes} itemSize={1} />
          <bufferAttribute attach="attributes-aColor" count={flareData.count} array={flareData.colors} itemSize={3} />
        </bufferGeometry>
        {/* @ts-ignore */}
        <shaderMaterial
          vertexShader={flareVertexShader}
          fragmentShader={flareFragmentShader}
          uniforms={flareUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </>
  );
};
