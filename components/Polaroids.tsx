
import React, { useMemo, useRef, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { TreeMode } from '../types';

/**
 * ==================================================================================
 *  INSTRUCTIONS FOR LOCAL PHOTOS
 * ==================================================================================
 * 1. Create a folder named "photos" inside your "public" directory.
 *    (e.g., public/photos/)
 * 
 * 2. Place your JPG images in there.
 * 
 * 3. Rename them sequentially:
 *    1.jpg, 2.jpg, 3.jpg ... up to 13.jpg
 * 
 *    If a file is missing (e.g., you only have 5 photos), the frame will 
 *    display a placeholder instead of crashing the app.
 * ==================================================================================
 */

const PHOTO_COUNT = 22; // How many polaroid frames to generate

interface PolaroidsProps {
  mode: TreeMode;
  uploadedPhotos: string[];
  twoHandsDetected: boolean;
  onClosestPhotoChange?: (photoUrl: string | null) => void;
  activePhotoIndex?: number;
}

interface PhotoData {
  id: number;
  url: string;
  chaosPos: THREE.Vector3;
  targetPos: THREE.Vector3;
  speed: number;
  u: number;
  v: number;
  depthT: number;
}

const PolaroidItem: React.FC<{ data: PhotoData; mode: TreeMode; index: number; isActive: boolean }> = ({ data, mode, index, isActive }) => {
  const groupRef = useRef<THREE.Group>(null);
  const [texture, setTexture] = useState<THREE.Texture | null>(null);
  const [error, setError] = useState(false);
  const targetScaleVec = useMemo(() => new THREE.Vector3(1, 1, 1), []);

  // Safe texture loading with center-crop (object-cover) so portrait/landscape photos never stretch
  useEffect(() => {
    let active = true;
    let currentTex: THREE.Texture | null = null;
    const loader = new THREE.TextureLoader();
    loader.load(
      data.url,
      (loadedTex) => {
        if (!active) {
          loadedTex.dispose();
          return;
        }
        loadedTex.colorSpace = THREE.SRGBColorSpace;
        const img = loadedTex.image as HTMLImageElement | undefined;
        if (img && img.width && img.height) {
          const aspect = img.width / img.height;
          if (aspect > 1) {
            // Landscape: crop left/right evenly
            loadedTex.repeat.set(1 / aspect, 1);
            loadedTex.offset.set((1 - 1 / aspect) / 2, 0);
          } else if (aspect < 1) {
            // Portrait: crop top/bottom evenly
            loadedTex.repeat.set(1, aspect);
            loadedTex.offset.set(0, (1 - aspect) / 2);
          }
          loadedTex.wrapS = THREE.ClampToEdgeWrapping;
          loadedTex.wrapT = THREE.ClampToEdgeWrapping;
        }
        currentTex = loadedTex;
        setTexture(loadedTex);
        setError(false);
      },
      undefined,
      (err) => {
        if (!active) return;
        console.warn(`Failed to load image: ${data.url}`, err);
        setError(true);
      }
    );
    return () => {
      active = false;
      currentTex?.dispose();
    };
  }, [data.url]);
  
  // Random sway & dreamy zero-gravity float offsets
  const swayOffset = useMemo(() => Math.random() * 100, []);
  const floatTarget = useMemo(() => new THREE.Vector3(), []);
  const localCamPos = useMemo(() => new THREE.Vector3(), []);
  const dummyObj = useMemo(() => new THREE.Object3D(), []);

  useFrame((state, delta) => {
    if (!groupRef.current) return;

    const isFormed = mode === TreeMode.FORMED;
    const time = state.clock.elapsedTime;
    
    // 1. Position Interpolation (with gentle zero-gravity floating drift in CHAOS mode)
    if (isFormed) {
      floatTarget.copy(data.targetPos);
    } else {
      floatTarget.set(
        data.chaosPos.x + Math.sin(time * 0.55 + swayOffset) * 0.28,
        data.chaosPos.y + Math.cos(time * 0.65 + swayOffset * 1.3) * 0.32,
        data.chaosPos.z + Math.sin(time * 0.45 + swayOffset * 0.7) * 0.25
      );
    }

    const step = Math.min(1, delta * (isFormed ? data.speed * 1.4 : data.speed * 2.1));
    groupRef.current.position.lerp(floatTarget, step);

    // Scale: dainty ornaments on the tree, airy framed floating gallery in CHAOS mode
    const desiredScale = isFormed ? 0.85 : isActive ? 1.48 : 1.28;
    targetScaleVec.set(desiredScale, desiredScale, desiredScale);
    groupRef.current.scale.lerp(targetScaleVec, Math.min(1, delta * 5.5));

    // 2. Rotation & Sway Logic
    if (isFormed) {
        // Look at center but face outward
        dummyObj.position.copy(groupRef.current.position);
        dummyObj.lookAt(0, groupRef.current.position.y, 0); 
        dummyObj.rotateY(Math.PI); // Flip to face out
        
        // Base rotation alignment
        groupRef.current.quaternion.slerp(dummyObj.quaternion, step);
        
        // Physical Swaying (Wind)
        const swayAngle = Math.sin(time * 2.0 + swayOffset) * 0.08;
        const tiltAngle = Math.cos(time * 1.5 + swayOffset) * 0.05;
        
        const currentRot = new THREE.Euler().setFromQuaternion(groupRef.current.quaternion);
        groupRef.current.rotation.z = currentRot.z + swayAngle * 0.05; 
        groupRef.current.rotation.x = currentRot.x + tiltAngle * 0.05;
        
    } else {
        // Chaos mode - face the live camera smoothly with dreamy floating tilt
        localCamPos.copy(state.camera.position);
        if (groupRef.current.parent) {
          groupRef.current.parent.worldToLocal(localCamPos);
        } else {
          localCamPos.set(0, 9, 20);
        }

        dummyObj.position.copy(groupRef.current.position);
        dummyObj.lookAt(localCamPos);
        groupRef.current.quaternion.slerp(dummyObj.quaternion, Math.min(1, delta * 4));
        
        // Gentle floating wobble
        const wobbleX = Math.sin(time * 1.2 + swayOffset) * 0.035;
        const wobbleZ = Math.cos(time * 1.0 + swayOffset) * 0.045;
        
        const currentRot = new THREE.Euler().setFromQuaternion(groupRef.current.quaternion);
        groupRef.current.rotation.x = currentRot.x + wobbleX;
        groupRef.current.rotation.z = currentRot.z + wobbleZ;
    }
  });

  return (
    <group ref={groupRef}>
      
      {/* The Hanging String (Visual only) - soft rose gold */}
      <mesh position={[0, 1.2, -0.1]}>
        <cylinderGeometry args={[0.005, 0.005, 1.5]} />
        <meshStandardMaterial color="#F4A9C8" metalness={0.9} roughness={0.2} transparent opacity={0.7} />
      </mesh>

      {/* Frame Group (Offset slightly so string connects to top center) */}
      <group position={[0, 0, 0]}>
        
        {/* Pearl Blush Paper Backing */}
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[1.2, 1.5, 0.02]} />
          <meshStandardMaterial
            color={!(mode === TreeMode.FORMED) && isActive ? "#ffe3f0" : "#fff8fb"}
            emissive={!(mode === TreeMode.FORMED) && isActive ? "#FF85B3" : "#000000"}
            emissiveIntensity={!(mode === TreeMode.FORMED) && isActive ? 0.3 : 0}
            roughness={0.75}
          />
        </mesh>

        {/* The Photo Area */}
        <mesh position={[0, 0.15, 0.025]}>
          <planeGeometry args={[1.0, 1.0]} />
          {texture && !error ? (
            <meshBasicMaterial map={texture} />
          ) : (
            // Fallback Material
            <meshStandardMaterial color={error ? "#7a1f45" : "#f3dce6"} />
          )}
        </mesh>
        
        {/* Rose-Gold Clip */}
        <mesh position={[0, 0.7, 0.025]} rotation={[0,0,0]}>
           <boxGeometry args={[0.1, 0.05, 0.05]} />
           <meshStandardMaterial color="#F4A9C8" metalness={0.95} roughness={0.18} />
        </mesh>

        {/* Text Label */}
        <Text
          position={[0, -0.55, 0.03]}
          fontSize={0.12}
          color="#8A4B68"
          anchorX="center"
          anchorY="middle"
        >
          {error ? "Image not found" : "Sweet Memories"}
        </Text>
      </group>
    </group>
  );
};

