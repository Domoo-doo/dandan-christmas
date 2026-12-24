import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TreeMode } from '../types';

interface FoliageProps {
  mode: TreeMode;
  count?: number;
}

const vertexShader = `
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

  float cubicInOut(float t) {
    return t < 0.5
      ? 4.0 * t * t * t
      : 1.0 - pow(-2.0 * t + 2.0, 3.0) / 2.0;
  }

  void main() {
    float localProgress = clamp(uProgress * 1.25 - aRandom * 0.25, 0.0, 1.0);
    float eased = cubicInOut(localProgress);

    vec3 pos = mix(aChaosPos, aTargetPos, eased);

    // Gentle organic breathing wave in formed tree state
    float breathe = sin(uTime * 1.6 + pos.y * 0.7 + aRandom * 6.2831);
    float swirlAngle = uTime * 0.14 * (0.4 + 0.6 * eased);
    float c = cos(swirlAngle);
    float s = sin(swirlAngle);

    if (eased > 0.5) {
      float waveStrength = (eased - 0.5) * 0.11;
      pos.x += breathe * waveStrength;
      pos.z += cos(uTime * 1.3 + pos.y * 0.8 + aRandom * 6.2831) * waveStrength;
    } else {
      // Gentle cosmic drift in CHAOS nebula state
      pos.y += sin(uTime * 0.8 + aRandom * 12.0) * 0.25 * (1.0 - eased);
    }

    // Rotate tree slowly around Y for hypnotic sculptural presence
    vec3 rotatedPos = vec3(
      pos.x * c - pos.z * s,
      pos.y,
      pos.x * s + pos.z * c
    );

    vec4 mvPosition = modelViewMatrix * vec4(rotatedPos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    // Twinkle rhythm
    float twinkle = 0.65 + 0.35 * sin(uTime * (2.5 + aRandom * 4.0) + aRandom * 62.83);
    vTwinkle = twinkle;

    // Size attenuation with pixel ratio (dreamy luminous bokeh stardust)
    float baseSize = aSize * (0.85 + 0.35 * twinkle);
    gl_PointSize = clamp(baseSize * uPixelRatio * (27.0 / max(-mvPosition.z, 1.0)), 1.5, 30.0);

    // Dreamy pink nebula tint when unleashed vs sculpted pink gradient when formed
    vec3 chaosTint = mix(vec3(1.0, 0.46, 0.75), vec3(1.0, 0.84, 0.94), aRandom);
    vec3 finalColor = mix(chaosTint, aColor, eased);

    // Gentle pearlescent sparkle flash on peak twinkle
    float sparkleBoost = smoothstep(0.93, 1.0, sin(uTime * 3.8 + aRandom * 120.0));
    finalColor += vec3(0.28, 0.18, 0.24) * sparkleBoost;

    // Softly attenuate near the narrow apex so the top tip never overexposes
    float heightNorm = clamp(aTargetPos.y / 12.6, 0.0, 1.0);
    float apexSoften = mix(1.0, 1.0 - 0.42 * smoothstep(0.68, 1.0, heightNorm), eased);

    vColor = finalColor;
    vAlpha = mix(0.58, 0.52, eased) * apexSoften * (0.62 + 0.38 * twinkle);
  }
`;

const fragmentShader = `
  varying vec3 vColor;
  varying float vAlpha;
  varying float vTwinkle;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;

    // Velvety dreamy radial bokeh glow + luminous pinpoint core
    float softGlow = exp(-d * d * 14.0);
    float hotCore = exp(-d * d * 52.0);
    float intensity = softGlow * 0.68 + hotCore * 0.58;

    vec3 col = vColor + vec3(0.16, 0.10, 0.14) * hotCore * vTwinkle;
    gl_FragColor = vec4(col, vAlpha * intensity);
  }
`;

