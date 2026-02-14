'use client';

import React, { useRef, useState, useEffect } from 'react';
import Webcam from 'react-webcam';
import { Camera, User, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface WebcamPreviewProps {
  onReady?: () => void; // Callback when camera is successfully loaded
}

export default function WebcamPreview({ onReady }: WebcamPreviewProps) {
  const webcamRef = useRef<Webcam>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  const handleUserMedia = () => {
    setIsLoading(false);
    if (onReady) onReady();
  };

  const handleUserMediaError = (error: string | DOMException) => {
    console.error("Webcam Load Error:", error);
    setIsLoading(false);
    setHasError(true);
  };

  return (
    <div className="relative w-full max-w-md mx-auto aspect-video bg-black rounded-xl overflow-hidden border-2 border-gray-800 shadow-2xl group">
      
      {/* 1. Loading State */}
      {isLoading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-900 z-20">
          <Loader2 className="animate-spin text-blue-500 mb-2" size={32} />
          <p className="text-gray-400 text-sm">Accessing Camera...</p>
        </div>
      )}

      {/* 2. Error State */}
      {hasError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-900 z-20 p-6 text-center">
          <div className="bg-red-500/10 p-4 rounded-full mb-4">
            <Camera className="text-red-500" size={32} />
          </div>
          <h3 className="text-white font-bold mb-2">Camera Blocked</h3>
          <p className="text-gray-400 text-sm mb-4">
            Please allow camera access in your browser settings to continue.
          </p>
          <Button onClick={() => window.location.reload()} variant="secondary">
            Retry
          </Button>
        </div>
      )}

      {/* 3. The Actual Webcam Feed */}
      <Webcam
        ref={webcamRef}
        audio={false}
        mirrored={true}
        onUserMedia={handleUserMedia}
        onUserMediaError={handleUserMediaError}
        screenshotFormat="image/jpeg"
        className="absolute inset-0 w-full h-full object-cover"
      />

      {/* 4. Overlay UI (Visible on Hover) */}
      {!isLoading && !hasError && (
        <>
          {/* Face Guide Frame */}
          <div className="absolute inset-0 pointer-events-none opacity-50">
            <div className="w-full h-full border-[20px] border-black/30 relative">
               <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-64 border-2 border-dashed border-white/30 rounded-[50%]" />
            </div>
          </div>

          {/* Status Badge */}
          <div className="absolute top-4 left-4 flex items-center gap-2 bg-green-500/20 backdrop-blur-md border border-green-500/30 px-3 py-1 rounded-full z-10">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
            <span className="text-green-100 text-xs font-bold tracking-wide">LIVE FEED</span>
          </div>

          <div className="absolute bottom-4 left-0 right-0 text-center text-xs text-white/50">
            Ensure your face is centered within the frame
          </div>
        </>
      )}
    </div>
  );
}