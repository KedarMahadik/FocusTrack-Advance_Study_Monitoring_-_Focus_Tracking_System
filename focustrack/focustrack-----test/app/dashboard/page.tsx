'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { LogOut, Play, History, TrendingUp, Target } from 'lucide-react';
import { formatTime } from '@/lib/utils';

// Define the Session type locally to ensure safety
interface Session {
  id: number;
  created_at: string;
  score: number;
  duration: number;
  status: string;
  session_goal?: string;
}

export default function Dashboard() {
  const router = useRouter();
  
  // State for Dashboard Data
  const [loadingData, setLoadingData] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [sessions, setSessions] = useState<Session[]>([]);

  // State for "Start Session" Logic
  const [goal, setGoal] = useState('');
  const [startingSession, setStartingSession] = useState(false);

  // 1. Check Auth & Load History on Mount
  useEffect(() => {
    const checkUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push('/auth/login');
        return;
      }
      setUser(user);

      // Fetch past sessions
      const { data } = await supabase
        .from('sessions')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
        
      if (data) setSessions(data as Session[]);
      setLoadingData(false);
    };

    checkUser();
  }, [router]);

  // 2. Logout Handler
  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/auth/login');
  };

  // 3. New "Start Session" Logic (With Goal)
  const startSession = async () => {
    if (!user) return;
    if (!goal.trim()) return alert("Please enter a study goal first!");
    
    setStartingSession(true);

    try {
      console.log("Attempting to create session for user:", user.id);

      // Create session directly in Supabase
      const { data, error } = await supabase
        .from('sessions')
        .insert([{ 
          user_id: user.id, 
          status: 'active',
          session_goal: goal, 
          score: 100 
        }] as any)
        .select()
        .single();

      if (error) {
        console.error("Supabase Insert Error:", error.message);
        throw error;
      }

      if (data) {
        // FIX: Explicitly cast 'data' to 'Session' so TypeScript knows .id exists
        const newSession = data as Session; 
        
        console.log("Session created successfully:", newSession.id);
        router.push(`/session/${newSession.id}`);
      }
    } catch (err: any) {
      console.error('Failed to create session:', err);
      alert(`Could not start session: ${err.message || 'Unknown error'}`);
    } finally {
      setStartingSession(false);
    }
  };

  // Loading Screen
  if (loadingData) {
    return (
      <div className="h-screen bg-black flex items-center justify-center text-white">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white p-6 md:p-12 animate-in fade-in duration-500">
      
      {/* HEADER SECTION */}
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between mb-12 gap-4">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
            Proctor Dashboard
          </h1>
          <p className="text-gray-400 mt-1">Welcome back, {user?.email}</p>
        </div>
        <Button 
          variant="outline" 
          onClick={handleLogout}
          className="flex items-center gap-2 border-gray-700 hover:bg-gray-800"
        >
          <LogOut size={16} /> Sign Out
        </Button>
      </div>

      {/* MAIN ACTIONS GRID */}
      <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
        
        {/* NEW: Goal Input & Start Card */}
        <Card className="md:col-span-2 bg-gradient-to-br from-gray-900 to-gray-800 border-gray-700 p-8 flex flex-col justify-center">
          <h2 className="text-xl font-bold text-white mb-2 flex items-center gap-2">
            <Target className="text-blue-500" /> Start New Session
          </h2>
          <p className="text-gray-400 mb-6 text-sm">
            Define your task for this session. Our AI will track your focus and integrity.
          </p>
          
          <div className="space-y-4">
            <div>
              <label className="text-xs text-gray-500 uppercase font-bold mb-1 block">Session Goal</label>
              <input 
                type="text" 
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                placeholder="e.g. Complete Physics Chapter 4..."
                className="w-full bg-black/50 border border-gray-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-blue-500 outline-none transition-all"
              />
            </div>

            <Button 
              onClick={startSession} 
              disabled={startingSession || !goal.trim()}
              className="w-full h-12 text-lg bg-blue-600 hover:bg-blue-500 shadow-lg shadow-blue-900/50"
            >
              {startingSession ? (
                'Initializing...' 
              ) : (
                <span className="flex items-center gap-2"><Play size={20} className="fill-current" /> Start Proctoring</span>
              )}
            </Button>
          </div>
        </Card>

        {/* STATS CARDS */}
        <div className="space-y-6">
           <Card className="bg-gray-900/50 border-gray-800 p-6">
              <div className="flex items-center gap-4">
                 <div className="p-3 bg-green-500/10 rounded-lg text-green-500">
                    <TrendingUp size={24} />
                 </div>
                 <div>
                    <div className="text-sm text-gray-500 uppercase font-bold">Total Sessions</div>
                    <div className="text-3xl font-bold">{sessions.length}</div>
                 </div>
              </div>
           </Card>

           <Card className="bg-gray-900/50 border-gray-800 p-6">
              <div className="flex items-center gap-4">
                 <div className="p-3 bg-yellow-500/10 rounded-lg text-yellow-500">
                    <History size={24} />
                 </div>
                 <div>
                    <div className="text-sm text-gray-500 uppercase font-bold">Avg. Score</div>
                    <div className="text-3xl font-bold">
                       {sessions.length > 0 
                         ? Math.round(sessions.reduce((acc, s) => acc + s.score, 0) / sessions.length) 
                         : '-'}%
                    </div>
                 </div>
              </div>
           </Card>
        </div>
      </div>

      {/* RECENT HISTORY LIST */}
      <div className="max-w-6xl mx-auto">
        <h3 className="text-xl font-bold mb-6 flex items-center gap-2 text-gray-300">
           <History size={20} /> Recent Activity
        </h3>
        
        <div className="space-y-4">
          {sessions.length === 0 && (
             <div className="text-center py-12 text-gray-600 bg-gray-900/30 rounded-xl border border-dashed border-gray-800">
                No sessions found. Set a goal above to start!
             </div>
          )}

          {sessions.map((session) => (
            <div 
              key={session.id} 
              className="flex flex-col md:flex-row md:items-center justify-between p-4 rounded-xl bg-gray-900/50 border border-gray-800 hover:border-gray-700 transition-colors gap-4"
            >
              <div className="flex items-center gap-4">
                <div className={`w-2 h-12 rounded-full hidden md:block ${
                   session.score >= 80 ? 'bg-green-500' : session.score >= 50 ? 'bg-yellow-500' : 'bg-red-500'
                }`} />
                <div>
                   <div className="font-mono text-xs text-gray-400 mb-1">
                      {new Date(session.created_at).toLocaleDateString()} • {new Date(session.created_at).toLocaleTimeString()}
                   </div>
                   <div className="font-bold text-lg text-white">
                      {session.session_goal || `Session #${session.id}`}
                   </div>
                </div>
              </div>

              <div className="flex items-center justify-between md:justify-end gap-8 md:min-w-[200px]">
                 <div>
                    <div className="text-xs text-gray-500 uppercase">Duration</div>
                    <div className="font-mono text-sm">{formatTime(session.duration)}</div>
                 </div>
                 <div className="text-right">
                    <div className="text-xs text-gray-500 uppercase">Score</div>
                    <div className={`text-xl font-black ${
                       session.score >= 80 ? 'text-green-400' : session.score >= 50 ? 'text-yellow-400' : 'text-red-400'
                    }`}>
                       {session.score}%
                    </div>
                 </div>
              </div>
            </div>
          ))}
        </div>
      </div> 

    </div>
  );
}