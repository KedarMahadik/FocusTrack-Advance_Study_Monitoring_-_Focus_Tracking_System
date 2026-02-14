'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { AlertTriangle, Clock, Activity, EyeOff, Monitor } from 'lucide-react';

// Components
import FaceTracker from './FaceTracker';
import ContentScanner from './ContentScanner'; 

interface ProctorControllerProps {
  initialSessionId: number;
}

export default function ProctorController({ initialSessionId }: ProctorControllerProps) {
  // --- STATE: STATISTICS ---
  const [duration, setDuration] = useState(0);         // Total Seconds Active
  const [distractions, setDistractions] = useState(0); // Total Seconds Penalized
  const [status, setStatus] = useState("ACTIVE");      // UI Alert Text
  
  // --- STATE: HARDWARE ---
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);
  const [isScreenActive, setIsScreenActive] = useState(false);

  // --- REFS (For Interval Access) ---
  const durationRef = useRef(0);
  const distractionsRef = useRef(0);

  // ------------------------------------------------------------------
  // 1. TIMEKEEPER ENGINE (The Heartbeat)
  // ------------------------------------------------------------------
  useEffect(() => {
    // A. The Clock (Ticks every second)
    const timer = setInterval(() => {
      setDuration(prev => {
        const newVal = prev + 1;
        durationRef.current = newVal;
        return newVal;
      });
    }, 1000);

    // B. The Cloud Syncer (Saves to DB every 5 seconds)
    const syncer = setInterval(async () => {
      const totalTime = Math.max(1, durationRef.current);
      const wastedTime = distractionsRef.current;
      
      // Formula: Score % = (Productive Time / Total Time) * 100
      const rawScore = Math.round(((totalTime - wastedTime) / totalTime) * 100);
      const finalScore = Math.max(0, rawScore); 

      // FIX: Cast supabase to 'any' to completely disable strict type checking
      // This solves the "parameter of type never" error permanently.
      await (supabase as any)
        .from('sessions')
        .update({ 
          duration: durationRef.current,
          distraction_time: distractionsRef.current,
          score: finalScore,
          status: 'active' 
        })
        .eq('id', initialSessionId);
    }, 5000);

    return () => {
      clearInterval(timer);
      clearInterval(syncer);
    };
  }, [initialSessionId]);

  // ------------------------------------------------------------------
  // 2. HARDWARE MANAGER (Screen Share)
  // ------------------------------------------------------------------
  useEffect(() => {
    const startScreenShare = async () => {
      try {
        // Request Screen Share immediately
        const stream = await navigator.mediaDevices.getDisplayMedia({
          video: { cursor: "always" } as any,
          audio: false
        });

        setScreenStream(stream);
        setIsScreenActive(true);

        // Handle User stopping share via browser UI
        stream.getVideoTracks()[0].onended = () => {
          setIsScreenActive(false);
          handleDistraction("SCREEN_SHARE_STOPPED", "User stopped screen sharing manually");
        };
      } catch (err) {
        console.error("Screen Share Error:", err);
        handleDistraction("SCREEN_PERMISSION_DENIED", "User refused screen share");
      }
    };

    if (!isScreenActive) {
      startScreenShare();
    }

    return () => {
      // Cleanup tracks on unmount
      if (screenStream) {
        screenStream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  // ------------------------------------------------------------------
  // 3. UNIFIED DISTRACTION HANDLER (Face + Screen)
  // ------------------------------------------------------------------
  const handleDistraction = async (type: string, details: string = "") => {
    // Update UI Status
    setStatus(`⚠️ ${type.replace(/_/g, ' ')}`);
    
    // PENALTY LOGIC:
    // A distraction event adds a flat 5-second penalty to the "distraction counter"
    setDistractions(prev => {
      const newVal = prev + 5; 
      distractionsRef.current = newVal;
      return newVal;
    });

    // LOG TO DATABASE
    // FIX: Cast supabase to 'any' here as well
    await (supabase as any).from('distraction_logs').insert({
      session_id: initialSessionId,
      event_type: type,
      details: details || `Detected ${type}`
    });

    // Reset UI Status after 3 seconds
    setTimeout(() => setStatus("ACTIVE"), 3000);
  };

  // ------------------------------------------------------------------
  // 4. CALCULATE LIVE SCORE (For UI Display)
  // ------------------------------------------------------------------
  const liveScore = Math.max(0, Math.round(((duration - distractions) / Math.max(1, duration)) * 100));

  return (
    <div className="relative w-full h-screen flex flex-col bg-black overflow-hidden">
      
      {/* --- HUD (Heads Up Display) --- */}
      <div className="absolute top-0 left-0 w-full p-4 z-50 flex justify-between items-start bg-gradient-to-b from-black/90 to-transparent pointer-events-none">
        
        {/* LEFT: Stats */}
        <div className="flex gap-4 pointer-events-auto">
          <Card className="bg-gray-900/80 backdrop-blur border-gray-700 px-4 py-2 flex items-center gap-3">
             <Clock className="text-blue-400" size={18} />
             <div>
               <div className="text-[10px] text-gray-400 uppercase font-bold">Duration</div>
               <div className="text-xl font-mono font-bold text-white">
                 {new Date(duration * 1000).toISOString().substr(11, 8)}
               </div>
             </div>
          </Card>

          <Card className={`bg-gray-900/80 backdrop-blur border-gray-700 px-4 py-2 flex items-center gap-3 border-b-2 ${liveScore < 50 ? 'border-b-red-500' : 'border-b-green-500'}`}>
             <Activity className={liveScore < 50 ? 'text-red-500' : 'text-green-500'} size={18} />
             <div>
               <div className="text-[10px] text-gray-400 uppercase font-bold">Focus Score</div>
               <div className={`text-xl font-mono font-bold ${liveScore < 50 ? 'text-red-500' : 'text-green-400'}`}>
                 {liveScore}%
               </div>
             </div>
          </Card>
        </div>

        {/* CENTER: Status Alert (Only shows when penalized) */}
        {status !== "ACTIVE" && (
           <div className="px-6 py-2 bg-red-600/90 backdrop-blur rounded-full text-white font-bold animate-pulse shadow-[0_0_30px_rgba(220,38,38,0.6)] flex items-center gap-2">
             <AlertTriangle size={20} />
             {status}
           </div>
        )}

        {/* RIGHT: Distraction Counter */}
        <Card className="bg-red-900/20 backdrop-blur border-red-900/30 px-4 py-2 flex items-center gap-3 pointer-events-auto">
           <EyeOff className="text-red-400" size={18} />
           <div>
             <div className="text-[10px] text-red-300 uppercase font-bold">Penalized Time</div>
             <div className="text-xl font-mono font-bold text-red-400">
               {distractions}s
             </div>
           </div>
        </Card>
      </div>

      {/* --- MAIN MONITORING GRID --- */}
      <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4 p-4 mt-20">
        
        {/* 1. WEBCAM FEED (Face Tracking) */}
        <div className="relative rounded-2xl overflow-hidden bg-gray-900 border border-gray-800 shadow-2xl">
           <FaceTracker 
              isActive={true} 
              onDistraction={(type) => handleDistraction(type)} 
           />
           <div className="absolute top-4 left-4 bg-black/60 backdrop-blur px-2 py-1 rounded text-[10px] font-mono text-white/70 border border-white/10">
              CAM_FEED :: ACTIVE
           </div>
        </div>

        {/* 2. SCREEN FEED (Content Analysis) */}
        <div className="relative rounded-2xl overflow-hidden bg-gray-900 border border-gray-800 shadow-2xl flex items-center justify-center">
           {isScreenActive && screenStream ? (
             <>
               {/* Visual Preview */}
               <video 
                 autoPlay 
                 playsInline 
                 muted 
                 ref={(video) => { if (video) video.srcObject = screenStream; }}
                 className="w-full h-full object-contain"
               />
               
               {/* Hidden AI Scanner */}
               <ContentScanner 
                 stream={screenStream} 
                 onDistraction={(type, details) => handleDistraction(type, details)}
               />
               
               <div className="absolute top-4 left-4 bg-black/60 backdrop-blur px-2 py-1 rounded text-[10px] font-mono text-white/70 border border-white/10">
                  SCREEN_FEED :: ACTIVE
               </div>
             </>
           ) : (
             <div className="text-center p-6">
                <Monitor className="w-16 h-16 text-gray-700 mx-auto mb-4" />
                <h3 className="text-xl font-bold text-gray-500">Screen Share Paused</h3>
                <p className="text-gray-600 mb-4">Screen monitoring is required for this session.</p>
                <Button onClick={() => window.location.reload()} variant="outline">
                   Enable Screen Share
                </Button>
             </div>
           )}
        </div>
      </div>

    </div>
  );
}