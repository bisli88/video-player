
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { VideoFile, HUDState } from '../types';
import HUDOverlay from './HUDOverlay';

interface VideoPlayerProps {
  video: VideoFile;
  onBack: () => void;
}

const VideoPlayer: React.FC<VideoPlayerProps> = ({ video, onBack }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  
  // State
  const [isPlaying, setIsPlaying] = useState(false);
  const [hudState, setHudState] = useState<HUDState>(HUDState.VISIBLE);
  const [playbackRate, setPlaybackRate] = useState(1.0);
  const [brightness, setBrightness] = useState(1.0);
  const [volume, setVolume] = useState(1.0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Side Indicator States
  const [showBrightnessBar, setShowBrightnessBar] = useState(false);
  const [showVolumeBar, setShowVolumeBar] = useState(false);
  
  // Refs
  const lastTapRef = useRef<number>(0);
  const hudTimeoutRef = useRef<number | null>(null);
  const sideBarTimeoutRef = useRef<number | null>(null);
  const swipeStartRef = useRef<{ x: number, y: number } | null>(null);
  const longPressTimeoutRef = useRef<number | null>(null);
  const isLongPressing = useRef(false);
  const dragStartSpeedRef = useRef<{ x: number } | null>(null);
  const wakeLockRef = useRef<any>(null);

  // Haptic Feedback Simulation
  const triggerHaptic = useCallback((type: 'light' | 'medium') => {
    if ('vibrate' in navigator) {
      navigator.vibrate(type === 'light' ? 10 : 30);
    }
  }, []);

  // Screen Wake Lock (iOS isIdleTimerDisabled equivalent)
  useEffect(() => {
    const requestWakeLock = async () => {
      try {
        if ('wakeLock' in navigator) {
          wakeLockRef.current = await (navigator as any).wakeLock.request('screen');
        }
      } catch (err) {
        console.error(`${err.name}, ${err.message}`);
      }
    };

    if (isPlaying) {
      requestWakeLock();
    } else {
      wakeLockRef.current?.release().then(() => {
        wakeLockRef.current = null;
      });
    }

    return () => {
      wakeLockRef.current?.release();
    };
  }, [isPlaying]);

  // Handle Fullscreen Change (Native Events)
  useEffect(() => {
    const handleFsChange = () => {
      const isFs = !!document.fullscreenElement;
      setIsFullscreen(isFs);
      if (isFs) {
        setHudState(HUDState.HIDDEN);
      }
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  // Persistence: Restore & Save
  useEffect(() => {
    const savedTime = localStorage.getItem(`playback-pos-${video.id}`);
    if (savedTime && videoRef.current) {
      videoRef.current.currentTime = parseFloat(savedTime);
    }
  }, [video.id]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (videoRef.current && !videoRef.current.paused) {
        localStorage.setItem(`playback-pos-${video.id}`, videoRef.current.currentTime.toString());
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [video.id]);

  // HUD & SideBar Logic
  const resetHudTimeout = useCallback(() => {
    if (hudTimeoutRef.current) clearTimeout(hudTimeoutRef.current);
    setHudState(HUDState.VISIBLE);
    hudTimeoutRef.current = window.setTimeout(() => setHudState(HUDState.HIDDEN), 5000);
  }, []);

  const triggerSideBar = useCallback((type: 'brightness' | 'volume') => {
    if (sideBarTimeoutRef.current) clearTimeout(sideBarTimeoutRef.current);
    if (type === 'brightness') {
      setShowBrightnessBar(true);
      setShowVolumeBar(false);
    } else {
      setShowVolumeBar(true);
      setShowBrightnessBar(false);
    }
    sideBarTimeoutRef.current = window.setTimeout(() => {
      setShowBrightnessBar(false);
      setShowVolumeBar(false);
    }, 1500);
  }, []);

  // Video Events
  const handleTimeUpdate = () => {
    if (videoRef.current) setCurrentTime(videoRef.current.currentTime);
  };

  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration);
      videoRef.current.preservesPitch = true;
    }
  };

  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) videoRef.current.pause();
      else videoRef.current.play();
      setIsPlaying(!isPlaying);
      resetHudTimeout();
      triggerHaptic('light');
    }
  };

  const toggleFullscreen = async () => {
    if (!document.fullscreenElement) {
      try {
        await containerRef.current?.requestFullscreen();
        setIsFullscreen(true);
        setHudState(HUDState.HIDDEN); // Cinematic transition: Hide controls immediately
        
        // Advanced Orientation Logic: Force Landscape if video is widescreen
        if (videoRef.current && videoRef.current.videoWidth > videoRef.current.videoHeight) {
          if ('orientation' in screen && 'lock' in (screen.orientation as any)) {
            try {
              await (screen.orientation as any).lock('landscape');
            } catch (e) {
              console.warn("Orientation lock failed:", e);
            }
          }
        }
      } catch (e) {
        console.error("Fullscreen request failed:", e);
      }
    } else {
      try {
        await document.exitFullscreen();
        setIsFullscreen(false);
        if ('orientation' in screen && 'unlock' in (screen.orientation as any)) {
          (screen.orientation as any).unlock();
        }
      } catch (e) {
        console.error("Exit fullscreen failed:", e);
      }
    }
    triggerHaptic('light');
  };

  // Gesture Handlers
  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    const { clientX } = touch;
    const width = window.innerWidth;
    swipeStartRef.current = { x: clientX, y: touch.clientY };

    if (longPressTimeoutRef.current) clearTimeout(longPressTimeoutRef.current);

    // ZONE B: Speed check
    if (clientX >= width / 3 && clientX <= (width * 2) / 3) {
      longPressTimeoutRef.current = window.setTimeout(() => {
        isLongPressing.current = true;
        dragStartSpeedRef.current = { x: clientX };
        setPlaybackRate(2.0);
        if (videoRef.current) videoRef.current.playbackRate = 2.0;
        triggerHaptic('medium');
      }, 500);
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!swipeStartRef.current) return;
    const touch = e.touches[0];
    const deltaY = swipeStartRef.current.y - touch.clientY;
    const width = window.innerWidth;

    if (isLongPressing.current && dragStartSpeedRef.current) {
      const deltaX = touch.clientX - dragStartSpeedRef.current.x;
      const newRate = deltaX > 0 ? Math.min(3.0, 2.0 + deltaX / 200) : 2.0;
      const roundedRate = parseFloat(newRate.toFixed(1));
      if (roundedRate !== playbackRate) {
        setPlaybackRate(roundedRate);
        if (videoRef.current) videoRef.current.playbackRate = roundedRate;
        if (roundedRate === 3.0) triggerHaptic('light');
      }
      return;
    }

    const xPos = swipeStartRef.current.x;
    if (xPos < width / 3) {
      // ZONE A: Brightness
      setBrightness(prev => {
        const next = Math.min(1.0, Math.max(0, prev + deltaY / 400));
        triggerSideBar('brightness');
        swipeStartRef.current!.y = touch.clientY;
        return next;
      });
    } else if (xPos > (width * 2) / 3) {
      // ZONE C: Volume
      setVolume(prev => {
        const next = Math.min(1.0, Math.max(0, prev + deltaY / 400));
        if (videoRef.current) videoRef.current.volume = next;
        triggerSideBar('volume');
        swipeStartRef.current!.y = touch.clientY;
        return next;
      });
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const now = Date.now();
    const touch = e.changedTouches[0];
    const width = window.innerWidth;

    if (longPressTimeoutRef.current) clearTimeout(longPressTimeoutRef.current);

    if (isLongPressing.current) {
      isLongPressing.current = false;
      dragStartSpeedRef.current = null;
      setPlaybackRate(1.0);
      if (videoRef.current) videoRef.current.playbackRate = 1.0;
      triggerHaptic('light');
      return;
    }

    const timeSinceLastTap = now - lastTapRef.current;
    if (timeSinceLastTap < 300) {
      if (touch.clientX < width / 3) {
        if (videoRef.current) videoRef.current.currentTime -= 15;
        triggerHaptic('medium');
      } else if (touch.clientX > (width * 2) / 3) {
        if (videoRef.current) videoRef.current.currentTime += 15;
        triggerHaptic('medium');
      }
      resetHudTimeout();
    } else {
      setHudState(prev => prev === HUDState.VISIBLE ? HUDState.HIDDEN : HUDState.VISIBLE);
      if (hudState === HUDState.HIDDEN) resetHudTimeout();
    }

    lastTapRef.current = now;
    swipeStartRef.current = null;
  };

  return (
    <div 
      ref={containerRef}
      className={`relative w-full h-full bg-black flex items-center justify-center overflow-hidden touch-none transition-all duration-500 ${
        isFullscreen ? 'rounded-0' : 'sm:rounded-3xl'
      }`}
      style={{
        paddingTop: isFullscreen ? 0 : 'env(safe-area-inset-top)',
        paddingBottom: isFullscreen ? 0 : 'env(safe-area-inset-bottom)',
      }}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Cinematic Exposure Layer */}
      <div className="absolute inset-0 pointer-events-none z-10 transition-opacity duration-300" 
           style={{ backgroundColor: 'black', opacity: 1 - brightness }} />

      <video
        ref={videoRef}
        src={video.url}
        className="w-full h-full object-contain pointer-events-none"
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onEnded={() => { setIsPlaying(false); triggerHaptic('medium'); }}
        playsInline
      />

      {/* High-Contrast Speed Overlay */}
      {playbackRate > 1.0 && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-40 animate-in fade-in zoom-in duration-200">
          <div className="bg-white/10 backdrop-blur-3xl px-10 py-4 rounded-[2rem] border border-white/20 shadow-2xl flex flex-col items-center">
            <span className="text-6xl font-black italic tracking-tighter text-white">{playbackRate.toFixed(1)}x</span>
            <span className="text-[10px] font-black uppercase tracking-[0.4em] text-white/50 mt-2">Fast Forward</span>
          </div>
        </div>
      )}

      {/* Side Indicators */}
      <SideIndicator value={brightness} type="brightness" visible={showBrightnessBar} side="left" />
      <SideIndicator value={volume} type="volume" visible={showVolumeBar} side="right" />

      {/* HUD Overlay */}
      <HUDOverlay 
        state={hudState}
        isPlaying={isPlaying}
        currentTime={currentTime}
        duration={duration}
        volume={volume}
        brightness={brightness}
        isFullscreen={isFullscreen}
        onPlayPause={togglePlay}
        onToggleFullscreen={toggleFullscreen}
        onBack={onBack}
        onSeek={(val) => {
          if (videoRef.current) {
            videoRef.current.currentTime = val;
            setCurrentTime(val);
          }
        }}
      />
    </div>
  );
};

