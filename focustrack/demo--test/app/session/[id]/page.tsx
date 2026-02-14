'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import ProctorController from '@/components/monitoring/ProctorController';
import { Button } from '@/components/ui/Button';
import { LogOut, Loader2 } from 'lucide-react';

export default function PersonalSessionPage() {
  // FIX: Cast params to ensure we treat 'id' as a string
  const params = useParams();
  const id = params?.id as string;
  
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [isValidSession, setIsValidSession] = useState(false);

  useEffect(() => {
    const validateSession = async () => {
      if (!id) return;

      try {
        // 1. Check if session exists and is active
        // FIX: Added (supabase.from(...) as any) to solve Line 34 error
        const { data, error } = await (supabase
          .from('sessions') as any)
          .select('status')
          .eq('id', id)
          .single();

        if (error || !data) {
          console.error("Session not found");
          router.push('/dashboard');
          return;
        }

        // FIX: Cast data to 'any' to safely access 'status'
        if ((data as any).status === 'completed') {
           router.push(`/session/${id}/summary`);
           return;
        }

        setIsValidSession(true);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    validateSession();
  }, [id, router]);

  // --- EXIT LOGIC ---
  const handleExit = async () => {
      if (!id) return;

      // 1. Update DB status
      // FIX: Added (supabase.from(...) as any) to solve Line 56 & 57 errors
      await (supabase
        .from('sessions') as any)
        .update({ status: 'completed' })
        .eq('id', id);

      // 2. REDIRECT TO SUMMARY
      router.push(`/session/${id}/summary`);
  };

  if (loading) {
    return (
      <div className="h-screen bg-black flex flex-col items-center justify-center text-white space-y-4">
        <Loader2 className="w-10 h-10 text-blue-500 animate-spin" />
        <p className="text-gray-400 font-mono animate-pulse">Initializing Neural Link...</p>
      </div>
    );
  }

  if (!isValidSession) return null;

  return (
    <div className="relative min-h-screen bg-black overflow-hidden">
      
      {/* 1. PROCTORING ENGINE */}
      <ProctorController initialSessionId={Number(id)} />

      {/* 2. OVERLAY EXIT BUTTON (Top Right) */}
      <div className="absolute top-4 right-4 z-[100]">
        <Button 
          onClick={handleExit} 
          className="bg-red-600/90 hover:bg-red-500 text-white shadow-[0_0_20px_rgba(220,38,38,0.4)] border border-red-500/50 backdrop-blur-md transition-all active:scale-95"
        >
          <LogOut size={18} className="mr-2" /> End Session
        </Button>
      </div>

    </div>
  );
}