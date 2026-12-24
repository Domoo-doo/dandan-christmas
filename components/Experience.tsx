import React, { useMemo, useRef } from 'react';
import { OrbitControls } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette, Noise } from '@react-three/postprocessing';
import { BlendFunction } from 'postprocessing';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Foliage } from './Foliage';
import { Ornaments } from './Ornaments';
import { Polaroids } from './Polaroids';
import { TreeStar } from './TreeStar';
import { TreeMode } from '../types';

interface ExperienceProps {
  mode: TreeMode;
  handPosition: { x: number; y: number; detected: boolean };
  uploadedPhotos: string[];
  twoHandsDetected: boolean;
  onClosestPhotoChange?: (photoUrl: string | null) => void;
  disableHandRotation?: boolean;
  activePhotoIndex?: number;
}

// ============================================================================
// Drifting Dreamy Pink Bokeh Snowfall & Sakura Stardust
// ============================================================================
const snowVertexShader = `
  uniform float uTime;
  uniform float uPixelRatio;

  attribute float aSize;
  attribute float aSpeed;
  attribute float aPhase;
  attribute vec3 aColor;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec3 pos = position;

    // Continuous gentle downward drift with wrap-around
    float fallHeight = 32.0;
    float yOffset = mod(pos.y - uTime * aSpeed + 16.0, fallHeight) - 16.0;
    pos.y = yOffset + 4.0;

    // Soft dreamy horizontal breeze sway
    pos.x += sin(uTime * 0.45 + aPhase * 6.2831 + pos.y * 0.15) * 0.85;
    pos.z += cos(uTime * 0.38 + aPhase * 6.2831 + pos.y * 0.12) * 0.85;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float twinkle = 0.65 + 0.35 * sin(uTime * 2.4 + aPhase * 40.0);
    gl_PointSize = clamp(aSize * twinkle * uPixelRatio * (27.0 / max(-mvPosition.z, 1.0)), 1.4, 24.0);

    // Fade smoothly near top and bottom bounds
    float verticalFade = smoothstep(-12.0, -7.0, pos.y) * smoothstep(20.0, 15.0, pos.y);
    vColor = aColor;
    vAlpha = 0.52 * twinkle * verticalFade;
  }
`;

const snowFragmentShader = `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;

    float glow = exp(-d * d * 11.0);
    gl_FragColor = vec4(vColor, vAlpha * glow);
  }
`;

