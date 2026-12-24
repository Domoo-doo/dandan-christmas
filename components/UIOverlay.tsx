import React, { useRef, useState } from 'react';
import { TreeMode } from '../types';
import { BgmTrackInfo } from '../utils/christmasBgm';

interface UIOverlayProps {
  mode: TreeMode;
  onToggle: () => void;
  onPhotosUpload: (photos: string[]) => void;
  hasPhotos: boolean;
  uploadedPhotos: string[];
  isSharedView: boolean;
  isBuiltInAlbum?: boolean;
  onOpenPhotoShowcase?: () => void;
  isMusicPlaying?: boolean;
  currentTrack?: BgmTrackInfo;
  onToggleMusic?: () => void;
  onNextTrack?: () => void;
}

export const UIOverlay: React.FC<UIOverlayProps> = ({
  mode,
  onToggle,
  onPhotosUpload,
  hasPhotos,
  uploadedPhotos,
  isSharedView,
  isBuiltInAlbum = false,
  onOpenPhotoShowcase,
  isMusicPlaying = false,
  currentTrack,
  onToggleMusic,
  onNextTrack
}) => {
  const isFormed = mode === TreeMode.FORMED;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isSharing, setIsSharing] = useState(false);
  const [shareLink, setShareLink] = useState<string>('');
  const [shareError, setShareError] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string>('');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const photoUrls: string[] = [];
    const readers: Promise<string>[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (!file.type.startsWith('image/')) continue;

      const promise = new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = (event) => {
          if (event.target?.result) {
            resolve(event.target.result as string);
          }
        };
        reader.readAsDataURL(file);
      });

      readers.push(promise);
    }

    Promise.all(readers).then((urls) => {
      onPhotosUpload(urls);
    });
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  // Helper function to convert base64 to Blob
  const base64ToBlob = (base64: string): Blob => {
    const byteString = atob(base64.split(',')[1]);
    const mimeString = base64.split(',')[0].split(':')[1].split(';')[0];
    const ab = new ArrayBuffer(byteString.length);
    const ia = new Uint8Array(ab);
    for (let i = 0; i < byteString.length; i++) {
      ia[i] = byteString.charCodeAt(i);
    }
    return new Blob([ab], { type: mimeString });
  };

  const handleShare = async () => {
    if (!uploadedPhotos || uploadedPhotos.length === 0) {
      setShareError('请先上传照片');
      return;
    }

    setIsSharing(true);
    setShareError('');
    setShareLink('');
    setUploadProgress('准备上传...');

    try {
      // Step 1: Get presigned upload URLs from server
      setUploadProgress('获取上传地址...');
      const urlsResponse = await fetch('/api/get-upload-urls', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          imageCount: uploadedPhotos.length,
        }),
      });

      // If API returns 404, use localStorage fallback
      if (urlsResponse.status === 404) {
        const isLocalDev = window.location.hostname === 'localhost' || window.location.hostname.includes('127.0.0.1');
        
        if (isLocalDev) {
          console.log('API not available, using localStorage fallback');
          try {
            const shareId = Math.random().toString(36).substring(2, 10);
            const shareData = {
              images: uploadedPhotos,
              createdAt: Date.now(),
            };
            localStorage.setItem(`share_${shareId}`, JSON.stringify(shareData));
            const shareLink = `${window.location.origin}/?share=${shareId}`;
            setShareLink(shareLink);
            return;
          } catch (storageError: any) {
            setShareError('图片数据太大，请减少照片数量或大小');
            return;
          }
        } else {
          throw new Error('API 未配置，请检查部署设置');
        }
      }

      const urlsData = await urlsResponse.json();

      if (!urlsResponse.ok) {
        throw new Error(urlsData.error || '获取上传地址失败');
      }

      const { shareId, uploadUrls } = urlsData;

      // Step 2: Upload images directly to R2 using presigned URLs
      setUploadProgress(`上传照片中 (0/${uploadedPhotos.length})...`);
      
      let uploadedCount = 0;
      const uploadPromises = uploadedPhotos.map(async (photo, index) => {
        const blob = base64ToBlob(photo);
        const { uploadUrl, publicUrl } = uploadUrls[index];

        const uploadResponse = await fetch(uploadUrl, {
          method: 'PUT',
          body: blob,
          headers: {
            'Content-Type': 'image/jpeg',
          },
        });

        if (!uploadResponse.ok) {
          throw new Error(`上传第 ${index + 1} 张图片失败`);
        }

        uploadedCount++;
        setUploadProgress(`上传照片中 (${uploadedCount}/${uploadedPhotos.length})...`);
        return publicUrl;
      });

      const imageUrls = await Promise.all(uploadPromises);

      // Step 3: Complete the upload by storing metadata in KV
      setUploadProgress('生成分享链接...');
      const completeResponse = await fetch('/api/complete-upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          shareId,
          imageUrls,
        }),
      });

      const completeData = await completeResponse.json();

      if (!completeResponse.ok) {
        throw new Error(completeData.error || '保存分享信息失败');
      }

      setShareLink(completeData.shareLink);
    } catch (error: any) {
      console.error('Share error:', error);
      
      // Fallback to localStorage for network errors
      const isLocalDev = window.location.hostname === 'localhost' || window.location.hostname.includes('127.0.0.1');
      
      if (isLocalDev && (error.message?.includes('Failed to fetch') || error.name === 'TypeError')) {
        try {
          console.log('Network error, using localStorage fallback');
          const shareId = Math.random().toString(36).substring(2, 10);
          const shareData = {
            images: uploadedPhotos,
            createdAt: Date.now(),
          };
          localStorage.setItem(`share_${shareId}`, JSON.stringify(shareData));
          const shareLink = `${window.location.origin}/?share=${shareId}`;
          setShareLink(shareLink);
          return;
        } catch (storageError: any) {
          setShareError('图片数据太大，请减少照片数量或大小');
          return;
        }
      }
      
      setShareError(error.message || '分享失败，请重试');
    } finally {
      setIsSharing(false);
      setUploadProgress('');
    }
  };

  const handleCopyLink = async () => {
    if (!shareLink) return;

    try {
      await navigator.clipboard.writeText(shareLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Copy failed:', error);
    }
  };

  const handleCreateMine = () => {
    // 清除 URL 参数，刷新页面
    window.location.href = window.location.origin;
  };

  return (
    <div className="absolute top-0 left-0 w-full h-full pointer-events-none z-10">
      
      {/* Top-Left Dreamy Pink BGM Controller */}
      {onToggleMusic && (
        <div
          className="absolute top-10 left-10 z-30 flex items-center gap-2 pointer-events-auto"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button
            onClick={onToggleMusic}
            title={isMusicPlaying ? '暂停圣诞音乐' : '播放圣诞音乐'}
            className="group flex items-center gap-2.5 px-3.5 py-2 rounded-full border border-[#F4A9C8]/70 bg-[#1f0a21]/70 backdrop-blur-md transition-all duration-300 hover:border-white hover:bg-[#FF8FAB]/25 hover:shadow-[0_0_20px_rgba(255,143,171,0.55)]"
          >
            {/* Animated Equalizer Bars or Play Icon */}
            <span className="flex items-end justify-center gap-[2.5px] w-4 h-3.5">
              {isMusicPlaying ? (
                <>
                  <span className="w-[2.5px] h-full bg-[#FFB7D5] rounded-full origin-bottom animate-eq-1" />
                  <span className="w-[2.5px] h-full bg-[#FFF0F6] rounded-full origin-bottom animate-eq-2" />
                  <span className="w-[2.5px] h-full bg-[#FF85C0] rounded-full origin-bottom animate-eq-3" />
                </>
              ) : (
                <svg viewBox="0 0 16 16" fill="currentColor" className="w-3.5 h-3.5 text-[#FFB7D5]">
                  <path d="M4.5 2.8v10.4L13 8 4.5 2.8z" />
                </svg>
              )}
            </span>

            <span className="flex flex-col items-start leading-tight">
              <span className="font-serif text-xs text-[#FFE5F1] tracking-wide">
                {currentTrack?.title || '圣诞音乐'}
              </span>
              <span className="text-[10px] text-[#FFB7D5]/75">
                {isMusicPlaying ? (currentTrack?.subtitle || 'Playing') : '点击开启 BGM'}
              </span>
            </span>
          </button>

          {onNextTrack && (
            <button
              onClick={onNextTrack}
              title="切换下一首圣诞曲目"
              aria-label="切换下一首圣诞曲目"
              className="w-9 h-9 rounded-full border border-[#F4A9C8]/60 bg-[#1f0a21]/70 backdrop-blur-md text-[#FFD1E6] hover:text-white hover:border-white hover:bg-[#FF8FAB]/25 hover:shadow-[0_0_16px_rgba(255,143,171,0.5)] transition-all flex items-center justify-center"
            >
              <svg viewBox="0 0 16 16" fill="currentColor" className="w-3.5 h-3.5">
                <path d="M3 3.2v9.6L9.8 8 3 3.2zm7.8 0h1.7v9.6h-1.7V3.2z" />
              </svg>
            </button>
          )}
        </div>
      )}

      {/* Header */}
      <header className="absolute top-8 left-1/2 transform -translate-x-1/2 flex flex-col items-center">
        <h1 className="text-4xl md:text-6xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-[#FF85C0] via-[#FFF2F8] to-[#F3B8FF] font-serif drop-shadow-[0_0_28px_rgba(255,112,184,0.7)] tracking-wider text-center">
          Merry Christmas
        </h1>
        <p className="mt-1.5 text-[11px] md:text-xs uppercase tracking-[0.38em] text-[#FFD4EB]/75 font-serif">
          Pink Stardust Dream
        </p>
      </header>

      {/* Right Bottom Action Area */}
      <div className="absolute bottom-8 right-8 flex flex-col items-end gap-4 pointer-events-auto">
        
        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleFileChange}
          className="hidden"
        />

        {/* Mode Toggle & Photo Showcase Controls */}
        <div className="flex items-center gap-3">
          {hasPhotos && onOpenPhotoShowcase && (
            <button
              onClick={onOpenPhotoShowcase}
              className="group px-5 py-2.5 border border-[#F4A9C8] bg-[#1f0a21]/65 backdrop-blur-md transition-all duration-300 hover:shadow-[0_0_22px_rgba(255,143,171,0.7)] hover:border-white hover:bg-[#FF8FAB]/25"
            >
              <span className="relative z-10 font-serif text-sm md:text-base text-[#FFE5F1] tracking-[0.08em] group-hover:text-white transition-colors whitespace-nowrap">
                查看照片 ({uploadedPhotos.length})
              </span>
            </button>
          )}
          <button
            onClick={onToggle}
            className="group px-5 py-2.5 border border-[#F4A9C8] bg-[#1f0a21]/65 backdrop-blur-md transition-all duration-300 hover:shadow-[0_0_22px_rgba(255,143,171,0.7)] hover:border-white hover:bg-[#FF8FAB]/25"
          >
            <span className="relative z-10 font-serif text-sm md:text-base text-[#FFB7D5] tracking-[0.08em] group-hover:text-white transition-colors whitespace-nowrap">
              {isFormed ? '展开圣诞树' : '恢复圣诞树'}
            </span>
          </button>
        </div>

        {/* Shared View: Show "制作我的圣诞树" button */}
        {!isBuiltInAlbum && isSharedView && (
          <button
            onClick={handleCreateMine}
            className="group px-6 py-3 border-2 border-[#F4A9C8] bg-[#1f0a21]/70 backdrop-blur-md overflow-hidden transition-all duration-500 hover:shadow-[0_0_30px_rgba(255,143,171,0.8)] hover:border-white hover:bg-[#FF8FAB]/25"
          >
            <span className="relative z-10 font-serif text-base md:text-lg text-[#FFB7D5] tracking-[0.1em] group-hover:text-white transition-colors whitespace-nowrap">
              制作我的圣诞树
            </span>
          </button>
        )}

        {/* Not Shared View & Not Built-in Gift Album: Show upload and share controls */}
        {!isBuiltInAlbum && !isSharedView && (
          <>
            {/* Upload / Re-upload Button */}
            {!hasPhotos ? (
              <button
                onClick={handleUploadClick}
                className="group px-6 py-3 border-2 border-[#F4A9C8] bg-[#1f0a21]/70 backdrop-blur-md overflow-hidden transition-all duration-500 hover:shadow-[0_0_30px_rgba(255,143,171,0.8)] hover:border-white hover:bg-[#FF8FAB]/25"
              >
                <span className="relative z-10 font-serif text-base md:text-lg text-[#FFB7D5] tracking-[0.1em] group-hover:text-white transition-colors whitespace-nowrap">
                  上传照片
                </span>
              </button>
            ) : (
              <div className="flex items-center gap-3">
                <button
                  onClick={handleUploadClick}
                  className="group px-5 py-2.5 border border-[#F4A9C8]/70 bg-[#1f0a21]/60 backdrop-blur-md transition-all duration-300 hover:border-[#FFB7D5] hover:bg-[#FF8FAB]/25"
                >
                  <span className="font-serif text-sm text-[#FFE5F1] group-hover:text-white transition-colors whitespace-nowrap">
                    更换照片 ({uploadedPhotos.length})
                  </span>
                </button>
              </div>
            )}

            {/* Share Button - Show when photos are uploaded but link not generated */}
            {hasPhotos && !shareLink && (
              <div className="flex flex-col items-end gap-2">
                <button
                  onClick={handleShare}
                  disabled={isSharing}
                  className="group px-6 py-3 border-2 border-[#F4A9C8] bg-[#1f0a21]/70 backdrop-blur-md overflow-hidden transition-all duration-500 hover:shadow-[0_0_30px_rgba(255,143,171,0.8)] hover:border-white hover:bg-[#FF8FAB]/25 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span className="relative z-10 font-serif text-base md:text-lg text-[#FFB7D5] tracking-[0.1em] group-hover:text-white transition-colors whitespace-nowrap">
                    {uploadProgress || (isSharing ? '生成中...' : '生成分享链接')}
                  </span>
                </button>
                {shareError && (
                  <p className="text-pink-300 text-xs font-serif text-right">{shareError}</p>
                )}
              </div>
            )}

            {/* Share Link Display - Show after link is generated */}
            {shareLink && (
              <div className="bg-[#1f0a21]/85 backdrop-blur-md border-2 border-[#F4A9C8] p-4 max-w-sm shadow-[0_0_24px_rgba(255,143,171,0.3)]">
                <p className="text-[#FFE5F1] font-serif text-sm mb-2">分享链接已生成</p>
                <div className="flex items-center gap-2 mb-2">
                  <input
                    type="text"
                    value={shareLink}
                    readOnly
                    className="flex-1 bg-black/40 text-[#FFB7D5] px-3 py-2 text-xs border border-[#F4A9C8]/40 font-mono"
                  />
                  <button
                    onClick={handleCopyLink}
                    className="px-3 py-2 border border-[#F4A9C8] bg-[#FF8FAB]/15 hover:bg-[#FF8FAB]/30 transition-colors shrink-0"
                  >
                    <span className="text-[#FFE5F1] text-xs font-serif whitespace-nowrap">
                      {copied ? '✓ 已复制' : '复制'}
                    </span>
                  </button>
                </div>
                <p className="text-[#FFE5F1]/60 text-xs font-serif">
                  30天后过期
                </p>
              </div>
            )}
          </>
        )}
      </div>

      {/* Decorative Corners */}
      <div className="absolute top-8 left-8 w-12 h-12 border-t border-l border-[#FFB7D5]/45"></div>
      <div className="absolute top-8 right-8 w-12 h-12 border-t border-r border-[#FFB7D5]/45"></div>
      <div className="absolute bottom-8 left-8 w-12 h-12 border-b border-l border-[#FFB7D5]/45"></div>
      <div className="absolute bottom-8 right-8 w-12 h-12 border-b border-r border-[#FFB7D5]/45"></div>
    </div>
  );
};