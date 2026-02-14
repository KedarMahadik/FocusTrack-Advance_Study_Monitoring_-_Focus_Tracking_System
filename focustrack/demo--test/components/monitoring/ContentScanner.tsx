'use client';

import { useEffect, useRef, useState } from 'react';
import Tesseract from 'tesseract.js';
import { scanTextForDistractions } from '@/lib/analysis-engine';

interface ContentScannerProps {
  stream: MediaStream | null;
  onDistraction: (type: string, details: string) => void;
}

export default function ContentScanner({ stream, onDistraction }: ContentScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isScanning, setIsScanning] = useState(false);

  useEffect(() => {
    if (stream && videoRef.current) {
      videoRef.current.srcObject = stream;
      videoRef.current.play().catch(console.error);
    }
  }, [stream]);

  useEffect(() => {
    if (!stream) return;

    const scanInterval = setInterval(async () => {
      if (isScanning) return;
      setIsScanning(true);

      try {
        const video = videoRef.current;
        const canvas = canvasRef.current;

        if (video && canvas && video.readyState === 4) {
          // 1. Optimize: Downscale to 800px width for speed
          const scale = 800 / video.videoWidth;
          canvas.width = 800;
          canvas.height = video.videoHeight * scale;
          
          const ctx = canvas.getContext('2d');
          if (ctx) {
            // 2. Filter: High Contrast for better reading
            ctx.filter = 'contrast(1.2) grayscale(1)';
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            
            const imageBlob = canvas.toDataURL('image/png');

            // 3. Recognize
            const result = await Tesseract.recognize(imageBlob, 'eng', {
              logger: () => {} // Silence logs
            });
            
            const text = result.data.text;
            const cleanText = text.toLowerCase().replace(/\s+/g, ' ');

            // 4. Force Check (Manual list)
            // Checks for these words even if the AI engine misses them
            const forbiddenApps = ['instagram', 'facebook', 'twitter', 'tiktok', 'reels', 'youtube', 'netflix'];
            const foundApp = forbiddenApps.find(app => cleanText.includes(app));

            // 5. Trigger
            if (foundApp) {
                console.warn("🚨 Content Scanner Flagged:", foundApp);
                onDistraction("FORBIDDEN_APP", `Detected ${foundApp}`);
            } else {
                // Fallback to complex engine
                const analysis = scanTextForDistractions(text);
                if (analysis.found) {
                    onDistraction("FORBIDDEN_CONTENT", `Detected ${analysis.keyword}`);
                }
            }
          }
        }
      } catch (err) {
        console.error("Scanner Error:", err);
      } finally {
        setIsScanning(false);
      }
    }, 4000); // Check every 4 seconds

    return () => clearInterval(scanInterval);
  }, [stream, isScanning, onDistraction]);

  if (!stream) return null;

  return (
    <div className="hidden">
      <video ref={videoRef} muted playsInline />
      <canvas ref={canvasRef} />
    </div>
  );
}