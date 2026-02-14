'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import Webcam from 'react-webcam';
import { Camera } from '@mediapipe/camera_utils';
import { AlertTriangle, CheckCircle, Loader2, Users } from 'lucide-react';

interface FaceTrackerProps {
  onDistraction: (type: string) => void;
  isActive: boolean;
}

export default function FaceTracker({ onDistraction, isActive }: FaceTrackerProps) {
  const webcamRef = useRef<Webcam>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState("Initializing AI...");
  const [isLoaded, setIsLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Throttle Reference: Prevent spamming alerts
  const lastAlertTime = useRef<number>(0);

  // --- HELPER: TRIGGER ALERT (Throttled) ---
  const triggerAlert = useCallback((type: string, message: string) => {
    setStatus(message);
    
    const now = Date.now();
    // Only fire callback once every 2.5 seconds to avoid log flooding
    if (now - lastAlertTime.current > 2500) {
      onDistraction(type);
      lastAlertTime.current = now;
    }
  }, [onDistraction]);

  useEffect(() => {
    let camera: Camera | null = null;
    let faceMesh: any = null;

    const loadMediaPipe = async () => {
      if (!isActive) return;

      try {
        // 1. Dynamic Import to prevent Server-Side Rendering (SSR) Crashes
        const { FaceMesh } = await import('@mediapipe/face_mesh');

        faceMesh = new FaceMesh({
          locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`,
        });

        faceMesh.setOptions({
          maxNumFaces: 2, // Check for 2 faces to detect "Help from a friend"
          refineLandmarks: true,
          minDetectionConfidence: 0.6,
          minTrackingConfidence: 0.6,
        });

        faceMesh.onResults((results: any) => {
          setIsLoaded(true);
          const canvas = canvasRef.current;
          const video = webcamRef.current?.video;

          if (!canvas || !video) return;

          // Resize Canvas to match Video
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          const ctx = canvas.getContext('2d');
          if (!ctx) return;

          // Clear Previous Frame
          ctx.save();
          ctx.clearRect(0, 0, canvas.width, canvas.height);

          // --- DETECTION LOGIC ---
          
          // Case 1: No Face Detected
          if (!results.multiFaceLandmarks || results.multiFaceLandmarks.length === 0) {
            triggerAlert("NO_FACE", "❌ No Face Detected");
            ctx.restore();
            return;
          }

          // Case 2: Multiple Faces Detected
          if (results.multiFaceLandmarks.length > 1) {
            triggerAlert("MULTIPLE_FACES", "⚠️ Multiple People Detected");
            // Draw red boxes around all faces
             // (Simplified visual feedback for multiple faces could go here)
          }

          // Case 3: Face Analysis (Focus Tracking)
          const landmarks = results.multiFaceLandmarks[0];

          // Key Points for "Looking Away" Calculation
          const nose = landmarks[1];       // Nose Tip
          const leftCheek = landmarks[234]; // Left ear/cheek
          const rightCheek = landmarks[454];// Right ear/cheek

          // Calculate Ratio: 0.5 is Center. < 0.2 is Right, > 0.8 is Left.
          const distTotal = Math.abs(leftCheek.x - rightCheek.x);
          const distNose = Math.abs(nose.x - rightCheek.x);
          const ratio = distNose / distTotal;

          let isFocused = true;

          if (ratio < 0.25) {
            triggerAlert("LOOK_AWAY_RIGHT", "⚠️ Looking Away (Right)");
            isFocused = false;
          } else if (ratio > 0.75) {
            triggerAlert("LOOK_AWAY_LEFT", "⚠️ Looking Away (Left)");
            isFocused = false;
          } else {
            setStatus("✅ Focused");
          }

          // --- VISUAL FEEDBACK (Green Dots) ---
          if (isFocused) {
            ctx.fillStyle = "#00FF00"; 
            // Draw T-Zone Only (Optimized)
            const keyPoints = [1, 33, 263, 61, 291, 199]; 
            
            for (const i of keyPoints) {
               const point = landmarks[i];
               ctx.beginPath();
               // Mirror X for self-view
               const x = (1 - point.x) * canvas.width; 
               const y = point.y * canvas.height;
               ctx.arc(x, y, 3, 0, 2 * Math.PI);
               ctx.fill();
            }
          }

          ctx.restore();
        });

        // Start Camera
        if (webcamRef.current && webcamRef.current.video) {
          camera = new Camera(webcamRef.current.video, {
            onFrame: async () => {
              if (webcamRef.current?.video && faceMesh) {
                await faceMesh.send({ image: webcamRef.current.video });
              }
            },
            width: 640,
            height: 480,
          });
          await camera.start();
        }

      } catch (err) {
        console.error("FaceTracker Error:", err);
        setError("AI Model Failed to Load");
      }
    };

    loadMediaPipe();

    // Cleanup
    return () => {
      if (camera) camera.stop();
      if (faceMesh) faceMesh.close();
    };
  }, [isActive, triggerAlert]);

  return (
    <div className="relative w-full h-full bg-black rounded-xl overflow-hidden shadow-2xl border border-gray-800">
      {/* 1. Webcam Feed */}
      <Webcam
        ref={webcamRef}
        className="w-full h-full object-cover transform scale-x-[-1]"
        screenshotFormat="image/jpeg"
        videoConstraints={{
          facingMode: "user",
          width: 640,
          height: 480
        }}
        onUserMediaError={() => setError("Camera Permission Denied")}
      />

      {/* 2. Visual Overlay (Canvas) */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full object-cover transform scale-x-[-1] pointer-events-none"
      />

      {/* 3. Loading State */}
      {!isLoaded && !error && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-900/90 z-20">
          <Loader2 className="w-10 h-10 text-blue-500 animate-spin mb-3" />
          <p className="text-blue-400 font-mono text-sm">Initializing Face AI...</p>
        </div>
      )}

      {/* 4. Error State */}
      {error && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-900 z-30">
          <AlertTriangle className="w-10 h-10 text-red-500 mb-3" />
          <p className="text-red-400 font-bold">{error}</p>
          <p className="text-gray-500 text-xs mt-2">Check camera permissions</p>
        </div>
      )}

      {/* 5. Status Badge */}
      <div className={`absolute top-4 left-4 z-40 px-3 py-1.5 rounded-full font-bold text-xs backdrop-blur-md transition-all duration-300 flex items-center gap-2 border ${
        status.includes("Focused") 
          ? "bg-green-500/10 border-green-500/40 text-green-400" 
          : "bg-red-500/10 border-red-500/40 text-red-400 animate-pulse"
      }`}>
        {status.includes("Focused") ? <CheckCircle size={14} /> : <AlertTriangle size={14} />}
        {status}
      </div>
    </div>
  );
}