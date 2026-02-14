'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation'; // Added for redirection
import { supabase } from '@/lib/supabase';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { AlertTriangle, Clock, Activity, EyeOff, Monitor, LogOut } from 'lucide-react';
import FaceTracker from './FaceTracker';
import ContentScanner from './ContentScanner'; 

interface ProctorControllerProps {
  initialSessionId: number;
}

export default function ProctorController({ initialSessionId }: ProctorControllerProps) {
  const router = useRouter(); // Initialize Router
  
  const [duration, setDuration] = useState(0);       
  const [distractions, setDistractions] = useState(0); 
  const [status, setStatus] = useState("ACTIVE");    
  
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);
  const [isScreenActive, setIsScreenActive] = useState(false);

  const durationRef = useRef(0);
  const distractionsRef = useRef(0);

  // --- TIMEKEEPER & SYNC ---
  useEffect(() => {
    const timer = setInterval(() => {
      setDuration(p => {
        durationRef.current = p + 1;
        return p + 1;
      });
    }, 1000);

    const syncer = setInterval(async () => {
      const total = Math.max(1, durationRef.current);
      const wasted = distractionsRef.current;
      const score = Math.max(0, Math.round(((total - wasted) / total) * 100));

      try {
        await (supabase as any).from('sessions').update({ 
            duration: durationRef.current,
            distraction_time: distractionsRef.current,
            score: score,
            status: 'active' 
          }).eq('id', initialSessionId);
      } catch(e) { console.error("Sync fail", e); }
    }, 5000);

    return () => { clearInterval(timer); clearInterval(syncer); };
  }, [initialSessionId]);

  // --- SCREEN SHARE ---
  useEffect(() => {
    const startShare = async () => {
      try {
        const stream = await navigator.mediaDevices.getDisplayMedia({
          video: { cursor: "always" } as any, audio: false
        });
        setScreenStream(stream);
        setIsScreenActive(true);
        stream.getVideoTracks()[0].onended = () => {
          setIsScreenActive(false);
          handleDistraction("SCREEN_STOPPED", "User stopped sharing");
        };
      } catch (e) {
        handleDistraction("SCREEN_DENIED", "Permission denied");
      }
    };
    if (!isScreenActive) startShare();
  }, []);

  // --- HANDLE DISTRACTION ---
  const handleDistraction = useCallback(async (type: string, details: string = "") => {
    setStatus(`⚠️ ${type.replace(/_/g, ' ')}`);
    
    // Add 5 seconds penalty
    setDistractions(prev => {
        const newVal = prev + 5;
        distractionsRef.current = newVal;
        return newVal;
    });

    try {
        await (supabase as any).from('distraction_logs').insert({
            session_id: initialSessionId,
            event_type: type,
            details: details
        });
    } catch(e) { console.error(e); }

    setTimeout(() => setStatus("ACTIVE"), 3000);
  }, [initialSessionId]);

  // --- NEW: HANDLE END SESSION ---
  const handleEndSession = async () => {
    // 1. Stop Screen Share Tracks to turn off browser recording indicator
    if (screenStream) {
        screenStream.getTracks().forEach(track => track.stop());
    }

    // 2. Final Sync (Mark as Completed)
    const total = Math.max(1, durationRef.current);
    const wasted = distractionsRef.current;
    const finalScore = Math.max(0, Math.round(((total - wasted) / total) * 100));

    try {
        await (supabase as any).from('sessions').update({ 
            duration: durationRef.current,
            distraction_time: distractionsRef.current,
            score: finalScore,
            status: 'completed' // Mark finished
        }).eq('id', initialSessionId);
        
        // 3. Redirect to Report Card
        router.push(`/session/${initialSessionId}/summary`);

    } catch (e) {
        console.error("End Session Error", e);
        // Force redirect even if DB fails
        router.push(`/session/${initialSessionId}/summary`);
    }
  };

  const liveScore = Math.max(0, Math.round(((duration - distractions) / Math.max(1, duration)) * 100));

  return (
    <div className="relative w-full h-screen flex flex-col bg-black overflow-hidden font-sans">
      
      {/* TOP HEADER */}
      <div className="absolute top-0 left-0 w-full p-4 z-50 flex justify-between items-start pointer-events-none">
        {/* Left: Stats */}
        <div className="flex gap-4 pointer-events-auto">
          <Card className="bg-gray-900/80 backdrop-blur border-gray-700 px-4 py-2 flex items-center gap-3">
             <Clock className="text-blue-400" size={18} />
             <div>
               <div className="text-[10px] text-gray-400 font-bold">DURATION</div>
               <div className="text-xl font-mono font-bold text-white">
                 {new Date(duration * 1000).toISOString().substr(11, 8)}
               </div>
             </div>
          </Card>

          <Card className={`bg-gray-900/80 backdrop-blur border-gray-700 px-4 py-2 flex items-center gap-3 border-b-2 ${liveScore < 50 ? 'border-b-red-500' : 'border-b-green-500'}`}>
             <Activity className={liveScore < 50 ? 'text-red-500' : 'text-green-500'} size={18} />
             <div>
               <div className="text-[10px] text-gray-400 font-bold">SCORE</div>
               <div className={`text-xl font-mono font-bold ${liveScore < 50 ? 'text-red-500' : 'text-green-400'}`}>
                 {liveScore}%
               </div>
             </div>
          </Card>
        </div>

        {/* Right: Exit Button */}
        <div className="pointer-events-auto">
             <Button 
                onClick={handleEndSession}
                variant="danger"
                className="flex items-center gap-2 shadow-lg shadow-red-900/20"
             >
                <LogOut size={18} />
                End Session
             </Button>
        </div>
      </div>

      {/* CENTER STATUS */}
      {status !== "ACTIVE" && (
           <div className="absolute top-20 left-1/2 transform -translate-x-1/2 z-50 px-6 py-2 bg-red-600/90 backdrop-blur rounded-full text-white font-bold animate-pulse shadow-lg flex items-center gap-2">
             <AlertTriangle size={20} />
             {status}
           </div>
      )}

      {/* BOTTOM CENTER: PENALTY COUNTER (Safe Position) */}
      <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 z-50 pointer-events-auto">
        <Card className="bg-red-950/90 backdrop-blur border-red-500/30 px-8 py-3 flex items-center gap-4 shadow-2xl rounded-2xl">
            <div className="p-2 bg-red-500/20 rounded-full">
                <EyeOff className="text-red-500" size={24} />
            </div>
            <div className="flex flex-col items-start">
              <div className="text-[10px] text-red-300 uppercase font-bold tracking-widest">Penalized Time</div>
              <div className="text-3xl font-mono font-bold text-white">
                {distractions}s
              </div>
            </div>
        </Card>
      </div>

      {/* MAIN GRID */}
      <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-6 p-6 mt-20 pb-24">
        {/* Face Cam */}
        <div className="relative rounded-2xl overflow-hidden bg-gray-900 border border-gray-800 shadow-2xl">
           <FaceTracker isActive={true} onDistraction={handleDistraction} />
        </div>

        {/* Screen Share */}
        <div className="relative rounded-2xl overflow-hidden bg-gray-900 border border-gray-800 shadow-2xl flex items-center justify-center">
           {isScreenActive && screenStream ? (
             <>
               <video 
                 autoPlay playsInline muted 
                 ref={(v) => { if (v) v.srcObject = screenStream; }}
                 className="w-full h-full object-contain"
               />
               <ContentScanner stream={screenStream} onDistraction={handleDistraction} />
             </>
           ) : (
             <div className="text-center text-gray-500">
                <Monitor className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>Waiting for Screen Share...</p>
             </div>
           )}
        </div>
      </div>
    </div>
  );
}