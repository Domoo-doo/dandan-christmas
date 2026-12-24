
import React, { useState, Suspense, useEffect, useCallback, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { Loader } from '@react-three/drei';
import { Experience } from './components/Experience';
import { UIOverlay } from './components/UIOverlay';
import { GestureController } from './components/GestureController';
import { TreeMode } from './types';
import { christmasBgm, BgmTrackInfo } from './utils/christmasBgm';

// Simple Error Boundary to catch 3D resource loading errors (like textures)
class ErrorBoundary extends React.Component<{children: React.ReactNode}, {hasError: boolean}> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true };
  }

  componentDidCatch(error: any, errorInfo: any) {
    console.error("Error loading 3D scene:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      // You can customize this fallback UI
      return (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#140614]/85 text-[#FFB7D5] font-serif p-8 text-center">
          <div>
            <h2 className="text-2xl mb-2">Something went wrong</h2>
            <p className="opacity-70">A resource failed to load (likely a missing image). Check the console for details.</p>
            <button 
              onClick={() => this.setState({ hasError: false })}
              className="mt-4 px-4 py-2 border border-[#F4A9C8] hover:bg-[#FF8FAB] hover:text-[#1a0818] transition-colors"
            >
              Try Again
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

// 内置专属照片列表（自动加载 public/photos/1.jpg ~ 24.jpg）
const BUILT_IN_PHOTO_COUNT = 24;
const BUILT_IN_PHOTOS = Array.from(
  { length: BUILT_IN_PHOTO_COUNT },
  (_, index) => `./photos/${index + 1}.jpg`
);

export default function App() {
  const [mode, setMode] = useState<TreeMode>(TreeMode.FORMED);
  const [handPosition, setHandPosition] = useState<{ x: number; y: number; detected: boolean }>({ x: 0.5, y: 0.5, detected: false });
  const [uploadedPhotos, setUploadedPhotos] = useState<string[]>(BUILT_IN_PHOTOS);
  const [isLoadingShare, setIsLoadingShare] = useState(false);
  const [isSharedView, setIsSharedView] = useState(false);
  const [twoHandsDetected, setTwoHandsDetected] = useState(false);
  const [closestPhoto, setClosestPhoto] = useState<string | null>(null);

  // 当前正在查看/高亮的照片索引 & 滑动展示弹窗状态
  const [activePhotoIndex, setActivePhotoIndex] = useState<number>(0);
  const [isPhotoShowcaseOpen, setIsPhotoShowcaseOpen] = useState<boolean>(false);
  const [swipeDirection, setSwipeDirection] = useState<'next' | 'prev' | null>(null);
  const [isPointingGesture, setIsPointingGesture] = useState<boolean>(false);

  // 内置圣诞 BGM 状态
  const [isMusicPlaying, setIsMusicPlaying] = useState<boolean>(false);
  const [currentTrack, setCurrentTrack] = useState<BgmTrackInfo>(() => christmasBgm.getTrack());
  const userPausedMusicRef = useRef<boolean>(false);

  const isChaosMode = mode === TreeMode.CHAOS;

  // 订阅 BGM 状态并在首次交互时优雅自动淡入播放
  useEffect(() => {
    const unsubscribe = christmasBgm.subscribe(({ isPlaying, track }) => {
      setIsMusicPlaying(isPlaying);
      setCurrentTrack(track);
    });

    // 尝试直接自动播放（如浏览器策略拦截，则在首次点击/按键时自动启动）
    christmasBgm.play();

    const unlockAudio = () => {
      if (!userPausedMusicRef.current && !christmasBgm.getIsPlaying()) {
        christmasBgm.play();
      }
    };

    window.addEventListener('pointerdown', unlockAudio);
    window.addEventListener('keydown', unlockAudio);

    return () => {
      unsubscribe();
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
    };
  }, []);

  const handleToggleMusic = useCallback(async () => {
    const nowPlaying = await christmasBgm.toggle();
    userPausedMusicRef.current = !nowPlaying;
  }, []);

  const handleNextTrack = useCallback(async () => {
    userPausedMusicRef.current = false;
    await christmasBgm.nextTrack();
  }, []);

  // 恢复圣诞树时自动关闭照片放大弹窗
  useEffect(() => {
    if (!isChaosMode) {
      setIsPhotoShowcaseOpen(false);
      setIsPointingGesture(false);
    }
  }, [isChaosMode]);

  // Check for share parameter in URL on mount
  useEffect(() => {
    const loadSharedPhotos = async () => {
      const urlParams = new URLSearchParams(window.location.search);
      const shareId = urlParams.get('share');

      if (!shareId) return;

      setIsSharedView(true);
      setIsLoadingShare(true);

      try {
        // Try API first (works in vercel dev and production)
        try {
          const response = await fetch(`/api/share?id=${shareId}`);
          const data = await response.json();

          if (response.ok && data.success) {
            setUploadedPhotos(data.images);
            return;
          }
        } catch (apiError) {
          console.log('API not available, trying localStorage fallback');
        }

        // Fallback to localStorage if API fails (pure vite dev mode)
        const shareDataStr = localStorage.getItem(`share_${shareId}`);
        if (shareDataStr) {
          const shareData = JSON.parse(shareDataStr);
          setUploadedPhotos(shareData.images);
        } else {
          console.error('Share not found');
        }
      } catch (error) {
        console.error('Error loading shared photos:', error);
      } finally {
        setIsLoadingShare(false);
      }
    };

    loadSharedPhotos();
  }, []);

  const toggleMode = useCallback(() => {
    setMode((prev) => (prev === TreeMode.FORMED ? TreeMode.CHAOS : TreeMode.FORMED));
  }, []);

  const handleHandPosition = useCallback((x: number, y: number, detected: boolean) => {
    setHandPosition({ x, y, detected });
  }, []);

  const handleTwoHandsDetected = useCallback((detected: boolean) => {
    setTwoHandsDetected(detected);
  }, []);

  const handleClosestPhotoChange = useCallback((photoUrl: string | null) => {
    setClosestPhoto(photoUrl);
  }, []);

  const handlePhotosUpload = useCallback((photos: string[]) => {
    setUploadedPhotos(photos);
    setActivePhotoIndex(0);
    setIsPhotoShowcaseOpen(false);
  }, []);

  // 处理手势滑动切换照片（展开态有效）
  const handleSwipePhoto = useCallback((direction: 'next' | 'prev') => {
    if (uploadedPhotos.length === 0) return;

    setSwipeDirection(direction);
    setIsPhotoShowcaseOpen(true);
    setActivePhotoIndex((prev) => {
      if (direction === 'next') {
        return (prev + 1) % uploadedPhotos.length;
      }
      return (prev - 1 + uploadedPhotos.length) % uploadedPhotos.length;
    });
  }, [uploadedPhotos.length]);

  const handleOpenShowcase = useCallback(() => {
    if (uploadedPhotos.length === 0) return;
    setMode(TreeMode.CHAOS);
    setSwipeDirection(null);
    setIsPhotoShowcaseOpen(true);
  }, [uploadedPhotos.length]);

  const handleCloseShowcase = useCallback(() => {
    setIsPhotoShowcaseOpen(false);
  }, []);

  // 键盘快捷键支持：左右方向键切换照片，ESC 关闭弹窗
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!isChaosMode || uploadedPhotos.length === 0) return;
      if (e.key === 'ArrowRight') {
        handleSwipePhoto('next');
      } else if (e.key === 'ArrowLeft') {
        handleSwipePhoto('prev');
      } else if (e.key === 'Escape') {
        setIsPhotoShowcaseOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isChaosMode, uploadedPhotos.length, handleSwipePhoto]);

  // 当前展示在弹窗中的照片：优先显示展开态滑动选中的照片，其次兼容原有的双手最近照片
  const isShowingSwipeShowcase = isChaosMode && isPhotoShowcaseOpen && uploadedPhotos.length > 0;
  const displayedPhoto = isShowingSwipeShowcase
    ? uploadedPhotos[activePhotoIndex % uploadedPhotos.length]
    : closestPhoto;

  // 查看单张照片或伸出食指滑图时，暂时屏蔽手势旋转视角，避免画面晃动
  const disableHandRotation = isPointingGesture || Boolean(displayedPhoto);

  const photoTransitionClass =
    swipeDirection === 'next'
      ? 'animate-slide-in-right'
      : swipeDirection === 'prev'
        ? 'animate-slide-in-left'
        : 'animate-scale-in';

  return (
    <div className="w-full h-screen relative bg-gradient-to-b from-[#120514] via-[#260b26] to-[#3d1438]">
      <ErrorBoundary>
        <Canvas
          dpr={[1, 2]}
          camera={{ position: [0, 3.0, 24.5], fov: 45 }}
          gl={{ antialias: false, stencil: false, alpha: false }}
          shadows
        >
          <Suspense fallback={null}>
            <Experience
              mode={mode}
              handPosition={handPosition}
              uploadedPhotos={uploadedPhotos}
              twoHandsDetected={twoHandsDetected}
              onClosestPhotoChange={handleClosestPhotoChange}
              disableHandRotation={disableHandRotation}
              activePhotoIndex={activePhotoIndex}
            />
          </Suspense>
        </Canvas>
      </ErrorBoundary>
      
      <Loader 
        containerStyles={{ background: '#140614' }} 
        innerStyles={{ width: '300px', height: '10px', background: '#3a1a36' }}
        barStyles={{ background: 'linear-gradient(90deg, #FF8FAB, #F4A9C8, #E2B6FF)', height: '10px' }}
        dataStyles={{ color: '#FFB7D5', fontFamily: 'Cinzel' }}
      />
      
      <UIOverlay 
        mode={mode} 
        onToggle={toggleMode} 
        onPhotosUpload={handlePhotosUpload} 
        hasPhotos={uploadedPhotos.length > 0}
        uploadedPhotos={uploadedPhotos}
        isSharedView={isSharedView}
        isBuiltInAlbum={true}
        onOpenPhotoShowcase={handleOpenShowcase}
        isMusicPlaying={isMusicPlaying}
        currentTrack={currentTrack}
        onToggleMusic={handleToggleMusic}
        onNextTrack={handleNextTrack}
      />
      
      {/* Loading indicator for shared photos */}
      {isLoadingShare && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#140614]/85">
          <div className="text-[#FFB7D5] font-serif text-xl">
            加载分享的照片中...
          </div>
        </div>
      )}
      
      {/* Gesture Control Module */}
      <GestureController
        currentMode={mode}
        isChaosMode={isChaosMode}
        onModeChange={setMode}
        onHandPosition={handleHandPosition}
        onTwoHandsDetected={handleTwoHandsDetected}
        onSwipePhoto={handleSwipePhoto}
        onSwipeModeChange={setIsPointingGesture}
      />
      
      {/* Photo Overlay - Shows on swipe in CHAOS mode or when two hands detected */}
      {displayedPhoto && (
        <div className={`fixed inset-0 z-40 flex items-center justify-center animate-fade-in ${isShowingSwipeShowcase ? 'pointer-events-auto' : 'pointer-events-none'}`}>
          {/* Semi-transparent dreamy backdrop */}
          <div
            className="absolute inset-0 bg-[#1a071a]/65 backdrop-blur-md"
            onClick={isShowingSwipeShowcase ? handleCloseShowcase : undefined}
          ></div>

          {/* Left Navigation Arrow (Swipe Showcase Mode) */}
          {isShowingSwipeShowcase && uploadedPhotos.length > 1 && (
            <button
              onClick={() => handleSwipePhoto('prev')}
              aria-label="上一张照片"
              className="relative z-50 mr-4 md:mr-8 w-12 h-12 rounded-full border border-[#F4A9C8] bg-[#210a21]/75 text-[#FFD1E6] hover:bg-[#FF8FAB] hover:text-[#1f081c] hover:shadow-[0_0_20px_rgba(255,143,171,0.8)] transition-all flex items-center justify-center text-2xl font-serif shadow-lg"
            >
              ‹
            </button>
          )}
          
          {/* Polaroid frame with photo */}
          <div
            key={`${isShowingSwipeShowcase ? activePhotoIndex : 'closest'}-${displayedPhoto.slice(0, 32)}`}
            className={`relative z-50 transform transition-all duration-300 ease-out ${photoTransitionClass}`}
          >
            {/* Close button */}
            {isShowingSwipeShowcase && (
              <button
                onClick={handleCloseShowcase}
                aria-label="关闭照片预览"
                className="absolute -top-4 -right-4 z-50 w-9 h-9 rounded-full border border-[#F4A9C8] bg-[#210a21]/85 text-[#FFD1E6] hover:bg-[#FF8FAB] hover:text-[#1f081c] transition-colors flex items-center justify-center text-lg shadow-lg"
              >
                ×
              </button>
            )}

            {/* Polaroid container */}
            <div className="bg-[#FFF8FB] p-4 pb-8 shadow-[0_0_50px_rgba(255,143,171,0.38)] rounded-[2px]" style={{ width: '56vmin', maxWidth: '560px' }}>
              {/* Rose-gold clip at top */}
              <div className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-12 h-6 bg-gradient-to-b from-[#FFB7D5] to-[#E584A8] rounded-sm shadow-lg"></div>
              
              {/* Photo */}
              <img 
                src={displayedPhoto} 
                alt="Selected Memory" 
                className="w-full aspect-square object-cover"
              />
              
              {/* Text label & counter */}
              <div className="flex items-center justify-between mt-4 px-1 font-serif text-[#8A4B68]">
                <span className="text-base md:text-lg">Sweet Memories</span>
                {isShowingSwipeShowcase && (
                  <span className="text-sm text-[#C85A8A] font-semibold">
                    {(activePhotoIndex % uploadedPhotos.length) + 1} / {uploadedPhotos.length}
                  </span>
                )}
              </div>
            </div>

            {/* Bottom Gesture Hint */}
            {isShowingSwipeShowcase && (
              <div className="text-center mt-4 text-xs md:text-sm font-serif text-[#FFE5F1]/90 tracking-wide">
                食指右滑切换下一张 · 握拳恢复圣诞树
              </div>
            )}
          </div>

          {/* Right Navigation Arrow (Swipe Showcase Mode) */}
          {isShowingSwipeShowcase && uploadedPhotos.length > 1 && (
            <button
              onClick={() => handleSwipePhoto('next')}
              aria-label="下一张照片"
              className="relative z-50 ml-4 md:ml-8 w-12 h-12 rounded-full border border-[#F4A9C8] bg-[#210a21]/75 text-[#FFD1E6] hover:bg-[#FF8FAB] hover:text-[#1f081c] hover:shadow-[0_0_20px_rgba(255,143,171,0.8)] transition-all flex items-center justify-center text-2xl font-serif shadow-lg"
            >
              ›
            </button>
          )}
        </div>
      )}
    </div>
  );
}
