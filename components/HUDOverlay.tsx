
import React from 'react';
import { HUDState } from '../types';

interface HUDProps {
  state: HUDState;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  brightness: number;
  isFullscreen: boolean;
  onPlayPause: () => void;
  onToggleFullscreen: () => void;
  onBack: () => void;
  onSeek: (val: number) => void;
}

const HUDOverlay: React.FC<HUDProps> = ({
  state,
  isPlaying,
  currentTime,
  duration,
  isFullscreen,
  onPlayPause,
  onToggleFullscreen,
  onBack,
  onSeek
}) => {
  const formatTime = (seconds: number) => {
    if (isNaN(seconds)) return "00:00";
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    return `${hrs > 0 ? hrs + ':' : ''}${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const isVisible = state === HUDState.VISIBLE;

  return (
    <div 
      className={`absolute inset-0 z-30 flex flex-col justify-between transition-all duration-700 ease-[cubic-bezier(0.23,1,0.32,1)] ${
        isVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
      }`}
      style={{
        paddingTop: isFullscreen ? 'max(2rem, env(safe-area-inset-top))' : '2rem',
        paddingBottom: isFullscreen ? 'max(2rem, env(safe-area-inset-bottom))' : '2rem',
        paddingLeft: isFullscreen ? 'max(2rem, env(safe-area-inset-left))' : '2rem',
        paddingRight: isFullscreen ? 'max(2rem, env(safe-area-inset-right))' : '2rem',
      }}
    >
      {/* HUD Top Bar */}
      <div className="flex items-center justify-between pointer-events-auto">
        <button 
          onClick={onBack}
          className="group flex items-center space-x-3 p-4 -m-4 text-white/80 hover:text-white transition-all bg-black/20 backdrop-blur-2xl rounded-full px-6 border border-white/5 active:scale-90"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M15 19l-7-7 7-7" />
          </svg>
          <span className="text-[10px] font-black tracking-[0.2em] uppercase">Exit</span>
        </button>

        <div className="h-1 w-24 bg-white/10 rounded-full overflow-hidden hidden sm:block">
           <div className="h-full bg-white/40" style={{ width: `${(currentTime/duration)*100}%` }} />
        </div>
      </div>

      {/* HUD Bottom Section */}
      <div className="space-y-8 pointer-events-auto p-8 rounded-[2.5rem] bg-black/30 backdrop-blur-3xl border border-white/10 shadow-[0_35px_60px_-15px_rgba(0,0,0,0.5)]">
        {/* Seek Bar System */}
        <div className="space-y-4">
          <div className="relative group flex items-center h-4">
            <input
              type="range"
              min={0}
              max={duration || 0}
              step={0.1}
              value={currentTime}
              onChange={(e) => onSeek(parseFloat(e.target.value))}
              className="w-full h-1 bg-white/10 rounded-full appearance-none cursor-pointer accent-white hover:h-1.5 transition-all outline-none"
            />
          </div>
          <div className="flex justify-between items-center px-1">
            <span className="text-[11px] font-bold font-mono text-zinc-500 tabular-nums">{formatTime(currentTime)}</span>
            <span className="text-[11px] font-bold font-mono text-zinc-500 tabular-nums">{formatTime(duration)}</span>
          </div>
        </div>

        {/* Playback Controls */}
        <div className="flex items-center justify-between">
          <button 
             className="p-4 text-white/50 hover:text-white transition-all active:scale-75"
             onClick={() => onSeek(Math.max(0, currentTime - 15))}
          >
            <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
               <path d="M11 18V6l-8.5 6 8.5 6zm.5-6l8.5 6V6l-8.5 6z" />
            </svg>
          </button>
          
          <button 
            onClick={onPlayPause}
            className="p-6 bg-white text-black rounded-full shadow-[0_0_50px_rgba(255,255,255,0.15)] active:scale-90 transition-all duration-300 hover:scale-105"
          >
            {isPlaying ? (
              <svg className="w-10 h-10" fill="currentColor" viewBox="0 0 24 24">
                <rect x="6" y="5" width="3.5" height="14" rx="1" />
                <rect x="14.5" y="5" width="3.5" height="14" rx="1" />
              </svg>
            ) : (
              <svg className="w-10 h-10 ml-1.5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5.14v13.72a1 1 0 001.5.87l11-6.86a1 1 0 000-1.74l-11-6.86a1 1 0 00-1.5.87z" />
              </svg>
            )}
          </button>

          <button 
             className="p-4 text-white/50 hover:text-white transition-all active:scale-75"
             onClick={() => onSeek(Math.min(duration, currentTime + 15))}
          >
            <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
               <path d="M4 18l8.5-6L4 6v12zm9-12v12l8.5-6L13 6z" />
            </svg>
          </button>

          <button 
            onClick={onToggleFullscreen}
            className="absolute right-12 p-4 text-white/40 hover:text-white transition-all rounded-full bg-white/5 active:scale-90"
          >
            {isFullscreen ? (
               <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
               </svg>
            ) : (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
              </svg>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default HUDOverlay;
