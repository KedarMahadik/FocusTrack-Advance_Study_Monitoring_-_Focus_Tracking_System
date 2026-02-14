'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { 
  LogOut, Play, TrendingUp, Clock, Calendar, 
  Zap, Award, ArrowRight, Target, Sparkles, MoreHorizontal, 
  Users, Copy, Share2 
} from 'lucide-react';
import { format, subDays, isSameDay, parseISO, getHours } from 'date-fns';

// --- TYPES ---
interface Session {
  id: number;
  created_at: string;
  score: number;
  duration: number;
  status: string;
  session_goal?: string;
  distraction_time?: number;
}

interface DashboardStats {
  totalSessions: number;
  totalDuration: number;
  totalDistraction: number;
  avgScore: number;
  peakHour: string;
}

interface DailyActivity {
  date: string; // "Mon", "Tue"
  duration: number; // seconds
}

export default function Dashboard() {
  const router = useRouter();
  
  // --- STATE: USER & DATA ---
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [stats, setStats] = useState<DashboardStats>({
    totalSessions: 0, totalDuration: 0, totalDistraction: 0, avgScore: 0, peakHour: "N/A"
  });
  const [weeklyActivity, setWeeklyActivity] = useState<DailyActivity[]>([]);

  // --- STATE: SESSION CONTROLS ---
  const [mode, setMode] = useState<'personal' | 'create_group' | 'join_group'>('personal');
  const [goal, setGoal] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [generatedCode, setGeneratedCode] = useState('');
  const [startingSession, setStartingSession] = useState(false);

  // 1. DATA LOADING & ANALYTICS ENGINE
  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return router.push('/auth/login');
        setUser(user);

        // Fetch ALL sessions for analytics
        const { data: sessions, error } = await supabase
          .from('sessions')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: true });

        if (error) throw error;
        
        const validSessions = (sessions as Session[]) || [];

        // --- CALCULATE STATS ---
        if (validSessions.length > 0) {
            const totalSess = validSessions.length;
            const totalDur = validSessions.reduce((acc, s) => acc + (s.duration || 0), 0);
            const totalDist = validSessions.reduce((acc, s) => acc + (s.distraction_time || 0), 0);
            const avgSc = Math.round(validSessions.reduce((acc, s) => acc + (s.score || 0), 0) / totalSess);

            const hourCounts: Record<number, number> = {};
            validSessions.forEach(s => {
                const hour = getHours(parseISO(s.created_at));
                hourCounts[hour] = (hourCounts[hour] || 0) + 1;
            });
            const bestHour = Object.keys(hourCounts).reduce((a, b) => hourCounts[parseInt(a)] > hourCounts[parseInt(b)] ? a : b, "12");
            const peakTime = format(new Date().setHours(parseInt(bestHour), 0), 'h a');

            const last7Days = Array.from({ length: 7 }).map((_, i) => subDays(new Date(), 6 - i));
            const activityMap = last7Days.map(date => {
                const daySessions = validSessions.filter(s => isSameDay(parseISO(s.created_at), date));
                const dayDuration = daySessions.reduce((acc, s) => acc + (s.duration || 0), 0);
                return { date: format(date, 'EEE'), duration: dayDuration };
            });

            setStats({
                totalSessions: totalSess, totalDuration: totalDur, totalDistraction: totalDist, avgScore: avgSc, peakHour: peakTime
            });
            setWeeklyActivity(activityMap);
        }
      } catch (err) {
        console.error("Dashboard Load Error:", err);
      } finally {
        setLoading(false);
      }
    };
    loadDashboard();
  }, [router]);

  // --- LOGIC: GENERATE CODE ---
  const generateRoomCode = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let result = '';
    for (let i = 0; i < 6; i++) result += chars.charAt(Math.floor(Math.random() * chars.length));
    setGeneratedCode(result);
  };

  const handleModeSwitch = (newMode: 'personal' | 'create_group' | 'join_group') => {
    setMode(newMode);
    if (newMode === 'create_group') generateRoomCode();
  };

  // --- LOGIC: START SESSION (HANDLES ALL MODES) ---
  const handleStart = async () => {
    if (!user) return;
    if (!goal.trim()) return alert("Please enter a study goal first!");
    
    setStartingSession(true);

    try {
        let groupId = null;
        let isHost = false;

        // A. CREATE GROUP
        if (mode === 'create_group') {
            // FIX: Added 'as any' to bypass TypeScript table check
            const { data: room, error: roomError } = await (supabase
                .from('group_rooms') as any) 
                .insert([{ code: generatedCode, host_id: user.id, status: 'active' }])
                .select()
                .single();
            
            if (roomError) throw roomError;
            
            // FIX: Cast room to 'any' to access 'id' safely
            const roomData = room as any;
            groupId = roomData.id;
            isHost = true;
        }

        // B. JOIN GROUP
        if (mode === 'join_group') {
            if (!joinCode || joinCode.length !== 6) throw new Error("Invalid Room Code");
            
            // FIX: Added 'as any' for select and result
            const { data: room, error: findError } = await (supabase
                .from('group_rooms') as any)
                .select('id, status')
                .eq('code', joinCode.toUpperCase())
                .single();

            if (findError || !room) throw new Error("Room not found");
            
            // FIX: Cast room to 'any' to access 'status' and 'id'
            const roomData = room as any;
            if (roomData.status !== 'active') throw new Error("This session has ended");
            groupId = roomData.id;
        }

        // C. CREATE SESSION
        // FIX: Added 'as any' to .insert payload to allow group_id and is_host
        const { data: session, error: sessionError } = await supabase
            .from('sessions')
            .insert([{ 
                user_id: user.id, 
                user_email: user.email,
                status: 'active', 
                session_goal: goal, 
                score: 100,
                group_id: groupId,
                is_host: isHost
            }] as any)
            .select().single();

        if (sessionError) throw sessionError;

        // FIX: Cast session to 'any' so we can access group_id freely
        const sessionData = session as any;

        // D. REDIRECT
        if (mode === 'personal') {
            router.push(`/session/${sessionData.id}`);
        } else {
            router.push(`/session/group/${sessionData.group_id}?sessionId=${sessionData.id}`);
        }

    } catch (err: any) {
        alert(err.message);
    } finally {
        setStartingSession(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/auth/login');
  };

  const formatHours = (sec: number) => `${(sec / 3600).toFixed(1)}h`;

  if (loading) return <div className="h-screen bg-black flex items-center justify-center text-white"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div></div>;

  return (
    <div className="min-h-screen bg-black text-white p-6 md:p-12 animate-in fade-in duration-500 font-sans">
      
      {/* HEADER */}
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between mb-8 gap-4">
        <div className="flex items-center gap-4">
           <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center text-white font-bold text-xl shadow-lg shadow-purple-900/20">
              {user?.email?.charAt(0).toUpperCase()}
           </div>
           <div>
              <h1 className="text-2xl font-bold text-white">Focus Command</h1>
              <p className="text-gray-400 text-sm">Overview for {user?.email}</p>
           </div>
        </div>
        <div className="flex gap-3">
            <Button variant="outline" onClick={() => router.push('/dashboard/history')} className="border-gray-700 bg-gray-900/50 hover:bg-gray-800 text-xs uppercase tracking-widest font-bold">
                History Logs
            </Button>
            <Button variant="ghost" onClick={handleLogout} className="text-red-400 hover:bg-red-950/30 border border-transparent hover:border-red-900/30">
                <LogOut size={18} />
            </Button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* 1. NEW: MODE SELECTOR & START GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* SIDEBAR SELECTOR */}
            <div className="lg:col-span-3 flex flex-col gap-3">
                <div 
                    onClick={() => setMode('personal')}
                    className={`p-4 rounded-xl border cursor-pointer transition-all flex items-center gap-3 ${
                        mode === 'personal' 
                        ? 'bg-blue-600 border-blue-400 shadow-[0_0_20px_rgba(37,99,235,0.3)]' 
                        : 'bg-gray-900/50 border-gray-800 hover:bg-gray-800'
                    }`}
                >
                    <Target size={20} className="text-white"/>
                    <div className="hidden lg:block">
                        <h3 className="font-bold text-white text-sm">Personal Focus</h3>
                        <p className="text-[10px] text-white/70">Solo deep work</p>
                    </div>
                </div>

                <div 
                    onClick={() => handleModeSwitch('create_group')}
                    className={`p-4 rounded-xl border cursor-pointer transition-all flex items-center gap-3 ${
                        mode === 'create_group' 
                        ? 'bg-purple-600 border-purple-400 shadow-[0_0_20px_rgba(147,51,234,0.3)]' 
                        : 'bg-gray-900/50 border-gray-800 hover:bg-gray-800'
                    }`}
                >
                    <Sparkles size={20} className="text-white"/>
                    <div className="hidden lg:block">
                        <h3 className="font-bold text-white text-sm">Create Group</h3>
                        <p className="text-[10px] text-white/70">Host a room</p>
                    </div>
                </div>

                <div 
                    onClick={() => setMode('join_group')}
                    className={`p-4 rounded-xl border cursor-pointer transition-all flex items-center gap-3 ${
                        mode === 'join_group' 
                        ? 'bg-green-600 border-green-400 shadow-[0_0_20px_rgba(22,163,74,0.3)]' 
                        : 'bg-gray-900/50 border-gray-800 hover:bg-gray-800'
                    }`}
                >
                    <Users size={20} className="text-white"/>
                    <div className="hidden lg:block">
                        <h3 className="font-bold text-white text-sm">Join Group</h3>
                        <p className="text-[10px] text-white/70">Enter code</p>
                    </div>
                </div>
            </div>

            {/* ACTION AREA */}
            <div className="lg:col-span-9 relative group">
                 {/* Glow Effect based on Mode */}
                 <div className={`absolute -inset-0.5 bg-gradient-to-r rounded-2xl opacity-30 group-hover:opacity-50 blur transition duration-500 ${
                     mode === 'personal' ? 'from-blue-600 to-cyan-600' : 
                     mode === 'create_group' ? 'from-purple-600 to-pink-600' : 'from-green-600 to-emerald-600'
                 }`}></div>
                
                <Card className="relative bg-black border-gray-800 p-8 flex flex-col justify-center h-full">
                    <div className="flex items-center gap-2 mb-4">
                        <span className="flex h-2 w-2 relative">
                            <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                                mode === 'personal' ? 'bg-blue-400' : mode === 'create_group' ? 'bg-purple-400' : 'bg-green-400'
                            }`}></span>
                            <span className={`relative inline-flex rounded-full h-2 w-2 ${
                                mode === 'personal' ? 'bg-blue-500' : mode === 'create_group' ? 'bg-purple-500' : 'bg-green-500'
                            }`}></span>
                        </span>
                        <h2 className="text-sm font-bold tracking-widest uppercase text-gray-400">
                            {mode === 'personal' ? 'Solo Mode' : mode === 'create_group' ? 'Hosting Mode' : 'Guest Mode'}
                        </h2>
                    </div>

                    <h3 className="text-2xl font-bold text-white mb-6">
                        {mode === 'personal' && 'Initialize Personal Session'}
                        {mode === 'create_group' && 'Launch New Study Room'}
                        {mode === 'join_group' && 'Join Existing Squad'}
                    </h3>

                    <div className="flex flex-col md:flex-row gap-6 items-end">
                        <div className="flex-1 w-full space-y-4">
                            {/* GOAL INPUT */}
                            <div>
                                <label className="text-xs text-gray-500 uppercase font-bold mb-1">Session Objective</label>
                                <input 
                                    type="text" 
                                    value={goal}
                                    onChange={(e) => setGoal(e.target.value)}
                                    placeholder="What's the target? (e.g. 'Complete Chapter 4')"
                                    className="w-full bg-gray-900/80 border border-gray-700 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-blue-500 outline-none transition-all placeholder:text-gray-600 font-medium"
                                />
                            </div>

                            {/* JOIN CODE INPUT */}
                            {mode === 'join_group' && (
                                <div className="animate-in fade-in slide-in-from-top-2">
                                     <label className="text-xs text-gray-500 uppercase font-bold mb-1">Room Code</label>
                                     <input 
                                        value={joinCode}
                                        onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                                        placeholder="XJ922M"
                                        maxLength={6}
                                        className="w-full bg-black border border-green-800 rounded-xl px-4 py-3 text-green-400 font-mono text-xl tracking-widest focus:border-green-500 outline-none uppercase"
                                    />
                                </div>
                            )}

                             {/* GENERATED CODE DISPLAY */}
                             {mode === 'create_group' && (
                                <div className="bg-purple-900/20 border border-purple-500/30 rounded-xl p-3 flex items-center justify-between animate-in fade-in slide-in-from-top-2">
                                    <div>
                                        <p className="text-[10px] text-purple-300 font-bold uppercase">Room Code</p>
                                        <p className="text-xl font-mono font-bold text-white tracking-widest">{generatedCode}</p>
                                    </div>
                                    <div className="flex gap-2">
                                        <Button variant="secondary" onClick={() => navigator.clipboard.writeText(generatedCode)} className="h-8 w-8 p-0 rounded">
                                            <Copy size={14} />
                                        </Button>
                                        <Button className="h-8 bg-green-600 hover:bg-green-500 text-white gap-2 px-3 rounded text-xs"
                                            onClick={() => window.open(`https://wa.me/?text=Join%20FocusTrack!%20Code:%20${generatedCode}`, '_blank')}
                                        >
                                            <Share2 size={14} /> WhatsApp
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* START BUTTON */}
                        <Button 
                            onClick={handleStart} 
                            disabled={startingSession || !goal.trim()}
                            className={`w-full md:w-auto h-14 px-10 text-lg rounded-xl font-bold tracking-wide transition-all active:scale-95 ${
                                mode === 'personal' ? 'bg-blue-600 hover:bg-blue-500 shadow-blue-900/30' : 
                                mode === 'create_group' ? 'bg-purple-600 hover:bg-purple-500 shadow-purple-900/30' : 
                                'bg-green-600 hover:bg-green-500 shadow-green-900/30'
                            }`}
                        >
                            {startingSession ? (
                                <span className="flex items-center gap-2 animate-pulse"><Sparkles size={20} /> Loading...</span>
                            ) : (
                                <span className="flex items-center gap-2">
                                    <Play size={20} className="fill-current" /> 
                                    {mode === 'create_group' ? 'Launch Room' : mode === 'join_group' ? 'Join Now' : 'Start Focus'}
                                </span>
                            )}
                        </Button>
                    </div>
                </Card>
            </div>
        </div>

        {/* 2. KPI METRICS (PRESERVED) */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-gray-900/40 border border-gray-800 p-5 rounded-xl hover:bg-gray-900/60 transition-colors group">
                <div className="flex justify-between items-start mb-4">
                    <div className="p-2 bg-blue-500/10 rounded-lg text-blue-400 group-hover:scale-110 transition-transform"><Clock size={20} /></div>
                </div>
                <div>
                    <p className="text-3xl font-mono font-bold text-white mb-1">{formatHours(stats.totalDuration)}</p>
                    <p className="text-xs text-gray-500 uppercase font-bold tracking-wider">Total Focus Time</p>
                </div>
            </div>
            <div className="bg-gray-900/40 border border-gray-800 p-5 rounded-xl hover:bg-gray-900/60 transition-colors group">
                <div className="flex justify-between items-start mb-4">
                    <div className={`p-2 rounded-lg group-hover:scale-110 transition-transform ${stats.avgScore >= 80 ? 'bg-green-500/10 text-green-400' : 'bg-yellow-500/10 text-yellow-400'}`}><Award size={20} /></div>
                    <span className={`text-xs font-bold px-2 py-0.5 rounded ${stats.avgScore >= 80 ? 'bg-green-900/30 text-green-400' : 'bg-yellow-900/30 text-yellow-400'}`}>
                        {stats.avgScore >= 80 ? 'Excellent' : 'Average'}
                    </span>
                </div>
                <div>
                    <p className="text-3xl font-mono font-bold text-white mb-1">{stats.avgScore}%</p>
                    <p className="text-xs text-gray-500 uppercase font-bold tracking-wider">Efficiency Score</p>
                </div>
            </div>
            <div className="bg-gray-900/40 border border-gray-800 p-5 rounded-xl hover:bg-gray-900/60 transition-colors group">
                <div className="flex justify-between items-start mb-4">
                    <div className="p-2 bg-purple-500/10 rounded-lg text-purple-400 group-hover:scale-110 transition-transform"><TrendingUp size={20} /></div>
                </div>
                <div>
                    <p className="text-3xl font-mono font-bold text-white mb-1">{stats.totalSessions}</p>
                    <p className="text-xs text-gray-500 uppercase font-bold tracking-wider">Total Sessions</p>
                </div>
            </div>
            <div className="bg-gray-900/40 border border-gray-800 p-5 rounded-xl hover:bg-gray-900/60 transition-colors group">
                <div className="flex justify-between items-start mb-4">
                    <div className="p-2 bg-orange-500/10 rounded-lg text-orange-400 group-hover:scale-110 transition-transform"><Zap size={20} /></div>
                </div>
                <div>
                    <p className="text-3xl font-mono font-bold text-white mb-1">{stats.peakHour}</p>
                    <p className="text-xs text-gray-500 uppercase font-bold tracking-wider">Peak Productivity</p>
                </div>
            </div>
        </div>

        {/* 3. ANALYTICS DEEP DIVE (PRESERVED) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-gray-900/30 border border-gray-800 rounded-2xl p-6">
                <div className="flex justify-between items-center mb-8">
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                        <Calendar className="text-gray-500" size={18} /> Activity Trend
                    </h3>
                </div>
                <div className="h-56 flex items-end justify-between gap-3">
                    {weeklyActivity.map((day, i) => {
                        const maxVal = Math.max(...weeklyActivity.map(d => d.duration), 1);
                        const heightPct = Math.max((day.duration / maxVal) * 100, 4);
                        return (
                            <div key={i} className="flex-1 flex flex-col items-center gap-3 group cursor-default">
                                <div className="w-full bg-gray-800/30 rounded-t-sm h-full flex items-end relative">
                                    <div 
                                        className="w-full bg-gradient-to-t from-blue-900 to-blue-500 opacity-80 group-hover:opacity-100 transition-all duration-500 rounded-t-sm relative"
                                        style={{ height: `${heightPct}%` }}
                                    ></div>
                                </div>
                                <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">{day.date}</span>
                            </div>
                        );
                    })}
                </div>
            </div>

            <div className="bg-gray-900/30 border border-gray-800 rounded-2xl p-6 flex flex-col items-center justify-center relative overflow-hidden">
                <div className="absolute top-0 right-0 p-4 opacity-5"><Award size={100} /></div>
                <h3 className="text-lg font-bold text-white mb-6 self-start">Focus Quality</h3>
                <div className="relative w-52 h-52 group">
                    <div className="absolute inset-0 rounded-full bg-blue-500/20 blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-700"></div>
                    <div className="absolute inset-0 rounded-full transition-all duration-1000" style={{ background: `conic-gradient(${stats.avgScore >= 80 ? '#3b82f6' : stats.avgScore >= 50 ? '#eab308' : '#ef4444'} ${stats.avgScore}%, #111827 0)` }} />
                    <div className="absolute inset-3 bg-gray-950 rounded-full flex flex-col items-center justify-center z-10 border border-gray-800">
                        <span className="text-5xl font-black text-white tracking-tighter">{stats.avgScore}%</span>
                        <span className="text-[10px] text-gray-500 uppercase font-bold mt-1 tracking-widest">Efficiency</span>
                    </div>
                </div>
                <div className="w-full mt-8 space-y-3">
                    <div className="flex justify-between text-sm border-b border-gray-800 pb-2 border-dashed">
                        <span className="text-gray-400">Productive</span>
                        <span className="font-mono text-white">{formatHours(Math.max(0, stats.totalDuration - stats.totalDistraction))}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                        <span className="text-gray-400">Penalized</span>
                        <span className="font-mono text-gray-500">{formatHours(stats.totalDistraction)}</span>
                    </div>
                </div>
            </div>
        </div>

        {/* 4. FOOTER LINK (PRESERVED) */}
        <div onClick={() => router.push('/dashboard/history')} className="w-full bg-gradient-to-r from-gray-900 to-black border border-gray-800 p-8 rounded-2xl flex justify-between items-center group cursor-pointer hover:border-blue-900/50 transition-all shadow-lg">
            <div className="flex items-center gap-6">
                <div className="h-12 w-12 bg-gray-800 rounded-full flex items-center justify-center text-gray-400 group-hover:bg-blue-600 group-hover:text-white transition-colors"><Calendar size={24} /></div>
                <div>
                    <h3 className="text-lg font-bold text-white group-hover:text-blue-400 transition-colors">Access Full Archives</h3>
                    <p className="text-gray-500 text-sm">Review detailed logs and session data.</p>
                </div>
            </div>
            <ArrowRight size={24} className="text-gray-600 group-hover:text-white transition-colors" />
        </div>

      </div>
    </div>
  );
}