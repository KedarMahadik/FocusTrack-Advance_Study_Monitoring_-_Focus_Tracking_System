'use client';

import { useEffect, useRef, useState } from 'react';
import Tesseract from 'tesseract.js';
import { scanTextForDistractions } from '@/lib/analysis-engine';

interface ContentScannerProps {
  stream: MediaStream | null; // The screen share stream
  onDistraction: (type: string, details: string) => void;
}

export default function ContentScanner({ stream, onDistraction }: ContentScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isScanning, setIsScanning] = useState(false);

  // 1. Attach the Screen Stream to a hidden Video Element
  // We need to play the video so the canvas can "see" the current frame.
  useEffect(() => {
    if (stream && videoRef.current) {
      videoRef.current.srcObject = stream;
      videoRef.current.play().catch(e => console.error("Video play error:", e));
    }
  }, [stream]);

  // 2. The OCR Loop (Runs every 5 seconds)
  useEffect(() => {
    if (!stream) return;

    const scanInterval = setInterval(async () => {
      // Prevent overlapping scans if Tesseract is slow
      if (isScanning) return; 
      
      setIsScanning(true);

      try {
        const video = videoRef.current;
        const canvas = canvasRef.current;

        if (video && canvas && video.readyState === 4) { // 4 = HAVE_ENOUGH_DATA
          // A. Draw current video frame to canvas
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          const ctx = canvas.getContext('2d');
          
          if (ctx) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            
            // B. Convert to image data
            const imageBlob = canvas.toDataURL('image/png');

            // C. Run OCR (Read Text)
            // 'eng' is English. This returns an object with 'text'.
            const { data: { text } } = await Tesseract.recognize(imageBlob, 'eng', {
              // logger: m => console.log(m) // Uncomment to see progress in console
            });

            // D. Analyze Text
            const analysis = scanTextForDistractions(text);

            if (analysis.found && analysis.keyword) {
              console.warn("🚫 Forbidden Content Found:", analysis.keyword);
              onDistraction('FORBIDDEN_CONTENT', `Detected word: ${analysis.keyword}`);
            }
          }
        }
      } catch (err) {
        console.error("OCR Scan Error:", err);
      } finally {
        setIsScanning(false);
      }

    }, 5000); // 5000ms = 5 Seconds

    return () => clearInterval(scanInterval);
  }, [stream, isScanning, onDistraction]);

  // If no stream, render nothing
  if (!stream) return null;

  return (
    <div className="hidden">
      {/* These elements are hidden from the user but required for 
         the code to "watch" the video and capture frames.
      */}
      <video ref={videoRef} muted playsInline />
      <canvas ref={canvasRef} />
    </div>
  );
}