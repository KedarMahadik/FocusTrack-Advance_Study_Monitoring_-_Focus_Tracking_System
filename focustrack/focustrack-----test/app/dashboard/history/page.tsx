'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { ArrowLeft, Calendar, Clock, Trophy, Activity, AlertTriangle, CheckCircle } from 'lucide-react';
import { format } from 'date-fns'; // Standard date formatting library

interface SessionRecord {
  id: number;
  created_at: string;
  duration: number; // in seconds
  score: number;
  status: string;
}

export default function HistoryPage() {
  const router = useRouter();
  const [sessions, setSessions] = useState<SessionRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchHistory() {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return router.push('/auth/login');

        const { data, error } = await supabase
          .from('sessions')
          .select('*')
          .eq('user_id', user.id)
          .eq('status', 'completed')
          .order('created_at', { ascending: false });

        if (error) throw error;
        setSessions(data || []);
      } catch (err) {
        console.error("History Error:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchHistory();
  }, [router]);

  // Helper: Format Duration (e.g., "45m 12s")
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
            <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-gray-500">Loading your activity...</p>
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
              const scoreColor = session.score >= 80 ? 'text-green-400' : session.score >= 50 ? 'text-yellow-400' : 'text-red-400';
              const progressColor = session.score >= 80 ? 'bg-green-500' : session.score >= 50 ? 'bg-yellow-500' : 'bg-red-500';

              return (
                <div 
                  key={session.id} 
                  className="group relative bg-gray-900/40 border border-gray-800 hover:border-gray-700 rounded-2xl p-6 transition-all hover:bg-gray-900/60 shadow-lg"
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
                      <div className="text-xs text-gray-500">
                        Session ID: #{session.id}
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
                       <div className="flex items-center gap-2 px-3 py-1 bg-green-500/10 text-green-400 text-xs font-bold rounded-full border border-green-500/20">
                          <CheckCircle size={12} />
                          COMPLETED
                       </div>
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