interface SideIndicatorProps {
  value: number;
  type: 'brightness' | 'volume';
  visible: boolean;
  side: 'left' | 'right';
}

const SideIndicator: React.FC<SideIndicatorProps> = ({ value, type, visible, side }) => (
  <div className={`absolute top-1/2 -translate-y-1/2 z-50 transition-all duration-300 pointer-events-none ${
    side === 'left' ? 'left-6' : 'right-6'
  } ${visible ? 'opacity-100 scale-100' : 'opacity-0 scale-95'}`}>
    <div className="flex flex-col items-center space-y-3">
      <div className="w-1.5 h-48 bg-white/10 rounded-full overflow-hidden backdrop-blur-md border border-white/10 relative">
        <div 
          className="absolute bottom-0 left-0 w-full bg-white transition-all duration-75"
          style={{ height: `${value * 100}%` }}
        />
      </div>
      <div className="bg-black/50 backdrop-blur-xl px-2.5 py-1 rounded-full border border-white/20">
        <span className="text-[10px] font-bold text-white tabular-nums">{Math.round(value * 100)}%</span>
      </div>
      {type === 'brightness' ? (
        <svg className="w-4 h-4 text-white/70" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 7c-2.76 0-5 2.24-5 5s2.24 5 5 5 5 5-2.24 5-5-2.24-5-5-5zM2 13h2c.55 0 1-.45 1-1s-.45-1-1-1H2c-.55 0-1 .45-1 1s.45 1 1 1zm18 0h2c.55 0 1-.45 1-1s-.45-1-1-1h-2c-.55 0-1 .45-1 1s.45 1 1 1zM11 2v2c0 .55.45 1 1 1s1-.45 1-1V2c0-.55-.45-1-1-1s-1 .45-1 1zm0 18v2c0 .55.45 1 1 1s1-.45 1-1v-2c0-.55-.45-1-1-1s-1 .45-1 1zM5.99 4.58a.996.996 0 00-1.41 0 .996.996 0 000 1.41l1.06 1.06c.39.39 1.03.39 1.41 0s.39-1.03 0-1.41L5.99 4.58zm12.37 12.37a.996.996 0 00-1.41 0 .996.996 0 000 1.41l1.06 1.06c.39.39 1.03.39 1.41 0a.996.996 0 000-1.41l-1.06-1.06zm1.06-10.96a.996.996 0 000-1.41.996.996 0 00-1.41 0l-1.06 1.06c-.39.39-.39 1.03 0 1.41s1.03.39 1.41 0l1.06-1.06zM7.05 18.36a.996.996 0 000-1.41.996.996 0 00-1.41 0l-1.06 1.06c-.39.39-.39 1.03 0 1.41s1.03.39 1.41 0l1.06-1.06z"/>
        </svg>
      ) : (
        <svg className="w-4 h-4 text-white/70" fill="currentColor" viewBox="0 0 24 24">
          <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/>
        </svg>
      )}
    </div>
  </div>
);

export default VideoPlayer;