const PinkSnowfall: React.FC<{ count?: number }> = ({ count = 1600 }) => {
  const pointsRef = useRef<THREE.Points>(null);

  const { positions, sizes, speeds, phases, colors } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const sz = new Float32Array(count);
    const spd = new Float32Array(count);
    const ph = new Float32Array(count);
    const col = new Float32Array(count * 3);

    const palette = [
      new THREE.Color('#fff0f7'),
      new THREE.Color('#ffc4e1'),
      new THREE.Color('#ff8ec6'),
      new THREE.Color('#f4c8ff'),
    ];

    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 38;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 32;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 38;

      sz[i] = Math.random() > 0.85 ? 3.2 + Math.random() * 2.8 : 1.0 + Math.random() * 1.9;
      spd[i] = 0.35 + Math.random() * 0.85;
      ph[i] = Math.random();

      const c = palette[Math.floor(Math.random() * palette.length)];
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }

    return { positions: pos, sizes: sz, speeds: spd, phases: ph, colors: col };
  }, [count]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    }),
    []
  );

  useFrame((state) => {
    if (pointsRef.current) {
      const mat = pointsRef.current.material as THREE.ShaderMaterial;
      mat.uniforms.uTime.value = state.clock.elapsedTime;
    }
  });

  return (
    <points ref={pointsRef} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
        <bufferAttribute attach="attributes-aSize" count={count} array={sizes} itemSize={1} />
        <bufferAttribute attach="attributes-aSpeed" count={count} array={speeds} itemSize={1} />
        <bufferAttribute attach="attributes-aPhase" count={count} array={phases} itemSize={1} />
        <bufferAttribute attach="attributes-aColor" count={count} array={colors} itemSize={3} />
      </bufferGeometry>
      {/* @ts-ignore */}
      <shaderMaterial
        vertexShader={snowVertexShader}
        fragmentShader={snowFragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
};

// ============================================================================
// Soft Ambient Pink Nebula Halo Dome (Bathes the scene in dreamy rose light)
// ============================================================================
const auraVertexShader = `
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const auraFragmentShader = `
  uniform float uTime;
  varying vec3 vWorldPos;

  void main() {
    vec3 dir = normalize(vWorldPos);
    // Soft vertical velvet plum-to-rose twilight gradient
    float horizon = exp(-pow((dir.y + 0.05) * 2.4, 2.0));
    float breathing = 0.92 + 0.08 * sin(uTime * 0.7);

    vec3 deepVelvet = vec3(0.04, 0.01, 0.05);
    vec3 dreamyRoseMist = vec3(0.22, 0.04, 0.15);
    vec3 softSakuraGlow = vec3(0.32, 0.08, 0.21);

    vec3 col = mix(deepVelvet, dreamyRoseMist, horizon * 0.78 * breathing);
    col += softSakuraGlow * pow(horizon, 3.0) * 0.38 * breathing;

    gl_FragColor = vec4(col, 1.0);
  }
`;

const DreamyBackdropDome: React.FC = () => {
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), []);

  useFrame((state) => {
    if (matRef.current) {
      matRef.current.uniforms.uTime.value = state.clock.elapsedTime;
    }
  });

  return (
    <mesh scale={[65, 65, 65]}>
      <sphereGeometry args={[1, 32, 32]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={auraVertexShader}
        fragmentShader={auraFragmentShader}
        uniforms={uniforms}
        side={THREE.BackSide}
        depthWrite={false}
      />
    </mesh>
  );
};

export const Experience: React.FC<ExperienceProps> = ({
  mode,
  handPosition,
  uploadedPhotos,
  twoHandsDetected,
  onClosestPhotoChange,
  disableHandRotation = false,
  activePhotoIndex = 0
}) => {
  const controlsRef = useRef<any>(null);

  // Update camera rotation based on hand position (paused during finger swipe / photo showcase)
  useFrame((_, delta) => {
    if (controlsRef.current && handPosition.detected && !disableHandRotation) {
      const controls = controlsRef.current;

      const targetAzimuth = (handPosition.x - 0.5) * Math.PI * 3;
      const adjustedY = (handPosition.y - 0.2) * 2.0;
      const clampedY = Math.max(0, Math.min(1, adjustedY));

      const minPolar = Math.PI / 3.2;
      const maxPolar = Math.PI / 1.85;
      const targetPolar = minPolar + clampedY * (maxPolar - minPolar);

      const currentAzimuth = controls.getAzimuthalAngle();
      const currentPolar = controls.getPolarAngle();

      let azimuthDiff = targetAzimuth - currentAzimuth;
      if (azimuthDiff > Math.PI) azimuthDiff -= Math.PI * 2;
      if (azimuthDiff < -Math.PI) azimuthDiff += Math.PI * 2;

      const lerpSpeed = 8;
      const newAzimuth = currentAzimuth + azimuthDiff * delta * lerpSpeed;
      const newPolar = currentPolar + (targetPolar - currentPolar) * delta * lerpSpeed;

      const radius = Math.max(22.5, controls.getDistance());
      const targetY = 2.3; // Visual center of the full tree (including floor halo & top star)

      const x = radius * Math.sin(newPolar) * Math.sin(newAzimuth);
      const y = targetY + radius * Math.cos(newPolar);
      const z = radius * Math.sin(newPolar) * Math.cos(newAzimuth);

      controls.object.position.set(x, y, z);
      controls.target.set(0, targetY, 0);
      controls.update();
    }
  });

  return (
    <>
      <OrbitControls
        ref={controlsRef}
        target={[0, 2.3, 0]}
        enablePan={false}
        minPolarAngle={Math.PI / 3.2}
        maxPolarAngle={Math.PI / 1.85}
        minDistance={22.5}
        maxDistance={36}
        enableDamping
        dampingFactor={0.05}
        enabled={true}
      />

      {/* Deep Velvet Rose Atmosphere & Glowing Horizon Dome */}
      <color attach="background" args={['#0b030e']} />
      <fog attach="fog" args={['#140417', 26, 62]} />
      <DreamyBackdropDome />

      {/* Soft Local Pink Gallery Lighting for Polaroids (zero external HDRI fetch -> works smoothly without VPN) */}
      <hemisphereLight args={['#ffe6f4', '#260a22', 0.7]} />
      <ambientLight intensity={0.42} color="#ffd6eb" />
      <spotLight
        position={[10, 20, 12]}
        angle={0.3}
        penumbra={1}
        intensity={1.35}
        color="#ffe8f5"
      />
      <pointLight position={[-10, 6, -10]} intensity={1.1} color="#ff77bc" />
      <pointLight position={[10, 4, 8]} intensity={0.8} color="#f0b8ff" />

      {/* Continuous Drifting Pink Bokeh Snowfall */}
      <PinkSnowfall count={1600} />

      <group position={[0, -5, 0]}>
        <Foliage mode={mode} count={26000} />
        <Ornaments mode={mode} />
        <Polaroids
          mode={mode}
          uploadedPhotos={uploadedPhotos}
          twoHandsDetected={twoHandsDetected}
          onClosestPhotoChange={onClosestPhotoChange}
          activePhotoIndex={activePhotoIndex}
        />
        <TreeStar mode={mode} />
      </group>

      {/* Dreamy Bloom Post-Processing (lush ethereal glow, balanced at apex) */}
      <EffectComposer enableNormalPass={false}>
        <Bloom
          luminanceThreshold={0.35}
          mipmapBlur
          intensity={1.02}
          radius={0.74}
        />
        <Vignette eskil={false} offset={0.14} darkness={0.52} />
        <Noise opacity={0.015} blendFunction={BlendFunction.OVERLAY} />
      </EffectComposer>
    </>
  );
};