export const Foliage: React.FC<FoliageProps> = ({ mode, count = 24000 }) => {
  const meshRef = useRef<THREE.Points>(null);
  const progressRef = useRef(1);

  const { chaosPositions, targetPositions, randoms, sizes, colors } = useMemo(() => {
    const chaos = new Float32Array(count * 3);
    const target = new Float32Array(count * 3);
    const rnd = new Float32Array(count);
    const sz = new Float32Array(count);
    const col = new Float32Array(count * 3);

    const height = 12.6;
    const maxRadius = 5.2;

    // Artistic dreamy pink palette (rich rose core -> sakura -> cotton candy -> pearl blush)
    const cDeepRose = new THREE.Color('#c8186c');
    const cHotSakura = new THREE.Color('#ff55a3');
    const cSoftPink = new THREE.Color('#ff96cb');
    const cBlushMist = new THREE.Color('#ffd0e8');
    const cPearlWhite = new THREE.Color('#fff0f8');
    const cLilacPink = new THREE.Color('#eab0ff');
    const tempColor = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const rVal = Math.random();
      rnd[i] = rVal;

      // 1. Chaos Position: Ethereal swirling pink galaxy cloud
      const cRadius = 10 + 18 * Math.cbrt(Math.random());
      const cTheta = Math.random() * Math.PI * 2;
      const cPhi = Math.acos(2 * Math.random() - 1);
      chaos[i * 3] = cRadius * Math.sin(cPhi) * Math.cos(cTheta);
      chaos[i * 3 + 1] = cRadius * Math.sin(cPhi) * Math.sin(cTheta) * 0.75 + 6.0;
      chaos[i * 3 + 2] = cRadius * Math.cos(cPhi);

      // 2. Sculpted Multi-Tiered Artistic Pine Cone Silhouette
      // Area-uniform cone distribution (1 - sqrt(random)) prevents over-dense blinding tip at the top!
      const yNorm = 1.0 - Math.pow(Math.random(), 0.54);
      const y = yNorm * height;

      // Subtle layered branch bough silhouette (7 dreamy tiers)
      const tierPhase = (yNorm * 7.0) % 1.0;
      const tierFlare = 1.0 + 0.16 * Math.pow(1.0 - tierPhase, 1.35) * (1.0 - yNorm * 0.45);
      const coneRadius = maxRadius * Math.pow(1.0 - yNorm, 0.92) * tierFlare;

      // Concentrate 65% of particles near the luminous outer surface, 35% softly filling interior volume
      const radialFactor = Math.random() < 0.65
        ? 0.78 + 0.24 * Math.random()
        : Math.pow(Math.random(), 0.55) * 0.85;

      const r = coneRadius * radialFactor;
      const spiralAngle = yNorm * 28.0 + Math.random() * Math.PI * 2;

      target[i * 3] = Math.cos(spiralAngle) * r;
      target[i * 3 + 1] = y + (Math.random() - 0.5) * 0.18;
      target[i * 3 + 2] = Math.sin(spiralAngle) * r;

      // 3. Painterly Color Distribution (richer rose inside/bottom, milky pearl-pink on outer tips & top)
      if (radialFactor < 0.65) {
        tempColor.copy(cDeepRose).lerp(cHotSakura, yNorm * 0.75 + Math.random() * 0.25);
      } else {
        const mixT = Math.min(1, yNorm * 0.72 + (radialFactor - 0.65) * 0.9);
        tempColor.copy(cHotSakura).lerp(cSoftPink, mixT);
        if (Math.random() > 0.62) {
          tempColor.lerp(cBlushMist, Math.random() * 0.85);
        }
        if (yNorm > 0.72 || Math.random() > 0.88) {
          tempColor.lerp(cPearlWhite, 0.45 + Math.random() * 0.45);
        }
        if (Math.random() > 0.9) {
          tempColor.lerp(cLilacPink, 0.55);
        }
      }

      col[i * 3] = tempColor.r;
      col[i * 3 + 1] = tempColor.g;
      col[i * 3 + 2] = tempColor.b;

      // 4. Varied delicate dust + dreamy bokeh sizes
      const isBokeh = Math.random() > 0.92;
      sz[i] = isBokeh ? 3.2 + Math.random() * 2.5 : 1.05 + Math.random() * 1.9;
    }

    return {
      chaosPositions: chaos,
      targetPositions: target,
      randoms: rnd,
      sizes: sz,
      colors: col,
    };
  }, [count]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uProgress: { value: 1 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    }),
    []
  );

  useFrame((state, delta) => {
    if (!meshRef.current) return;
    const material = meshRef.current.material as THREE.ShaderMaterial;
    material.uniforms.uTime.value = state.clock.elapsedTime;
    const targetProgress = mode === TreeMode.FORMED ? 1 : 0;
    progressRef.current = THREE.MathUtils.lerp(progressRef.current, targetProgress, delta * 1.6);
    material.uniforms.uProgress.value = progressRef.current;
  });

  return (
    <points ref={meshRef} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={targetPositions} itemSize={3} />
        <bufferAttribute attach="attributes-aChaosPos" count={count} array={chaosPositions} itemSize={3} />
        <bufferAttribute attach="attributes-aTargetPos" count={count} array={targetPositions} itemSize={3} />
        <bufferAttribute attach="attributes-aRandom" count={count} array={randoms} itemSize={1} />
        <bufferAttribute attach="attributes-aSize" count={count} array={sizes} itemSize={1} />
        <bufferAttribute attach="attributes-aColor" count={count} array={colors} itemSize={3} />
      </bufferGeometry>
      {/* @ts-ignore */}
      <shaderMaterial
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
};
