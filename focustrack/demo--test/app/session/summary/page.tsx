'use client';

import React from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { formatTime } from '@/lib/utils';
import { CheckCircle, AlertTriangle, Clock, Home } from 'lucide-react';

export default function SummaryPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  // 1. Get stats from the URL (e.g., ?score=85&duration=120)
  const score = Number(searchParams.get('score')) || 0;
  const duration = Number(searchParams.get('duration')) || 0;

  // 2. Determine Feedback based on Score
  const isPass = score >= 50;
  const colorClass = isPass ? "text-green-500" : "text-red-500";
  const bgClass = isPass ? "bg-green-500/10 border-green-500/20" : "bg-red-500/10 border-red-500/20";

  return (
    <div className="min-h-screen bg-black text-white flex items-center justify-center p-4">
      <Card className="max-w-md w-full text-center space-y-8 p-8 border-gray-800 bg-gray-900/50 backdrop-blur">
        
        {/* Icon Header */}
        <div className="flex justify-center">
          <div className={`p-4 rounded-full ${bgClass} ${colorClass}`}>
            {isPass ? <CheckCircle size={64} /> : <AlertTriangle size={64} />}
          </div>
        </div>

        <div>
          <h1 className="text-3xl font-bold mb-2">Session Complete</h1>
          <p className="text-gray-400">Here is how you performed.</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-4">
          <div className="p-4 rounded-lg bg-gray-800/50 border border-gray-700">
            <p className="text-xs uppercase text-gray-500 font-bold mb-1">Focus Score</p>
            <p className={`text-4xl font-black ${colorClass}`}>{score}%</p>
          </div>
          
          <div className="p-4 rounded-lg bg-gray-800/50 border border-gray-700">
            <p className="text-xs uppercase text-gray-500 font-bold mb-1">Duration</p>
            <div className="flex items-center justify-center gap-2 text-white">
               <Clock size={16} className="text-gray-400"/>
               <span className="text-2xl font-mono font-bold">{formatTime(duration)}</span>
            </div>
          </div>
        </div>

        {/* Action Button */}
        <Button 
          className="w-full py-4 text-lg" 
          onClick={() => router.push('/dashboard')}
        >
          <Home size={20} />
          Return to Dashboard
        </Button>
      </Card>
    </div>
  );
}