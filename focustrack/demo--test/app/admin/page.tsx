'use client';

import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import { 
  Users, Trophy, Activity, ArrowLeft, 
  Monitor, AlertTriangle, Clock, CheckCircle, ShieldAlert 
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

// --- TYPES ---
interface AggregatedUser {
  userId: string;
  totalSessions: number;
  totalDuration: number;
  avgScore: number;
  lastActive: string;
  status: 'active' | 'offline';
  currentSessionId?: number;
}

export default function AdminDashboard() {
  const router = useRouter();
  const [users, setUsers] = useState<AggregatedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ totalUsers: 0, activeNow: 0, globalAvgScore: 0 });

  // --- 1. REAL-TIME DATA ENGINE ---
  useEffect(() => {
    let channel: any;

    const fetchData = async () => {
      try {
        // Fetch ALL sessions from DB
        const { data: rawSessions, error } = await supabase
          .from('sessions')
          .select('*')
          .order('created_at', { ascending: false });

        if (error) throw error;

        // --- 2. AGGREGATE DATA (The "Realistic" Logic) ---
        // Since we don't have a 'users' table access here, we derive users from session logs.
        const userMap = new Map<string, AggregatedUser>();

        rawSessions?.forEach((session: any) => {
          if (!userMap.has(session.user_id)) {
            userMap.set(session.user_id, {
              userId: session.user_id,
              totalSessions: 0,
              totalDuration: 0,
              avgScore: 0,
              lastActive: session.created_at,
              status: 'offline',
            });
          }

          const u = userMap.get(session.user_id)!;
          u.totalSessions += 1;
          u.totalDuration += session.duration || 0;
          
          // Calculate running average for score
          // (Simple approximation for display)
          const currentTotalScore = u.avgScore * (u.totalSessions - 1);
          u.avgScore = Math.round((currentTotalScore + (session.score || 0)) / u.totalSessions);

          // Check if user is currently active
          // (If session status is 'active' AND updated recently)
          if (session.status === 'active') {
             u.status = 'active';
             u.currentSessionId = session.id;
             u.lastActive = new Date().toISOString(); // Now
          }
        });

        const processedUsers = Array.from(userMap.values());
        
        // Sort: Active users first, then by avg score
        processedUsers.sort((a, b) => {
            if (a.status === 'active' && b.status !== 'active') return -1;
            if (a.status !== 'active' && b.status === 'active') return 1;
            return b.avgScore - a.avgScore;
        });

        setUsers(processedUsers);

        // Update Global Stats
        const activeCount = processedUsers.filter(u => u.status === 'active').length;
        const totalScore = processedUsers.reduce((acc, u) => acc + u.avgScore, 0);
        
        setStats({
            totalUsers: processedUsers.length,
            activeNow: activeCount,
            globalAvgScore: processedUsers.length ? Math.round(totalScore / processedUsers.length) : 0
        });

        setLoading(false);

      } catch (err) {
        console.error("Admin Load Error:", err);
      }
    };

    fetchData();

    // --- 3. LIVE SUBSCRIPTION ---
    channel = supabase
      .channel('admin-dashboard')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'sessions' }, () => {
         fetchData(); // Re-run aggregation on any change
      })
      .subscribe();

    return () => {
      if (channel) supabase.removeChannel(channel);
    };
  }, []);

  // Format Helper
  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  };

  return (
    <div className="min-h-screen bg-black text-white p-6 md:p-12 font-sans">
      <div className="max-w-7xl mx-auto space-y-12">
        
        {/* --- HEADER --- */}
        <div className="flex flex-col md:flex-row justify-between items-center gap-6 border-b border-gray-800 pb-8">
            <div>
                <h1 className="text-4xl font-black bg-gradient-to-r from-red-500 to-orange-500 bg-clip-text text-transparent flex items-center gap-3">
                    <ShieldAlert size={40} className="text-red-500" />
                    ADMIN COMMAND
                </h1>
                <p className="text-gray-400 mt-2 font-mono tracking-wide">
                    REAL-TIME PROCTORING & ANALYTICS
                </p>
            </div>
            <div className="flex gap-4">
                <Button variant="outline" onClick={() => router.push('/')} className="border-gray-700 hover:bg-gray-800">
                    <ArrowLeft size={16} className="mr-2" /> Exit Admin
                </Button>
            </div>
        </div>

        {/* --- STATS OVERVIEW --- */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="bg-gray-900/50 border-gray-800 p-6 flex items-center gap-4">
                <div className="p-4 bg-blue-500/10 rounded-full text-blue-500">
                    <Users size={32} />
                </div>
                <div>
                    <p className="text-sm text-gray-500 uppercase font-bold">Total Users</p>
                    <p className="text-3xl font-mono font-bold">{stats.totalUsers}</p>
                </div>
            </Card>
            
            <Card className="bg-gray-900/50 border-gray-800 p-6 flex items-center gap-4">
                <div className={`p-4 rounded-full ${stats.activeNow > 0 ? 'bg-green-500/10 text-green-500 animate-pulse' : 'bg-gray-800 text-gray-600'}`}>
                    <Activity size={32} />
                </div>
                <div>
                    <p className="text-sm text-gray-500 uppercase font-bold">Live Active</p>
                    <p className="text-3xl font-mono font-bold">{stats.activeNow}</p>
                </div>
            </Card>

            <Card className="bg-gray-900/50 border-gray-800 p-6 flex items-center gap-4">
                <div className="p-4 bg-yellow-500/10 rounded-full text-yellow-500">
                    <Trophy size={32} />
                </div>
                <div>
                    <p className="text-sm text-gray-500 uppercase font-bold">Global Avg Score</p>
                    <p className="text-3xl font-mono font-bold">{stats.globalAvgScore}%</p>
                </div>
            </Card>
        </div>

        {/* --- LIVE MONITORING SECTION --- */}
        <section>
            <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
                <Monitor className="text-blue-400" /> Live Monitor
            </h2>
            
            {users.filter(u => u.status === 'active').length === 0 ? (
                <div className="p-12 border border-dashed border-gray-800 rounded-xl text-center bg-gray-900/30">
                    <Monitor size={48} className="mx-auto text-gray-700 mb-4" />
                    <h3 className="text-xl font-bold text-gray-500">No Active Sessions</h3>
                    <p className="text-gray-600">Waiting for users to start a session...</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {users.filter(u => u.status === 'active').map((user, i) => (
                        <Card key={user.userId} className="bg-gray-900 border-green-500/30 p-6 relative overflow-hidden group">
                            <div className="absolute top-0 left-0 w-full h-1 bg-green-500 animate-pulse" />
                            
                            <div className="flex justify-between items-start mb-4">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-blue-600 rounded-full flex items-center justify-center font-bold">
                                        {user.userId.slice(0, 2).toUpperCase()}
                                    </div>
                                    <div>
                                        <p className="font-bold text-white">User {user.userId.slice(0, 6)}...</p>
                                        <p className="text-xs text-green-400 font-mono flex items-center gap-1">
                                            <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                                            ONLINE
                                        </p>
                                    </div>
                                </div>
                                <div className="text-2xl font-mono font-bold text-white">
                                    {user.avgScore}%
                                </div>
                            </div>

                            <div className="space-y-2">
                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-500">Session ID</span>
                                    <span className="font-mono text-gray-300">#{user.currentSessionId}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-500">Total Focus</span>
                                    <span className="font-mono text-gray-300">{formatTime(user.totalDuration)}</span>
                                </div>
                            </div>
                            
                            <Button className="w-full mt-6 bg-red-900/20 hover:bg-red-900/40 text-red-400 border border-red-900/50">
                                Terminate Session
                            </Button>
                        </Card>
                    ))}
                </div>
            )}
        </section>

        {/* --- GLOBAL LEADERBOARD --- */}
        <section>
            <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
                <Trophy className="text-yellow-400" /> Leaderboard
            </h2>
            
            <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
                <table className="w-full text-left">
                    <thead className="bg-gray-950 text-gray-400 uppercase text-xs font-bold">
                        <tr>
                            <th className="p-4">Rank</th>
                            <th className="p-4">User</th>
                            <th className="p-4 text-center">Sessions</th>
                            <th className="p-4 text-center">Total Time</th>
                            <th className="p-4 text-right">Avg Score</th>
                            <th className="p-4 text-right">Status</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-800">
                        {users.map((user, index) => (
                            <tr key={user.userId} className="hover:bg-gray-800/50 transition-colors">
                                <td className="p-4 font-mono text-gray-500">#{index + 1}</td>
                                <td className="p-4 font-medium text-white flex items-center gap-3">
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                                        index === 0 ? 'bg-yellow-500 text-black' : 
                                        index === 1 ? 'bg-gray-400 text-black' :
                                        index === 2 ? 'bg-orange-700 text-white' : 'bg-gray-800 text-gray-400'
                                    }`}>
                                        {user.userId.slice(0, 2).toUpperCase()}
                                    </div>
                                    User {user.userId.slice(0, 8)}
                                </td>
                                <td className="p-4 text-center text-gray-400">{user.totalSessions}</td>
                                <td className="p-4 text-center font-mono text-blue-400">{formatTime(user.totalDuration)}</td>
                                <td className="p-4 text-right">
                                    <span className={`px-2 py-1 rounded font-bold text-xs ${
                                        user.avgScore >= 80 ? 'bg-green-500/10 text-green-400' :
                                        user.avgScore >= 50 ? 'bg-yellow-500/10 text-yellow-400' :
                                        'bg-red-500/10 text-red-400'
                                    }`}>
                                        {user.avgScore}%
                                    </span>
                                </td>
                                <td className="p-4 text-right">
                                    {user.status === 'active' ? (
                                        <span className="text-green-500 text-xs font-bold animate-pulse">● LIVE</span>
                                    ) : (
                                        <span className="text-gray-600 text-xs font-bold">OFFLINE</span>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {users.length === 0 && !loading && (
                    <div className="p-8 text-center text-gray-500">No user data available.</div>
                )}
            </div>
        </section>

      </div>
    </div>
  );
}