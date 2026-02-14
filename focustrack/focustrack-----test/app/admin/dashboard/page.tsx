'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Card } from '@/components/ui/Card';
import { useRouter } from 'next/navigation';

// 1. Define the interfaces for your data
interface Profile {
  email: string;
  is_admin: boolean; // Explicitly define this boolean
}

interface SessionData {
  id: number;
  created_at: string;
  status: string;
  score: number;
  duration: number;
  distraction_time: number;
  session_goal: string;
  profiles: {
    email: string;
    full_name: string;
  };
}

export default function AdminDashboard() {
  // Initialize state with the correct type
  const [sessions, setSessions] = useState<SessionData[]>([]);
  const router = useRouter();

  useEffect(() => {
    // 2. Security Check: Are you an admin?
    const checkAdmin = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return router.push('/auth/login');

      // Fetch the user's profile to check admin status
      const { data } = await supabase
        .from('profiles')
        .select('is_admin')
        .eq('id', user.id)
        .single();
      
      // FIX: Cast the result to your interface so TypeScript knows 'is_admin' exists
      const profile = data as { is_admin: boolean } | null;

      if (!profile?.is_admin) {
        alert("Access Denied: Admins Only.");
        router.push('/dashboard');
      }
    };

    checkAdmin();

    // 3. Fetch All User Data (Live Poll every 5s)
    const fetchAll = async () => {
      // Note: We join with profiles to get email/name
      const { data } = await supabase
        .from('sessions')
        .select(`
          *,
          profiles:user_id (email, full_name)
        `)
        .order('created_at', { ascending: false })
        .limit(20);
      
      if (data) {
        // Cast the data to the correct type to avoid errors mapping over it
        setSessions(data as unknown as SessionData[]);
      }
    };

    fetchAll();
    const interval = setInterval(fetchAll, 5000); // Live updates
    return () => clearInterval(interval);
  }, [router]);

  return (
    <div className="min-h-screen bg-black text-white p-8">
      <h1 className="text-3xl font-bold mb-8 text-red-500">Admin Overwatch</h1>
      
      <div className="grid gap-4">
        {sessions.map((session) => (
          <Card key={session.id} className="p-4 bg-gray-900 border-gray-800 flex justify-between items-center">
            <div>
              <div className="font-bold text-lg">{session.profiles?.email}</div>
              <div className="text-sm text-gray-400">Goal: {session.session_goal || "No Goal Set"}</div>
              <div className="text-xs text-gray-500">ID: {session.id} • Status: {session.status}</div>
            </div>

            <div className="flex gap-8 text-right">
              <div>
                <div className="text-xs text-gray-500 uppercase">Duration</div>
                <div className="font-mono text-xl">{Math.floor(session.duration / 60)}m {session.duration % 60}s</div>
              </div>
              <div>
                <div className="text-xs text-gray-500 uppercase">Distracted</div>
                <div className="font-mono text-xl text-red-400">{session.distraction_time}s</div>
              </div>
              <div>
                <div className="text-xs text-gray-500 uppercase">Score</div>
                <div className={`font-mono text-3xl font-bold ${session.score < 50 ? 'text-red-500' : 'text-green-500'}`}>
                  {session.score}%
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}