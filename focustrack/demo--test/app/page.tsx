'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { Eye, Brain, Activity, ShieldAlert } from 'lucide-react';

export default function LandingPage() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-black text-white flex flex-col">
      
      {/* HERO SECTION */}
      <main className="flex-1 flex flex-col items-center pt-24 md:pt-32 px-6 text-center relative overflow-hidden">
        
        {/* Background Glow Effect */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[500px] bg-blue-900/20 rounded-[100%] blur-3xl -z-10 pointer-events-none" />

        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-950/50 border border-blue-800/50 text-blue-300 text-xs font-medium mb-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
          </span>
          AI Proctoring Engine v1.0
        </div>

        {/* Main Headline */}
        <h1 className="text-5xl md:text-7xl font-bold tracking-tight max-w-4xl mb-6 leading-tight">
          Integrity powered by <br />
          <span className="bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
            Artificial Intelligence
          </span>
        </h1>
        
        <p className="text-lg md:text-xl text-gray-400 max-w-2xl mb-10 leading-relaxed">
          The automated proctoring platform that uses computer vision to track attention, 
          detect forbidden content, and ensure exam integrity—without a human in the loop.
        </p>

        {/* CTA Buttons */}
        <div className="flex flex-col md:flex-row gap-4 w-full md:w-auto mb-16">
          <Link href="/auth/login">
            <Button className="h-14 px-8 text-lg w-full md:w-auto rounded-full shadow-lg shadow-blue-900/25">
              Start Proctoring Session
            </Button>
          </Link>
          <a 
            href="https://github.com" 
            target="_blank" 
            rel="noreferrer"
            className="h-14 px-8 rounded-full border border-gray-700 hover:bg-gray-800 flex items-center justify-center text-gray-300 font-medium transition-colors"
          >
            View on GitHub
          </a>
        </div>

        {/* --- NEW: ADMIN ACCESS PORTAL --- */}
        <div className="w-full max-w-md animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-200">
          <div className="relative group">
            <div className="absolute -inset-0.5 bg-gradient-to-r from-red-600 to-orange-600 rounded-2xl opacity-20 group-hover:opacity-40 transition duration-500 blur"></div>
            <div className="relative bg-gray-950 border border-gray-800 rounded-2xl p-6 flex items-center justify-between hover:border-red-900/50 transition-colors">
               <div className="flex items-center gap-4">
                  <div className="bg-red-900/20 p-3 rounded-full text-red-500">
                      <ShieldAlert size={24} />
                  </div>
                  <div className="text-left">
                      <h3 className="text-white font-bold text-sm uppercase tracking-wider">Admin Portal</h3>
                      <p className="text-gray-500 text-xs">Monitor live sessions & logs</p>
                  </div>
               </div>
               <Button 
                 onClick={() => router.push('/admin')}
                 variant="ghost" 
                 className="text-red-400 hover:text-red-300 hover:bg-red-950/50 border border-red-900/30"
               >
                 Open Dashboard
               </Button>
            </div>
          </div>
        </div>

        {/* FEATURE GRID */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-32 max-w-6xl w-full text-left pb-20">
          
          {/* Feature 1: Face Tracking */}
          <div className="p-8 rounded-3xl bg-gray-900/40 border border-gray-800 hover:border-gray-700 transition-all hover:bg-gray-900/60 group">
            <div className="w-12 h-12 bg-blue-500/10 rounded-2xl flex items-center justify-center text-blue-400 mb-6 group-hover:scale-110 transition-transform">
              <Eye size={24} />
            </div>
            <h3 className="text-xl font-bold mb-3 text-white">Gaze Tracking</h3>
            <p className="text-gray-400 leading-relaxed">
              Our MediaPipe integration tracks head pose and eye movement in real-time to detect when a candidate looks away from the screen.
            </p>
          </div>
          
          {/* Feature 2: Content Scanner */}
          <div className="p-8 rounded-3xl bg-gray-900/40 border border-gray-800 hover:border-gray-700 transition-all hover:bg-gray-900/60 group">
            <div className="w-12 h-12 bg-purple-500/10 rounded-2xl flex items-center justify-center text-purple-400 mb-6 group-hover:scale-110 transition-transform">
              <Brain size={24} />
            </div>
            <h3 className="text-xl font-bold mb-3 text-white">Content Analysis</h3>
            <p className="text-gray-400 leading-relaxed">
              Built-in OCR (Optical Character Recognition) scans the screen every 5 seconds to detect blacklisted keywords like "ChatGPT" or "Netflix".
            </p>
          </div>

          {/* Feature 3: Secure Logs */}
          <div className="p-8 rounded-3xl bg-gray-900/40 border border-gray-800 hover:border-gray-700 transition-all hover:bg-gray-900/60 group">
            <div className="w-12 h-12 bg-green-500/10 rounded-2xl flex items-center justify-center text-green-400 mb-6 group-hover:scale-110 transition-transform">
              <Activity size={24} />
            </div>
            <h3 className="text-xl font-bold mb-3 text-white">Live Event Logging</h3>
            <p className="text-gray-400 leading-relaxed">
              Every distraction is time-stamped, categorized, and saved to the database, generating a detailed report card at the end of the session.
            </p>
          </div>

        </div>
      </main>
    </div>
  );
}