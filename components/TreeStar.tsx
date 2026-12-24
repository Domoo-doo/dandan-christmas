import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TreeMode } from '../types';

interface TreeStarProps {
  mode: TreeMode;
}

const starVertexShader = `
  uniform float uTime;
  uniform float uPixelRatio;

  attribute float aSize;
  attribute float aRandom;
  attribute vec3 aColor;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec3 pos = position;
    float pulse = 1.0 + 0.04 * sin(uTime * 2.8 + aRandom * 6.2831);
    pos *= pulse;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float twinkle = 0.72 + 0.28 * sin(uTime * 4.2 + aRandom * 50.0);
    gl_PointSize = clamp(aSize * twinkle * uPixelRatio * (18.0 / max(-mvPosition.z, 1.0)), 1.3, 20.0);

    vColor = aColor;
    vAlpha = 0.26 * twinkle;
  }
`;

const starFragmentShader = `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;

    float glow = exp(-d * d * 18.0);
    float core = exp(-d * d * 68.0);
    gl_FragColor = vec4(vColor + vec3(0.12, 0.07, 0.10) * core, vAlpha * (glow * 0.55 + core * 0.55));
  }
`;

const centerFlareFragmentShader = `
  uniform float uTime;
  varying vec2 vUv;

  void main() {
    vec2 uv = vUv - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;

    float pulse = 0.88 + 0.12 * sin(uTime * 2.5);
    float glow = exp(-d * d * 20.0) * 0.42;
    float core = exp(-d * d * 110.0) * 0.65;

    // Delicate 4-ray + subtle diagonal starlight burst
    float rayH = exp(-abs(uv.y) * 38.0) * exp(-abs(uv.x) * 5.8);
    float rayV = exp(-abs(uv.x) * 38.0) * exp(-abs(uv.y) * 5.8);
    vec2 diag = vec2(uv.x + uv.y, uv.x - uv.y) * 0.7071;
    float rayD = (exp(-abs(diag.y) * 46.0) * exp(-abs(diag.x) * 9.5) +
                  exp(-abs(diag.x) * 46.0) * exp(-abs(diag.y) * 9.5)) * 0.3;

    float intensity = clamp((glow + core + (rayH + rayV) * 0.5 + rayD) * pulse, 0.0, 0.62);
    vec3 pinkAura = mix(vec3(0.98, 0.38, 0.74), vec3(1.0, 0.88, 0.96), clamp(core + (rayH + rayV) * 0.38, 0.0, 1.0));

    gl_FragColor = vec4(pinkAura, intensity);
  }
`;

const centerFlareVertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const TreeStar: React.FC<TreeStarProps> = ({ mode }) => {
  const starRef = useRef<THREE.Group>(null);
  const particlesRef = useRef<THREE.Points>(null);
  const flareMeshRef = useRef<THREE.Mesh>(null);
  const lightRef = useRef<THREE.PointLight>(null);

  const { positions, sizes, randoms, colors, count } = useMemo(() => {
    const starPoints = 900;
    const haloPoints = 320;
    const total = starPoints + haloPoints;

    const pos = new Float32Array(total * 3);
    const sz = new Float32Array(total);
    const rnd = new Float32Array(total);
    const col = new Float32Array(total * 3);

    const cWhite = new THREE.Color('#fff7fb');
    const cBlush = new THREE.Color('#ffb3d9');
    const cRose = new THREE.Color('#ff5ca8');
    const cChampagne = new THREE.Color('#ffe4a3');
    const tmp = new THREE.Color();

    const outerR = 1.05;
    const innerR = 0.42;
    const depth = 0.34;
    const vertices: Array<[number, number]> = [];
    for (let k = 0; k < 10; k++) {
      const a = (k * Math.PI) / 5 + Math.PI / 2;
      const r = k % 2 === 0 ? outerR : innerR;
      vertices.push([Math.cos(a) * r, Math.sin(a) * r]);
    }

    for (let i = 0; i < starPoints; i++) {
      const seg = Math.floor(Math.random() * 10);
      const [x1, y1] = vertices[seg];
      const [x2, y2] = vertices[(seg + 1) % 10];

      let u = Math.random();
      let v = Math.random();
      if (u + v > 1) {
        u = 1 - u;
        v = 1 - v;
      }

      const edgeSnap = Math.random() < 0.4;
      const px = edgeSnap ? x1 + (x2 - x1) * Math.random() : u * x1 + v * x2;
      const py = edgeSnap ? y1 + (y2 - y1) * Math.random() : u * y1 + v * y2;
      const distFromCenter = Math.hypot(px, py) / outerR;
      const pz = (Math.random() - 0.5) * 2.0 * depth * Math.max(0.08, 1.0 - distFromCenter);

      pos[i * 3] = px;
      pos[i * 3 + 1] = py;
      pos[i * 3 + 2] = pz;

      rnd[i] = Math.random();
      sz[i] = edgeSnap ? 1.8 + Math.random() * 1.8 : 1.4 + Math.random() * 2.4;

      tmp.copy(cWhite).lerp(cBlush, distFromCenter * 0.75);
      if (distFromCenter < 0.35 && Math.random() > 0.5) tmp.lerp(cChampagne, 0.45);
      else if (distFromCenter > 0.65) tmp.lerp(cRose, 0.4);
      col[i * 3] = tmp.r;
      col[i * 3 + 1] = tmp.g;
      col[i * 3 + 2] = tmp.b;
    }

    for (let j = 0; j < haloPoints; j++) {
      const idx = starPoints + j;
      const a = (j / haloPoints) * Math.PI * 2 + (Math.random() - 0.5) * 0.08;
      const r = 1.45 + (Math.random() - 0.5) * 0.22;
      const tilt = 0.42;

      pos[idx * 3] = Math.cos(a) * r;
      pos[idx * 3 + 1] = Math.sin(a) * r * Math.sin(tilt) + (Math.random() - 0.5) * 0.08;
      pos[idx * 3 + 2] = Math.sin(a) * r * Math.cos(tilt);

      rnd[idx] = Math.random();
      sz[idx] = 1.2 + Math.random() * 1.6;

      tmp.copy(cBlush).lerp(cWhite, Math.random() * 0.6);
      col[idx * 3] = tmp.r;
      col[idx * 3 + 1] = tmp.g;
      col[idx * 3 + 2] = tmp.b;
    }

    return { positions: pos, sizes: sz, randoms: rnd, colors: col, count: total };
  }, []);

  const starUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    }),
    []
  );

  const flareUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
    }),
    []
  );

  const formedPos = useMemo(() => new THREE.Vector3(0, 13.15, 0), []);
  const chaosPos = useMemo(() => new THREE.Vector3(0, 15.8, -2.5), []);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (particlesRef.current) {
      const mat = particlesRef.current.material as THREE.ShaderMaterial;
      mat.uniforms.uTime.value = t;
    }
    if (flareMeshRef.current) {
      const mat = flareMeshRef.current.material as THREE.ShaderMaterial;
      mat.uniforms.uTime.value = t;
      flareMeshRef.current.quaternion.copy(state.camera.quaternion);
    }

    if (!starRef.current) return;
    const isFormed = mode === TreeMode.FORMED;
    const targetPos = isFormed ? formedPos : chaosPos;
    starRef.current.position.lerp(targetPos, delta * 1.8);

    if (isFormed) {
      starRef.current.position.y = 13.15 + Math.sin(t * 1.8) * 0.14;
      if (particlesRef.current) {
        particlesRef.current.rotation.y = t * 0.45;
      }
    } else if (particlesRef.current) {
      particlesRef.current.rotation.y += delta * 0.9;
      particlesRef.current.rotation.z += delta * 0.4;
    }

    if (lightRef.current) {
      lightRef.current.intensity = 1.3 + Math.sin(t * 2.8) * 0.3;
    }
  });

  return (
    <group ref={starRef} position={[0, 13.15, 0]}>
      <points ref={particlesRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
          <bufferAttribute attach="attributes-aSize" count={count} array={sizes} itemSize={1} />
          <bufferAttribute attach="attributes-aRandom" count={count} array={randoms} itemSize={1} />
          <bufferAttribute attach="attributes-aColor" count={count} array={colors} itemSize={3} />
        </bufferGeometry>
        {/* @ts-ignore */}
        <shaderMaterial
          vertexShader={starVertexShader}
          fragmentShader={starFragmentShader}
          uniforms={starUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      <mesh ref={flareMeshRef}>
        <planeGeometry args={[2.9, 2.9]} />
        {/* @ts-ignore */}
        <shaderMaterial
          vertexShader={centerFlareVertexShader}
          fragmentShader={centerFlareFragmentShader}
          uniforms={flareUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      <pointLight ref={lightRef} color="#ff99cc" intensity={1.3} distance={8} decay={2} />
    </group>
  );
};
