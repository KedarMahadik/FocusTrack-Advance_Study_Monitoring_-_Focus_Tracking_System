'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { ArrowLeft, Calendar, Clock, Trophy, Activity, AlertTriangle, CheckCircle, Loader2 } from 'lucide-react';
import { format } from 'date-fns';

interface SessionRecord {
  id: number;
  created_at: string;
  duration: number; // in seconds
  score: number;
  status: string;
  distraction_time?: number; // Added optional field just in case
}

export default function HistoryPage() {
  const router = useRouter();
  const [sessions, setSessions] = useState<SessionRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let channel: any;

    async function setupRealtimeHistory() {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return router.push('/auth/login');

        // 1. Define Fetch Function (Reusable)
        const fetchSessions = async () => {
            const { data, error } = await supabase
            .from('sessions')
            .select('*')
            .eq('user_id', user.id)
            // Removed .eq('status', 'completed') so you see ACTIVE sessions too!
            .order('created_at', { ascending: false });

            if (error) throw error;
            setSessions(data || []);
            setLoading(false);
        };

        // 2. Initial Fetch
        await fetchSessions();

        // 3. Set up Real-time Subscription
        // This listens for ANY change to the 'sessions' table
        channel = supabase
          .channel('realtime-history')
          .on('postgres_changes', { event: '*', schema: 'public', table: 'sessions' }, (payload) => {
             // If a session is added or updated, refresh the list immediately
             fetchSessions();
          })
          .subscribe();

      } catch (err) {
        console.error("History Error:", err);
        setLoading(false);
      }
    }

    setupRealtimeHistory();

    // Cleanup subscription on unmount
    return () => {
      if (channel) supabase.removeChannel(channel);
    };
  }, [router]);

  // Helper: Format Duration
  const formatDuration = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}m ${s}s`;
  };

  return (
    <div className="min-h-screen bg-black text-white p-6 md:p-12 animate-in fade-in duration-500">
      <div className="max-w-6xl mx-auto">
        
        {/* HEADER SECTION */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4">
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
              Session History
            </h1>
            <p className="text-gray-400 mt-1">A detailed log of your proctored exams and study sessions.</p>
          </div>
          
          <Button onClick={() => router.push('/dashboard')} variant="secondary" className="flex items-center gap-2">
            <ArrowLeft size={16} /> Back to Dashboard
          </Button>
        </div>

        {/* LOADING STATE */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 space-y-4">
            <Loader2 className="w-10 h-10 text-blue-500 animate-spin" />
            <p className="text-gray-500">Syncing live records...</p>
          </div>
        ) : sessions.length === 0 ? (
          
          // EMPTY STATE
          <div className="text-center py-20 bg-gray-900/50 rounded-2xl border border-gray-800 border-dashed">
            <div className="w-16 h-16 bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-500">
              <Calendar size={32} />
            </div>
            <h3 className="text-xl font-bold text-white mb-2">No Sessions Yet</h3>
            <p className="text-gray-400 mb-6 max-w-md mx-auto">
              You haven't completed any proctored sessions. Start a new session to track your focus and integrity.
            </p>
            <Button onClick={() => router.push('/dashboard')}>Start New Session</Button>
          </div>

        ) : (
          
          // DATA GRID
          <div className="grid gap-6">
            {sessions.map((session) => {
              const dateObj = new Date(session.created_at);
              // Dynamic Colors based on Score
              const scoreColor = session.score >= 80 ? 'text-green-400' : session.score >= 50 ? 'text-yellow-400' : 'text-red-400';
              const progressColor = session.score >= 80 ? 'bg-green-500' : session.score >= 50 ? 'bg-yellow-500' : 'bg-red-500';
              
              // Dynamic Status Styling
              const isActive = session.status === 'active';

              return (
                <div 
                  key={session.id} 
                  className={`group relative border rounded-2xl p-6 transition-all shadow-lg ${
                    isActive 
                      ? 'bg-blue-900/20 border-blue-500/50 hover:bg-blue-900/30' 
                      : 'bg-gray-900/40 border-gray-800 hover:border-gray-700 hover:bg-gray-900/60'
                  }`}
                >
                  <div className="grid md:grid-cols-4 gap-6 items-center">
                    
                    {/* 1. DATE & TIME BLOCK */}
                    <div className="md:col-span-1 space-y-1">
                      <div className="flex items-center gap-2 text-gray-400 text-sm font-medium uppercase tracking-wider">
                         <Calendar size={14} />
                         {format(dateObj, 'EEE, MMM d, yyyy')}
                      </div>
                      <div className="text-2xl font-bold text-white font-mono">
                        {format(dateObj, 'h:mm a')}
                      </div>
                      <div className="text-xs text-gray-500 font-mono">
                        ID: #{session.id.toString().padStart(4, '0')}
                      </div>
                    </div>

                    {/* 2. DURATION BLOCK */}
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-400">
                        <Clock size={20} />
                      </div>
                      <div>
                        <div className="text-xs text-gray-400 uppercase font-bold">Duration</div>
                        <div className="text-lg font-medium text-white">{formatDuration(session.duration)}</div>
                      </div>
                    </div>

                    {/* 3. SCORE BLOCK */}
                    <div className="flex items-center gap-4">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                        session.score >= 80 ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'
                      }`}>
                        {session.score >= 80 ? <Trophy size={20} /> : <AlertTriangle size={20} />}
                      </div>
                      <div className="flex-1">
                        <div className="flex justify-between items-end mb-1">
                          <span className="text-xs text-gray-400 uppercase font-bold">Focus Score</span>
                          <span className={`text-lg font-bold ${scoreColor}`}>{session.score}%</span>
                        </div>
                        {/* Progress Bar */}
                        <div className="h-2 w-full bg-gray-800 rounded-full overflow-hidden">
                          <div 
                            className={`h-full ${progressColor} transition-all duration-1000`} 
                            style={{ width: `${session.score}%` }} 
                          />
                        </div>
                      </div>
                    </div>

                    {/* 4. STATUS & ACTIONS */}
                    <div className="flex justify-end items-center">
                        {isActive ? (
                            <div className="flex items-center gap-2 px-3 py-1 bg-blue-500/10 text-blue-400 text-xs font-bold rounded-full border border-blue-500/20 animate-pulse">
                                <Activity size={12} />
                                LIVE ACTIVE
                            </div>
                        ) : (
                            <div className="flex items-center gap-2 px-3 py-1 bg-green-500/10 text-green-400 text-xs font-bold rounded-full border border-green-500/20">
                                <CheckCircle size={12} />
                                COMPLETED
                            </div>
                        )}
                    </div>

                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}