
import React, { useState, useRef, useEffect } from 'react';
import VideoPlayer from './components/VideoPlayer';
import { VideoFile } from './types';

const App: React.FC = () => {
  const [selectedVideo, setSelectedVideo] = useState<VideoFile | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.type.includes('mp4') || file.name.toLowerCase().endsWith('.mp4')) {
        const url = URL.createObjectURL(file);
        setSelectedVideo({
          url,
          name: file.name,
          id: `${file.name}-${file.size}`
        });
      } else {
        showToast("Unsupported format. Please select an MP4 file.");
      }
    }
  };

  const handleOpenGallery = () => {
    fileInputRef.current?.click();
  };

  const handleBack = () => {
    if (selectedVideo) {
      URL.revokeObjectURL(selectedVideo.url);
    }
    setSelectedVideo(null);
  };

  if (selectedVideo) {
    return <VideoPlayer video={selectedVideo} onBack={handleBack} />;
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-black text-white p-6 overflow-hidden">
      {/* Background decoration */}
      <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_50%,#111_0%,#000_100%)] pointer-events-none" />

      <div className="relative text-center space-y-12 animate-in fade-in slide-in-from-bottom-8 duration-1000">
        <div className="space-y-4">
          <h1 className="text-6xl font-black tracking-[-0.08em] uppercase italic">DeepBlack</h1>
          <div className="flex items-center justify-center space-x-2">
            <span className="h-px w-8 bg-zinc-800" />
            <p className="text-zinc-500 text-[10px] font-black tracking-[0.4em] uppercase">Cinema Engine</p>
            <span className="h-px w-8 bg-zinc-800" />
          </div>
        </div>

        <button
          onClick={handleOpenGallery}
          className="group relative inline-flex items-center justify-center px-16 py-6 font-bold tracking-widest text-white transition-all duration-300 bg-white/5 backdrop-blur-3xl border border-white/20 hover:bg-white hover:text-black rounded-full overflow-hidden shadow-[0_0_40px_-15px_rgba(255,255,255,0.3)] active:scale-95"
        >
          <span className="relative text-xs uppercase">Enter Theater</span>
        </button>

        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept="video/mp4"
          className="hidden"
        />
      </div>

      <div className="absolute bottom-12 text-zinc-700 text-[9px] font-black tracking-[0.5em] uppercase pointer-events-none opacity-50">
        Engineered for iOS • Production Build
      </div>

      {/* Toast Notification */}
      {toast && (
        <div className="absolute bottom-10 left-1/2 -translate-x-1/2 z-50 animate-in fade-in slide-in-from-bottom-4 duration-300">
          <div className="bg-white text-black px-6 py-3 rounded-full font-bold text-xs shadow-2xl tracking-tight">
            {toast}
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