export const Polaroids: React.FC<PolaroidsProps> = ({
  mode,
  uploadedPhotos,
  twoHandsDetected,
  onClosestPhotoChange,
  activePhotoIndex = 0
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const lastClosestUrlRef = useRef<string | null>(null);
  const prevModeRef = useRef<TreeMode>(mode);
  const camBasis = useMemo(
    () => ({
      right: new THREE.Vector3(),
      up: new THREE.Vector3(),
      forward: new THREE.Vector3(),
      tmpWorld: new THREE.Vector3(),
    }),
    []
  );

  const photoData = useMemo(() => {
    // Don't render any photos if none are uploaded
    if (uploadedPhotos.length === 0) {
      return [];
    }

    const data: PhotoData[] = [];
    const height = 9; // Range of height on tree
    const maxRadius = 5.0; // Slightly outside the foliage radius (which is approx 5 at bottom)
    
    const count = uploadedPhotos.length;

    // Compute organic full-screen grid dimensions for CHAOS floating gallery
    const cols = Math.max(2, Math.ceil(Math.sqrt(count * 1.55)));
    const rows = Math.max(1, Math.ceil(count / cols));

    // Create shuffled slot indices so photos explode organically to every corner of the screen
    const slots = Array.from({ length: cols * rows }, (_, idx) => idx);
    for (let s = slots.length - 1; s > 0; s--) {
      const swapIdx = Math.floor(Math.random() * (s + 1));
      [slots[s], slots[swapIdx]] = [slots[swapIdx], slots[s]];
    }

    for (let i = 0; i < count; i++) {
      // 1. Target Position (hanging neatly around the pink Christmas tree)
      const yNorm = 0.16 + (i / count) * 0.68;
      const y = yNorm * height;
      const r = maxRadius * (1 - yNorm) + 0.85;
      const theta = i * 2.39996; // Golden angle spiral

      const targetPos = new THREE.Vector3(
        r * Math.cos(theta),
        y,
        r * Math.sin(theta)
      );

      // 2. Chaos Position - Full-screen dreamy floating gallery filling the entire camera frustum!
      // Camera is at [0, 3.0, 24.5] looking at [0, 2.3, 0] -> local center y = 7.3 relative to [0, -5, 0], fov = 45 deg
      const slot = slots[i % slots.length];
      const col = slot % cols;
      const row = Math.floor(slot / cols);

      // Normalized screen coords in [-1, 1] with soft organic jitter
      const u = cols > 1 ? (col / (cols - 1)) * 2 - 1 : 0;
      const v = rows > 1 ? (row / (rows - 1)) * 2 - 1 : 0;
      const jitterU = (Math.random() - 0.5) * (0.55 / cols);
      const jitterV = (Math.random() - 0.5) * (0.55 / rows);
      const finalU = Math.max(-1, Math.min(1, u + jitterU));
      const finalV = Math.max(-1, Math.min(1, v + jitterV));
      const depthT = Math.random(); // 0..1 parallax layer

      // Default full-screen chaos position: top cleanly below title, half left/right margin
      const distFromCam = 11.4 + depthT * 3.0;
      const z = 24.5 - distFromCam;
      const fullHalfH = distFromCam * Math.tan(THREE.MathUtils.degToRad(22.5));
      const aspect = typeof window !== 'undefined' ? window.innerWidth / Math.max(window.innerHeight, 1) : 16 / 9;
      const clampedAspect = Math.min(Math.max(aspect, 0.75), 2.1);
      const fullHalfW = fullHalfH * clampedAspect;

      const chaosPos = new THREE.Vector3(
        finalU * fullHalfW * 0.87,
        7.4 + (finalV * 0.61 - 0.11) * fullHalfH,
        z
      );

      data.push({
        id: i,
        url: uploadedPhotos[i],
        chaosPos,
        targetPos,
        speed: 1.3 + Math.random() * 1.1,
        u: finalU,
        v: finalV,
        depthT
      });
    }
    return data;
  }, [uploadedPhotos]);

  // Project chaos positions directly onto the live camera frustum whenever entering CHAOS mode,
  // and update closest photo when two hands are detected.
  useFrame((state) => {
    if (prevModeRef.current !== mode) {
      prevModeRef.current = mode;
      if (mode === TreeMode.CHAOS && groupRef.current && photoData.length > 0) {
        const cam = state.camera as THREE.PerspectiveCamera;
        cam.updateMatrixWorld();
        camBasis.right.setFromMatrixColumn(cam.matrixWorld, 0).normalize();
        camBasis.up.setFromMatrixColumn(cam.matrixWorld, 1).normalize();
        camBasis.forward.setFromMatrixColumn(cam.matrixWorld, 2).multiplyScalar(-1).normalize();

        const fovRad = THREE.MathUtils.degToRad((cam.fov || 45) * 0.5);
        const aspect = cam.aspect || (state.size.width / Math.max(state.size.height, 1));
        const fillY = 0.61;
        const offsetY = -0.11; // Shift down so top row sits cleanly below the "Merry Christmas" title
        const fillX = 0.87;    // Half of the previous left/right margin

        photoData.forEach((d) => {
          const dist = 11.4 + d.depthT * 3.0;
          const fullHalfH = dist * Math.tan(fovRad);
          const fullHalfW = fullHalfH * aspect;

          camBasis.tmpWorld
            .copy(cam.position)
            .addScaledVector(camBasis.forward, dist)
            .addScaledVector(camBasis.right, d.u * fullHalfW * fillX)
            .addScaledVector(camBasis.up, (d.v * fillY + offsetY) * fullHalfH);

          groupRef.current!.worldToLocal(camBasis.tmpWorld);
          d.chaosPos.copy(camBasis.tmpWorld);
        });
      }
    }

    if (twoHandsDetected && groupRef.current && photoData.length > 0) {
      // Get camera position in world coordinates
      const cameraPos = state.camera.position.clone();
      
      let minDistance = Infinity;
      let closestIndex = 0;
      
      // Check each photo's actual world position
      groupRef.current.children.forEach((child, i) => {
        if (i < photoData.length) {
          // Get world position of the photo
          const worldPos = new THREE.Vector3();
          child.getWorldPosition(worldPos);
          
          const distance = worldPos.distanceTo(cameraPos);
          if (distance < minDistance) {
            minDistance = distance;
            closestIndex = i;
          }
        }
      });
      
      // Notify parent component only when the closest photo actually changes
      const nextUrl = uploadedPhotos[closestIndex] ?? null;
      if (onClosestPhotoChange && lastClosestUrlRef.current !== nextUrl) {
        lastClosestUrlRef.current = nextUrl;
        onClosestPhotoChange(nextUrl);
      }
    } else if (onClosestPhotoChange && lastClosestUrlRef.current !== null) {
      // Clear the overlay when two hands are not detected
      lastClosestUrlRef.current = null;
      onClosestPhotoChange(null);
    }
  });

  return (
    <group ref={groupRef}>
      {photoData.map((data, i) => (
        <PolaroidItem 
          key={i} 
          index={i} 
          data={data} 
          mode={mode}
          isActive={i === activePhotoIndex}
        />
      ))}
    </group>
  );
};
