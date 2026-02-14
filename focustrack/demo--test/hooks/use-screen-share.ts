import { useState, useCallback } from 'react';

export const useScreenShare = () => {
  // 1. Store the raw video stream (needed for OCR)
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);
  
  // 2. Status flags
  const [isScreenShared, setIsScreenShared] = useState(false);
  const [screenError, setScreenError] = useState<string | null>(null);

  // Function to STOP sharing
  const stopScreenShare = useCallback(() => {
    if (screenStream) {
      // Stop all video tracks (turns off the recording light)
      screenStream.getTracks().forEach(track => track.stop());
      setScreenStream(null);
      setIsScreenShared(false);
    }
  }, [screenStream]);

  // Function to START sharing
  const startScreenShare = useCallback(async () => {
    try {
      // This triggers the browser popup asking "Which screen?"
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: false // We don't need system audio
      });

      setScreenStream(stream);
      setIsScreenShared(true);
      setScreenError(null);

      // Listener: If user clicks the native "Stop Sharing" button in Chrome/Edge
      stream.getVideoTracks()[0].onended = () => {
        stopScreenShare();
      };

    } catch (err) {
      console.error("Screen Share Error:", err);
      setScreenError("Permission denied or cancelled.");
      setIsScreenShared(false);
    }
  }, [stopScreenShare]);

  return {
    screenStream,
    isScreenShared,
    screenError,
    startScreenShare,
    stopScreenShare
  };
};