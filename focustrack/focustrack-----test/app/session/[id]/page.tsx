'use client'; // <--- THIS IS THE CRITICAL MISSING LINE

import React, { use } from 'react';
import { useRouter } from 'next/navigation';
import { XCircle } from 'lucide-react';
import ProctorController from '@/components/monitoring/ProctorController';

export default function SessionPage({ params }: { params: Promise<{ id: string }> }) {
  // Unwrap the params promise (Required in Next.js 15+)
  const { id } = use(params);
  const router = useRouter();

  return (
    <div className="min-h-screen bg-black relative overflow-hidden">
      
      {/* EXIT BUTTON (Top Right) */}
      <button 
        onClick={() => router.push('/dashboard')}
        className="absolute top-6 right-6 z-50 flex items-center gap-2 bg-red-600/90 hover:bg-red-600 text-white px-5 py-2.5 rounded-full font-bold shadow-lg shadow-red-900/20 transition-all hover:scale-105 backdrop-blur-sm"
      >
        <XCircle size={20} /> Exit Session
      </button>

      {/* AI Controller (Passes the session ID to the proctoring logic) */}
      <ProctorController initialSessionId={parseInt(id)} />
    </div>
  );
}