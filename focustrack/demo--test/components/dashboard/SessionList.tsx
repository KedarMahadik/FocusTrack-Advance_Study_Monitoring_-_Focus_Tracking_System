'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Card } from '@/components/ui/Card';
import { formatTime, formatDate } from '@/lib/utils';
import { ArrowRight, Calendar, Clock, Trophy } from 'lucide-react';

interface Session {
  id: number;
  created_at: string;
  duration: number;
  score: number;
  status: string;
}

export default function SessionList() {
  const router = useRouter();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchRecentSessions() {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        // Fetch only the last 5 completed sessions
        const { data } = await supabase
          .from('sessions')
          .select('*')
          .eq('user_id', user.id)
          .eq('status', 'completed')
          .order('created_at', { ascending: false })
          .limit(5);

        if (data) setSessions(data);
      } catch (err) {
        console.error("Failed to load sessions", err);
      } finally {
        setLoading(false);
      }
    }
    fetchRecentSessions();
  }, []);

  if (loading) {
    return <Card className="h-64 flex items-center justify-center text-gray-500">Loading recent activity...</Card>;
  }

  return (
    <Card className="w-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-bold text-white">Recent Sessions</h3>
          <p className="text-sm text-gray-400">Your latest performance reports</p>
        </div>
        <button 
          onClick={() => router.push('/dashboard/history')}
          className="text-sm text-blue-400 hover:text-blue-300 flex items-center gap-1 transition-colors"
        >
          View All <ArrowRight size={14} />
        </button>
      </div>

      {/* List / Table */}
      <div className="space-y-4">
        {sessions.length === 0 ? (
          <div className="text-center py-8 text-gray-500 bg-gray-900/50 rounded-lg border border-gray-800 border-dashed">
            No sessions recorded yet.
          </div>
        ) : (
          sessions.map((session) => (
            <div 
              key={session.id} 
              className="flex items-center justify-between p-4 rounded-xl bg-gray-900/50 border border-gray-800 hover:bg-gray-800 hover:border-gray-700 transition-all group"
            >
              {/* Left: Date & Time */}
              <div className="flex items-center gap-4">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                   session.score >= 50 ? 'bg-blue-500/10 text-blue-400' : 'bg-red-500/10 text-red-400'
                }`}>
                  <Calendar size={18} />
                </div>
                <div>
                  <p className="text-sm font-medium text-white">{formatDate(session.created_at)}</p>
                  <div className="flex items-center gap-2 text-xs text-gray-500">
                    <Clock size={12} />
                    <span>{formatTime(session.duration)}</span>
                  </div>
                </div>
              </div>

              {/* Right: Score */}
              <div className="text-right">
                <div className={`text-lg font-bold font-mono ${
                  session.score >= 80 ? "text-green-400" : 
                  session.score >= 50 ? "text-yellow-400" : 
                  "text-red-400"
                }`}>
                  {session.score}%
                </div>
                <p className="text-[10px] uppercase tracking-wider text-gray-500">Score</p>
              </div>
            </div>
          ))
        )}
      </div>
    </Card>
  );
}