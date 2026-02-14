'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import ProctorController from '@/components/monitoring/ProctorController';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Users, Trophy, LogOut, Crown } from 'lucide-react';

interface Participant {
  user_email: string;
  score: number;
  status: string;
  is_host: boolean;
}

export default function GroupSessionPage() {
  const { id: groupId } = useParams(); // The Group Room ID
  const searchParams = useSearchParams();
  const sessionId = searchParams.get('sessionId'); // My Personal Session ID
  const router = useRouter();

  const [participants, setParticipants] = useState<Participant[]>([]);
  const [roomCode, setRoomCode] = useState('');

  // 1. Fetch Room Info & Subscribe to Changes
  useEffect(() => {
    if (!groupId) return;

    // A. Get Room Code
    const getRoomDetails = async () => {
        // FIX: Cast supabase chain to 'any' to avoid 'code does not exist on type never'
        const { data } = await (supabase
            .from('group_rooms') as any)
            .select('code')
            .eq('id', groupId)
            .single();
            
        // FIX: Cast data to 'any' to safely access .code
        if (data) setRoomCode((data as any).code);
    };
    getRoomDetails();

    // B. Initial Fetch of Participants
    const fetchParticipants = async () => {
        const { data } = await supabase
            .from('sessions')
            .select('user_email, score, status, is_host')
            .eq('group_id', groupId)
            .eq('status', 'active')
            .order('score', { ascending: false });
        
        // FIX: Cast data to Participant[] to satisfy state type
        if (data) setParticipants(data as unknown as Participant[]);
    };
    fetchParticipants();

    // C. REAL-TIME SUBSCRIPTION (Live Leaderboard)
    const channel = supabase
        .channel(`room-${groupId}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'sessions', filter: `group_id=eq.${groupId}` }, () => {
            fetchParticipants(); // Reload list whenever any score updates
        })
        .subscribe();

    return () => {
        supabase.removeChannel(channel);
    };
  }, [groupId]);

  // 2. Handle Exit
  const handleExit = async () => {
     if (!sessionId) return;

     // Mark my session as completed
     // FIX: Cast to 'any' to allow updating 'status' without strict schema check
     await (supabase.from('sessions') as any)
        .update({ status: 'completed' })
        .eq('id', sessionId);
        
     // --- CHANGE: Redirect to Summary Page instead of Dashboard ---
     router.push(`/session/${sessionId}/summary`);
  };

  return (
    <div className="min-h-screen bg-black flex flex-col md:flex-row overflow-hidden">
        
        {/* --- LEFT: PROCTORING ENGINE (Your Personal View) --- */}
        <div className="flex-1 relative h-screen">
             {/* We reuse the existing ProctorController but inside this layout */}
             {sessionId && (
                 <ProctorController initialSessionId={parseInt(sessionId as string)} />
             )}
             
             {/* Overlay for Exit Button (Overrides ProctorController's default) */}
             <div className="absolute top-4 right-4 z-[60]">
                 <Button onClick={handleExit} className="bg-red-600 hover:bg-red-700 text-white shadow-lg">
                    <LogOut size={16} className="mr-2" /> End Session
                 </Button>
             </div>
        </div>

        {/* --- RIGHT: GROUP SIDEBAR (The "Zoom" View) --- */}
        <div className="w-full md:w-80 bg-gray-900 border-l border-gray-800 p-6 flex flex-col h-[30vh] md:h-screen z-50 overflow-y-auto shadow-2xl">
            
            {/* Room Header */}
            <div className="mb-6 pb-6 border-b border-gray-800">
                <div className="flex items-center gap-2 mb-2">
                    <Users className="text-purple-400" size={20} />
                    <h2 className="text-white font-bold">Group Room</h2>
                </div>
                <div className="bg-black rounded-lg p-3 border border-gray-800 text-center">
                    <p className="text-xs text-gray-500 uppercase font-bold">Room Code</p>
                    <p className="text-2xl font-mono text-white tracking-widest font-bold">{roomCode}</p>
                </div>
            </div>

            {/* Leaderboard */}
            <div className="flex-1">
                <h3 className="text-gray-400 text-xs font-bold uppercase mb-4 flex items-center gap-2">
                    <Trophy size={14} className="text-yellow-500" /> Live Leaderboard
                </h3>

                <div className="space-y-3">
                    {participants.map((p, i) => (
                        <div key={i} className="bg-black/50 p-3 rounded-lg border border-gray-800 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                {/* Avatar */}
                                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white ${
                                    i === 0 ? 'bg-yellow-500' : 'bg-gray-700'
                                }`}>
                                    {p.user_email?.charAt(0).toUpperCase()}
                                </div>
                                
                                <div>
                                    <p className="text-xs font-bold text-white w-24 truncate">
                                        {p.user_email?.split('@')[0]}
                                        {p.is_host && <Crown size={10} className="inline ml-1 text-yellow-500" />}
                                    </p>
                                    <p className="text-[10px] text-green-400 font-mono">
                                        {p.status === 'active' ? '● Focusing' : '○ Idle'}
                                    </p>
                                </div>
                            </div>
                            
                            <div className={`text-lg font-mono font-bold ${
                                p.score >= 80 ? 'text-green-400' : 'text-red-400'
                            }`}>
                                {p.score}%
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Footer */}
            <div className="mt-auto pt-6 text-center">
                <p className="text-[10px] text-gray-600">
                    FocusTrack Group Sync v1.0
                </p>
            </div>
        </div>

    </div>
  );
}