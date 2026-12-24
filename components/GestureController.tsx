
import React, { useEffect, useRef, useState } from 'react';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { TreeMode } from '../types';

interface GestureControllerProps {
  onModeChange: (mode: TreeMode) => void;
  currentMode: TreeMode;
  isChaosMode: boolean; // 仅在展开态生效
  onHandPosition?: (x: number, y: number, detected: boolean) => void;
  onTwoHandsDetected?: (detected: boolean) => void;
  onSwipePhoto?: (direction: 'next' | 'prev') => void;
  onSwipeModeChange?: (isPointing: boolean) => void;
}

export const GestureController: React.FC<GestureControllerProps> = ({
  onModeChange,
  currentMode,
  isChaosMode,
  onHandPosition,
  onTwoHandsDetected,
  onSwipePhoto,
  onSwipeModeChange
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [gestureStatus, setGestureStatus] = useState<string>("Initializing...");
  const [handPos, setHandPos] = useState<{ x: number; y: number } | null>(null);
  const [isPointing, setIsPointing] = useState(false);
  const [swipeFeedback, setSwipeFeedback] = useState<string | null>(null);

  const lastModeRef = useRef<TreeMode>(currentMode);
  const isChaosModeRef = useRef<boolean>(isChaosMode);
  const onModeChangeRef = useRef(onModeChange);
  const onHandPositionRef = useRef(onHandPosition);
  const onTwoHandsDetectedRef = useRef(onTwoHandsDetected);
  const onSwipePhotoRef = useRef(onSwipePhoto);
  const onSwipeModeChangeRef = useRef(onSwipeModeChange);

  // Swipe tracking refs
  const lastIndexXRef = useRef<number | null>(null);
  const swipeHistoryRef = useRef<Array<{ x: number; time: number }>>([]);
  const lastSwipeTimeRef = useRef<number>(0);
  const isPointingRef = useRef<boolean>(false);
  const swipeFeedbackTimerRef = useRef<number | null>(null);

  // Debounce logic refs
  const openFrames = useRef(0);
  const closedFrames = useRef(0);
  const CONFIDENCE_THRESHOLD = 5; // Number of consecutive frames to confirm gesture

  // Sync latest props into refs so the rAF loop never reads stale closures
  useEffect(() => {
    lastModeRef.current = currentMode;
  }, [currentMode]);

  useEffect(() => {
    isChaosModeRef.current = isChaosMode;
    if (!isChaosMode) {
      lastIndexXRef.current = null;
      swipeHistoryRef.current = [];
      if (isPointingRef.current) {
        isPointingRef.current = false;
        setIsPointing(false);
        onSwipeModeChangeRef.current?.(false);
      }
    }
  }, [isChaosMode]);

  useEffect(() => {
    onModeChangeRef.current = onModeChange;
  }, [onModeChange]);

  useEffect(() => {
    onHandPositionRef.current = onHandPosition;
  }, [onHandPosition]);

  useEffect(() => {
    onTwoHandsDetectedRef.current = onTwoHandsDetected;
  }, [onTwoHandsDetected]);

  useEffect(() => {
    onSwipePhotoRef.current = onSwipePhoto;
  }, [onSwipePhoto]);

  useEffect(() => {
    onSwipeModeChangeRef.current = onSwipeModeChange;
  }, [onSwipeModeChange]);

  useEffect(() => {
    let handLandmarker: HandLandmarker | null = null;
    let animationFrameId: number;

    const setupMediaPipe = async () => {
      try {
        // Use jsDelivr CDN (accessible in China)
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm"
        );

        // Use local model file to avoid loading from Google Storage (blocked in China)
        // Model file should be downloaded using: npm run download-model or download-model.bat/.sh
        handLandmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: `./models/hand_landmarker.task`,
            delegate: "GPU"
          },
          runningMode: "VIDEO",
          numHands: 2
        });

        startWebcam();
      } catch (error) {
        console.error("Error initializing MediaPipe:", error);
        console.warn("Gesture control is unavailable. The app will still work without it.");
        setGestureStatus("Gesture control unavailable");
        // Don't block the app if gesture control fails
      }
    };

    const startWebcam = async () => {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            video: { width: 320, height: 240, facingMode: "user" }
          });
          
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.addEventListener("loadeddata", predictWebcam);
            setIsLoaded(true);
            setGestureStatus("Waiting for hand...");
          }
        } catch (err) {
          console.error("Error accessing webcam:", err);
          setGestureStatus("Permission Denied");
        }
      }
    };

    // Draw a single hand without clearing canvas
    const drawSingleHandSkeleton = (landmarks: any[], ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => {
      // Hand connections (MediaPipe hand model)
      const connections = [
        // Thumb
        [0, 1], [1, 2], [2, 3], [3, 4],
        // Index finger
        [0, 5], [5, 6], [6, 7], [7, 8],
        // Middle finger
        [0, 9], [9, 10], [10, 11], [11, 12],
        // Ring finger
        [0, 13], [13, 14], [14, 15], [15, 16],
        // Pinky
        [0, 17], [17, 18], [18, 19], [19, 20],
        // Palm
        [5, 9], [9, 13], [13, 17]
      ];

      // Draw connections (lines)
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#FFB3D1'; // Sakura rose-pink
      connections.forEach(([start, end]) => {
        const startPoint = landmarks[start];
        const endPoint = landmarks[end];
        
        ctx.beginPath();
        ctx.moveTo(startPoint.x * canvas.width, startPoint.y * canvas.height);
        ctx.lineTo(endPoint.x * canvas.width, endPoint.y * canvas.height);
        ctx.stroke();
      });

      // Draw landmarks (points)
      landmarks.forEach((landmark, index) => {
        const x = landmark.x * canvas.width;
        const y = landmark.y * canvas.height;
        const isIndexTip = index === 8 && isChaosModeRef.current;

        ctx.beginPath();
        ctx.arc(x, y, isIndexTip ? 5 : 3, 0, 2 * Math.PI);

        // Highlight index fingertip in CHAOS mode for swipe feedback
        ctx.fillStyle = isIndexTip ? '#FFF0F6' : '#FF69B4';
        ctx.fill();

        // Add outline
        ctx.strokeStyle = isIndexTip ? '#FF4D94' : '#FFFFFF';
        ctx.lineWidth = isIndexTip ? 1.8 : 0.6;
        ctx.stroke();
      });
    };

    // Draw all detected hands
    const drawAllHands = (allLandmarks: any[][]) => {
      if (!canvasRef.current || !videoRef.current) return;
      
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Set canvas size to match video
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;

      // Clear canvas once
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Draw each hand
      allLandmarks.forEach(landmarks => {
        drawSingleHandSkeleton(landmarks, ctx, canvas);
      });
    };

    const predictWebcam = () => {
      if (!handLandmarker || !videoRef.current) return;

      const startTimeMs = performance.now();
      if (videoRef.current.videoWidth > 0) { // Ensure video is ready
        const result = handLandmarker.detectForVideo(videoRef.current, startTimeMs);

        if (result.landmarks && result.landmarks.length > 0) {
          // Check if two hands are detected
          const twoHandsDetected = result.landmarks.length >= 2;
          onTwoHandsDetectedRef.current?.(twoHandsDetected);

          // Draw all detected hands at once
          drawAllHands(result.landmarks);
          
          // Use first hand for gesture detection
          const landmarks = result.landmarks[0];
          detectGesture(landmarks);
        } else {
            setGestureStatus("等待手势...");
            setHandPos(null); // Clear hand position when no hand detected
            lastIndexXRef.current = null;
            swipeHistoryRef.current = [];
            if (isPointingRef.current) {
              isPointingRef.current = false;
              setIsPointing(false);
              onSwipeModeChangeRef.current?.(false);
            }
            onHandPositionRef.current?.(0.5, 0.5, false); // No hand detected
            onTwoHandsDetectedRef.current?.(false);
            // Clear canvas when no hand detected
            if (canvasRef.current) {
              const ctx = canvasRef.current.getContext('2d');
              if (ctx) {
                ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
              }
            }
            // Reset counters smoothly if hand is lost
            openFrames.current = Math.max(0, openFrames.current - 1);
            closedFrames.current = Math.max(0, closedFrames.current - 1);
        }
      }

      animationFrameId = requestAnimationFrame(predictWebcam);
    };

    const triggerSwipe = (direction: 'next' | 'prev', now: number) => {
      onSwipePhotoRef.current?.(direction);
      lastSwipeTimeRef.current = now;
      lastIndexXRef.current = null;
      swipeHistoryRef.current = [];

      setSwipeFeedback('下一张 →');
      if (swipeFeedbackTimerRef.current) {
        window.clearTimeout(swipeFeedbackTimerRef.current);
      }
      swipeFeedbackTimerRef.current = window.setTimeout(() => {
        setSwipeFeedback(null);
      }, 900);
    };

    const detectGesture = (landmarks: any[]) => {
      // 0 is Wrist
      // Tips: 8 (Index), 12 (Middle), 16 (Ring), 20 (Pinky)
      // Bases (MCP): 5, 9, 13, 17
      const wrist = landmarks[0];

      // Calculate palm center (average of wrist and finger bases)
      const palmCenterX = (landmarks[0].x + landmarks[5].x + landmarks[9].x + landmarks[13].x + landmarks[17].x) / 5;
      const palmCenterY = (landmarks[0].y + landmarks[5].y + landmarks[9].y + landmarks[13].y + landmarks[17].y) / 5;

      const distFromWrist = (idx: number) =>
        Math.hypot(landmarks[idx].x - wrist.x, landmarks[idx].y - wrist.y);

      const indexExtended = distFromWrist(8) > distFromWrist(5) * 1.45 && distFromWrist(8) > distFromWrist(6) * 1.08;
      const middleExtended = distFromWrist(12) > distFromWrist(9) * 1.5;
      const ringExtended = distFromWrist(16) > distFromWrist(13) * 1.5;
      const pinkyExtended = distFromWrist(20) > distFromWrist(17) * 1.5;
      const thumbExtended = distFromWrist(4) > distFromWrist(2) * 1.2;

      const nonThumbExtended = [indexExtended, middleExtended, ringExtended, pinkyExtended].filter(Boolean).length;
      const extendedFingers = nonThumbExtended + (thumbExtended ? 1 : 0);

      // Index-only pointing posture: index finger extended while middle/ring/pinky are folded
      const isIndexOnly = indexExtended && !middleExtended && !ringExtended && !pinkyExtended;
      const pointingInChaos = isChaosModeRef.current && isIndexOnly;

      if (isPointingRef.current !== pointingInChaos) {
        isPointingRef.current = pointingInChaos;
        setIsPointing(pointingInChaos);
        onSwipeModeChangeRef.current?.(pointingInChaos);
      }

      // Send hand position for camera control (use index tip indicator when pointing)
      if (pointingInChaos) {
        setHandPos({ x: landmarks[8].x, y: landmarks[8].y });
      } else {
        setHandPos({ x: palmCenterX, y: palmCenterY });
      }
      onHandPositionRef.current?.(palmCenterX, palmCenterY, true);

      // 仅在圣诞树展开态（CHAOS）下触发食指「右滑」切图（忽略左滑，方便手复位）
      if (isChaosModeRef.current && landmarks && landmarks.length > 8) {
        const indexTipX = landmarks[8].x; // 食指指尖 X 坐标 (0 ~ 1)
        const now = Date.now();
        const COOLDOWN_MS = 600; // 冷却时间（毫秒），防止误触连切
        const WINDOW_MS = 220;   // 短时间滑动窗口，兼顾快速挥动与自然滑动

        // 维护滑动轨迹窗口
        swipeHistoryRef.current.push({ x: indexTipX, time: now });
        swipeHistoryRef.current = swipeHistoryRef.current.filter((p) => now - p.time <= WINDOW_MS);

        if (now - lastSwipeTimeRef.current > COOLDOWN_MS) {
          // 摄像头画面已镜像（-scale-x-100）：手向右挥时，原始 indexTipX 减小（prev - curr > 0）；左滑复位时直接忽略
          const singleFrameRightDeltaX = lastIndexXRef.current !== null ? lastIndexXRef.current - indexTipX : 0;
          const maxXInWindow = swipeHistoryRef.current.reduce((max, p) => Math.max(max, p.x), indexTipX);
          const rightSwipeDeltaX = maxXInWindow - indexTipX;

          // 仅伸出食指时使用灵敏阈值，且避免与视角旋转冲突；张开手掌时仅在快速大幅右挥时触发
          const singleFrameThreshold = isIndexOnly ? 0.075 : 0.11;
          const windowThreshold = isIndexOnly ? 0.11 : 0.22;

          if (singleFrameRightDeltaX > singleFrameThreshold || rightSwipeDeltaX > windowThreshold) {
            triggerSwipe('next', now);
          } else {
            lastIndexXRef.current = indexTipX;
          }
        } else {
          lastIndexXRef.current = indexTipX;
        }
      } else {
        lastIndexXRef.current = null;
        swipeHistoryRef.current = [];
      }

      // DECISION
      if (extendedFingers >= 4) {
        // OPEN HAND -> UNLEASH (CHAOS)
        openFrames.current++;
        closedFrames.current = 0;

        setGestureStatus(isChaosModeRef.current ? "展开态：伸食指右滑切图" : "张开手掌：展开圣诞树");

        if (openFrames.current > CONFIDENCE_THRESHOLD) {
          if (lastModeRef.current !== TreeMode.CHAOS) {
            lastModeRef.current = TreeMode.CHAOS;
            onModeChangeRef.current(TreeMode.CHAOS);
          }
        }
      } else if (pointingInChaos) {
        // INDEX FINGER POINTING IN CHAOS -> SWIPE PHOTOS (do NOT trigger closed fist!)
        openFrames.current = 0;
        closedFrames.current = 0;
        setGestureStatus("食指模式：向右滑动切换照片");
      } else if (nonThumbExtended === 0) {
        // CLOSED FIST -> RESTORE (FORMED)
        closedFrames.current++;
        openFrames.current = 0;

        setGestureStatus("握拳：恢复圣诞树");

        if (closedFrames.current > CONFIDENCE_THRESHOLD) {
          if (lastModeRef.current !== TreeMode.FORMED) {
            lastModeRef.current = TreeMode.FORMED;
            onModeChangeRef.current(TreeMode.FORMED);
          }
        }
      } else {
        // Ambiguous
        setGestureStatus(isChaosModeRef.current ? "展开态：伸食指右滑 / 握拳收起" : "识别中...");
        openFrames.current = 0;
        closedFrames.current = 0;
      }
    };

    setupMediaPipe();

    return () => {
      cancelAnimationFrame(animationFrameId);
      if (swipeFeedbackTimerRef.current) {
        window.clearTimeout(swipeFeedbackTimerRef.current);
      }
      if (handLandmarker) handLandmarker.close();
    };
  }, []);

  return (
    <div className="absolute top-6 right-[8%] z-50 flex flex-col items-end pointer-events-none">

      
      {/* Camera Preview Frame */}
      <div className="relative w-[18.75vw] h-[14.0625vw] border-2 border-[#F4A9C8] rounded-lg overflow-hidden shadow-[0_0_24px_rgba(255,143,171,0.4)] bg-[#140614]">
        {/* Decorative Lines */}
        <div className="absolute inset-0 border border-[#FFE5F1]/25 m-1 rounded-sm z-10"></div>
        
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={`w-full h-full object-cover transform -scale-x-100 transition-opacity duration-1000 ${isLoaded ? 'opacity-100' : 'opacity-0'}`}
        />
        
        {/* Canvas for hand skeleton overlay */}
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full object-cover transform -scale-x-100 pointer-events-none z-20"
        />
        
        {/* Hand Position Indicator */}
        {handPos && (
          <div 
            className={`absolute rounded-full border border-white transition-all duration-100 ${
              isPointing ? 'w-3 h-3 bg-[#FFF0F6] shadow-[0_0_12px_#FF69B4]' : 'w-2 h-2 bg-[#FF8FAB]'
            }`}
            style={{
              left: `${(1 - handPos.x) * 100}%`,
              top: `${handPos.y * 100}%`,
              transform: 'translate(-50%, -50%)'
            }}
          />
        )}

        {/* Swipe direction flash feedback */}
        {swipeFeedback && (
          <div className="absolute inset-x-0 bottom-2 z-30 flex justify-center">
            <span className="px-3 py-1 rounded-full bg-gradient-to-r from-[#FF8FAB] to-[#F4A9C8] text-[#1f081c] font-serif text-xs font-bold shadow-lg animate-fade-in">
              {swipeFeedback}
            </span>
          </div>
        )}
      </div>

      {/* Compact Gesture Status Pill */}
      <div className="mt-2 px-3 py-1 rounded border border-[#F4A9C8]/70 bg-[#1f0a21]/80 backdrop-blur-sm text-[11px] font-serif text-[#FFE5F1] shadow-[0_0_14px_rgba(255,143,171,0.25)] max-w-[18.75vw] truncate">
        {gestureStatus}
      </div>
    </div>
  );
};
