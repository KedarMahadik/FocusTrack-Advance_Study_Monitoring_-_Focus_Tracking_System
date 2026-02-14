'use client';

import React, { useEffect, useRef } from 'react';
import { Monitor } from 'lucide-react';

interface ScreenCaptureProps {
  stream: MediaStream | null;
}

export default function ScreenCapture({ stream }: ScreenCaptureProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  // Sync the MediaStream to the video element
  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  // If no stream is active, show a placeholder
  if (!stream) {
    return (
      <div className="w-full aspect-video bg-gray-900/50 rounded-xl border-2 border-dashed border-gray-800 flex flex-col items-center justify-center text-gray-500">
        <Monitor size={48} className="mb-4 opacity-50" />
        <p>Screen sharing is inactive</p>
      </div>
    );
  }

  return (
    <div className="relative w-full aspect-video bg-black rounded-xl overflow-hidden border border-gray-800 shadow-2xl">
      {/* The Live Video Feed */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className="w-full h-full object-contain"
      />

      {/* Status Overlay */}
      <div className="absolute top-4 right-4 flex items-center gap-2 bg-red-950/80 border border-red-500/50 text-red-200 text-xs font-bold px-3 py-1.5 rounded-full backdrop-blur-md">
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
        </span>
        REC
      </div>
      
      <div className="absolute bottom-0 left-0 right-0 p-2 bg-gradient-to-t from-black/80 to-transparent text-xs text-gray-400 text-center">
        This screen is being analyzed by AI
      </div>
    </div>
  );
}