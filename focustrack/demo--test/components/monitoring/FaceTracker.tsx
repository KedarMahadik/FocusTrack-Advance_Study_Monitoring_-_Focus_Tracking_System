'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import Webcam from 'react-webcam';
import { AlertTriangle, CheckCircle, Loader2 } from 'lucide-react';

// NOTE: We do NOT import @mediapipe directly to avoid Webpack crashes.
// We load them via CDN scripts in the useEffect below.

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

  const isMounted = useRef(true);
  const lastAlertTime = useRef<number>(0);

  // --- HELPER: TRIGGER ALERT (Throttled) ---
  const triggerAlert = useCallback((type: string, message: string) => {
    if (!isMounted.current) return;

    setStatus(message);
    
    const now = Date.now();
    if (now - lastAlertTime.current > 2500) {
      onDistraction(type);
      lastAlertTime.current = now;
    }
  }, [onDistraction]);

  useEffect(() => {
    isMounted.current = true;
    let cameraInstance: any = null; // Store Camera instance
    let faceMeshInstance: any = null; // Store FaceMesh instance

    // Helper to load scripts dynamically
    const loadScript = (src: string) => {
      return new Promise<void>((resolve, reject) => {
        if (document.querySelector(`script[src="${src}"]`)) {
          resolve(); // Already loaded
          return;
        }
        const script = document.createElement('script');
        script.src = src;
        script.async = true;
        script.crossOrigin = "anonymous";
        script.onload = () => resolve();
        script.onerror = () => reject(new Error(`Failed to load ${src}`));
        document.body.appendChild(script);
      });
    };

    const loadMediaPipe = async () => {
      if (!isActive) return;

      try {
        // 1. Load BOTH scripts from CDN
        // This fixes "FaceMesh is not a constructor" AND "Camera is not a constructor"
        await Promise.all([
          loadScript("https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/face_mesh.js"),
          loadScript("https://cdn.jsdelivr.net/npm/@mediapipe/camera_utils/camera_utils.js")
        ]);

        // 2. Access Globals attached to window
        // @ts-ignore
        const FaceMeshClass = window.FaceMesh;
        // @ts-ignore
        const CameraClass = window.Camera;

        if (!FaceMeshClass || !CameraClass) {
          throw new Error("MediaPipe classes failed to load from CDN");
        }

        // 3. Initialize FaceMesh
        faceMeshInstance = new FaceMeshClass({
          locateFile: (file: string) => `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`,
        });

        faceMeshInstance.setOptions({
          maxNumFaces: 1,
          refineLandmarks: true,
          minDetectionConfidence: 0.6,
          minTrackingConfidence: 0.6,
        });

        faceMeshInstance.onResults((results: any) => {
          if (!isMounted.current) return;
          setIsLoaded(true);

          const canvas = canvasRef.current;
          const video = webcamRef.current?.video;

          if (!canvas || !video) return;

          // Resize Canvas
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          const ctx = canvas.getContext('2d');
          if (!ctx) return;

          ctx.save();
          ctx.clearRect(0, 0, canvas.width, canvas.height);

          // A. NO FACE
          if (!results.multiFaceLandmarks || results.multiFaceLandmarks.length === 0) {
            triggerAlert("NO_FACE", "❌ No Face Detected");
            ctx.restore();
            return;
          }

          // B. MULTIPLE FACES (Simple check)
          if (results.multiFaceLandmarks.length > 1) {
             triggerAlert("MULTIPLE_FACES", "⚠️ Multiple People");
          }

          // C. TRACKING
          const landmarks = results.multiFaceLandmarks[0];
          
          const nose = landmarks[1];
          const leftCheek = landmarks[234];
          const rightCheek = landmarks[454];

          // Mirror Coordinates for calculation
          const mNoseX = 1 - nose.x;
          const mLeftCheekX = 1 - leftCheek.x;
          const mRightCheekX = 1 - rightCheek.x;

          const distTotal = Math.abs(mLeftCheekX - mRightCheekX);
          const distNose = Math.abs(mNoseX - mRightCheekX);
          const ratio = distNose / distTotal;

          let isFocused = true;

          if (ratio < 0.20) {
            triggerAlert("LOOK_AWAY_RIGHT", "⚠️ Looking Right");
            isFocused = false;
          } else if (ratio > 0.80) {
            triggerAlert("LOOK_AWAY_LEFT", "⚠️ Looking Left");
            isFocused = false;
          } else {
            setStatus("✅ Focused");
          }

          // Draw Green Dots
          if (isFocused) {
            ctx.fillStyle = "#00FF00"; 
            const keyPoints = [1, 33, 263, 61, 291, 199]; 
            for (const i of keyPoints) {
               const point = landmarks[i];
               ctx.beginPath();
               const x = (1 - point.x) * canvas.width; 
               const y = point.y * canvas.height;
               ctx.arc(x, y, 3, 0, 2 * Math.PI);
               ctx.fill();
            }
          }

          ctx.restore();
        });

        // 4. Initialize Camera
        if (webcamRef.current && webcamRef.current.video) {
          cameraInstance = new CameraClass(webcamRef.current.video, {
            onFrame: async () => {
              if (webcamRef.current?.video && faceMeshInstance) {
                await faceMeshInstance.send({ image: webcamRef.current.video });
              }
            },
            width: 640,
            height: 480,
          });
          await cameraInstance.start();
        }

      } catch (err) {
        console.error("FaceTracker Critical Error:", err);
        if (isMounted.current) {
          setError("Failed to load AI Engine. Refresh page.");
        }
      }
    };

    loadMediaPipe();

    // Cleanup
    return () => {
      isMounted.current = false;
      if (cameraInstance) cameraInstance.stop();
      if (faceMeshInstance) faceMeshInstance.close();
      
      // We don't remove scripts to avoid breaking re-mounts
    };
  }, [isActive, triggerAlert]);

  return (
    <div className="relative w-full h-full bg-black rounded-xl overflow-hidden shadow-2xl border border-gray-800">
      {/* 1. Webcam */}
      <Webcam
        ref={webcamRef}
        className="w-full h-full object-cover transform scale-x-[-1]"
        screenshotFormat="image/jpeg"
        videoConstraints={{ facingMode: "user" }}
        onUserMediaError={() => setError("Camera Permission Denied")}
      />

      {/* 2. Canvas Overlay */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full object-cover transform scale-x-[-1] pointer-events-none"
      />
      
      {/* 3. Loading State */}
      {!isLoaded && !error && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-900/90 z-20">
          <Loader2 className="w-10 h-10 text-blue-500 animate-spin mb-3" />
          <p className="text-blue-400 font-mono text-sm">Loading Face Engine...</p>
        </div>
      )}

      {/* 4. Error State */}
      {error && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-900 z-30">
          <AlertTriangle className="w-10 h-10 text-red-500 mb-3" />
          <p className="text-red-400 font-bold">{error}</p>
        </div>
      )}

      {/* 5. Status Badge */}
      <div className={`absolute top-4 left-4 z-40 px-3 py-1.5 rounded-full font-bold text-xs backdrop-blur-md flex items-center gap-2 border ${
        status.includes("Focused") 
          ? "bg-green-500/10 border-green-500/40 text-green-400" 
          : "bg-red-500/10 border-red-500/40 text-red-400"
      }`}>
        {status.includes("Focused") ? <CheckCircle size={14} /> : <AlertTriangle size={14} />}
        {status}
      </div>
    </div>
  );
}