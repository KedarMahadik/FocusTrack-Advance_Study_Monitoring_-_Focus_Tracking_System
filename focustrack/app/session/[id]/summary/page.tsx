'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { 
  CheckCircle, XCircle, TrendingUp, Clock, 
  Brain, AlertTriangle, ArrowRight, Share2, Lightbulb, Sparkles 
} from 'lucide-react';

interface SessionSummary {
  score: number;
  duration: number;
  distraction_time: number;
  session_goal: string;
  created_at: string;
}

interface DistractionLog {
  event_type: string;
  count: number;
}

export default function SessionSummaryPage() {
  const router = useRouter();
  // FIX: Cast params to ensure ID is a string
  const { id } = useParams() as { id: string };
  
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<SessionSummary | null>(null);
  const [distractions, setDistractions] = useState<DistractionLog[]>([]);
  const [aiRecommendations, setAiRecommendations] = useState<string[]>([]);

  useEffect(() => {
    const fetchSessionData = async () => {
      try {
        if (!id) return;

        // 1. Fetch Session Details
        // FIX: Cast supabase chain to 'any' to bypass strict table checks
        const { data: sessionResult, error: sessionError } = await (supabase
          .from('sessions') as any)
          .select('*')
          .eq('id', id)
          .single();

        if (sessionError) throw sessionError;
        
        // FIX: Cast result to SessionSummary type
        const sessionData = sessionResult as SessionSummary;
        setSession(sessionData);

        // 2. Fetch Logs to analyze behavior
        const { data: logs, error: logsError } = await (supabase
          .from('distraction_logs') as any)
          .select('event_type')
          .eq('session_id', id);

        if (logsError) throw logsError;

        // 3. Aggregate Logs for Analysis
        const counts: Record<string, number> = {};
        logs?.forEach((log: any) => {
          counts[log.event_type] = (counts[log.event_type] || 0) + 1;
        });

        const distList = Object.entries(counts)
            .map(([type, count]) => ({ event_type: type, count }))
            .sort((a, b) => b.count - a.count); // Most frequent first
        
        setDistractions(distList);

        // 4. "AI" RECOMMENDATION ENGINE
        const recommendations: string[] = [];
        
        // A. Posture/Environment Analysis
        if (counts['LOOK_AWAY_RIGHT'] > 3) {
            recommendations.push("⚠️ High Frequency Right-Side Distraction: Is there a window, phone, or secondary monitor to your right? Consider rearranging your desk.");
        } else if (counts['LOOK_AWAY_LEFT'] > 3) {
            recommendations.push("⚠️ High Frequency Left-Side Distraction: Check what is pulling your attention to the left.");
        }

        // B. Digital Hygiene Analysis
        if (counts['FORBIDDEN_APP'] > 0 || counts['PHONE_DETECTED'] > 0) {
            recommendations.push("📱 Digital Interruption Detected: Try the 'Phone in Another Room' technique for your next deep work block.");
        }

        // C. Focus Endurance Analysis
        if (sessionData.distraction_time > (sessionData.duration * 0.2)) {
            recommendations.push("📉 High Distraction Rate: You struggled to maintain focus. Try shortening your sessions to 25 minutes (Pomodoro) to build stamina.");
        }

        // D. General "Atomic Habits" Style Tip (Based on Score)
        if (sessionData.score > 90) {
            recommendations.push("🔥 Excellent Flow: You're building a strong identity as a focused student. Keep this streak alive.");
        } else {
            recommendations.push("💡 Habit Tip: Don't rely on motivation. Rely on your environment. Clear your desk before starting next time.");
        }

        setAiRecommendations(recommendations);

      } catch (err) {
        console.error("Summary Error:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchSessionData();
  }, [id]);

  // Helper: Format Time
  const formatDuration = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}m ${s}s`;
  };

  if (loading || !session) {
    return <div className="h-screen bg-black flex items-center justify-center text-white"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div></div>;
  }

  // Calculate Productive Time
  const productiveTime = Math.max(0, session.duration - session.distraction_time);
  const scoreColor = session.score >= 80 ? 'text-green-400' : session.score >= 50 ? 'text-yellow-400' : 'text-red-400';
  const scoreBorder = session.score >= 80 ? 'border-green-500' : session.score >= 50 ? 'border-yellow-500' : 'border-red-500';

  return (
    <div className="min-h-screen bg-black text-white p-6 md:p-12 font-sans flex items-center justify-center">
      <div className="max-w-4xl w-full space-y-8 animate-in zoom-in duration-500">
        
        {/* HEADER */}
        <div className="text-center space-y-2">
            <h1 className="text-3xl font-bold text-white">Session Report Card</h1>
            <p className="text-gray-400">Analysis for: <span className="text-white font-mono">{session.session_goal}</span></p>
        </div>

        {/* MAIN SCORE CARD */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* 1. THE SCORE */}
            <Card className={`bg-gray-900/50 border-2 ${scoreBorder} p-8 flex flex-col items-center justify-center rounded-2xl relative overflow-hidden`}>
                <div className={`absolute top-0 left-0 w-full h-1 ${session.score >= 80 ? 'bg-green-500' : 'bg-red-500'} animate-pulse`} />
                <h2 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-2">Focus Score</h2>
                <div className={`text-6xl font-black ${scoreColor} mb-2`}>
                    {session.score}
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-400">
                    {session.score >= 80 ? <CheckCircle size={16} className="text-green-500" /> : <AlertTriangle size={16} className="text-red-500" />}
                    {session.score >= 80 ? "High Integrity" : "Needs Improvement"}
                </div>
            </Card>

            {/* 2. TIME DISTRIBUTION (Pie Logic via CSS) */}
            <Card className="md:col-span-2 bg-gray-900/50 border border-gray-800 p-8 rounded-2xl flex flex-col md:flex-row items-center gap-8">
                
                {/* CSS Conic Gradient Donut */}
                <div className="relative w-40 h-40 flex-shrink-0">
                    <div 
                        className="absolute inset-0 rounded-full"
                        style={{
                            background: `conic-gradient(#3b82f6 ${session.score}%, #ef4444 ${session.score}% 100%)`
                        }}
                    />
                    <div className="absolute inset-4 bg-black rounded-full flex flex-col items-center justify-center">
                        <Clock size={24} className="text-gray-500 mb-1" />
                        <span className="text-xs text-gray-500 font-bold">Total Time</span>
                    </div>
                </div>

                <div className="flex-1 w-full space-y-4">
                    <div className="flex justify-between items-center border-b border-gray-800 pb-2">
                        <div className="flex items-center gap-3">
                            <div className="w-3 h-3 bg-blue-500 rounded-full" />
                            <span className="text-gray-300 font-bold">Deep Focus</span>
                        </div>
                        <span className="font-mono text-xl text-white">{formatDuration(productiveTime)}</span>
                    </div>
                    <div className="flex justify-between items-center">
                        <div className="flex items-center gap-3">
                            <div className="w-3 h-3 bg-red-500 rounded-full" />
                            <span className="text-gray-300 font-bold">Distracted</span>
                        </div>
                        <span className="font-mono text-xl text-red-400">{formatDuration(session.distraction_time)}</span>
                    </div>
                </div>
            </Card>
        </div>

        {/* AI RECOMMENDATIONS */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Left: Behavioral Analysis */}
            <Card className="bg-gray-900/30 border border-gray-800 p-6 rounded-2xl">
                <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                    <Brain className="text-purple-500" /> Behavioral Pattern
                </h3>
                {distractions.length === 0 ? (
                    <div className="text-gray-500 italic text-sm">Perfect session! No distractions recorded.</div>
                ) : (
                    <div className="space-y-3">
                        {distractions.map((log, i) => (
                            <div key={i} className="flex justify-between items-center bg-black/40 p-3 rounded-lg border border-gray-800">
                                <span className="text-gray-300 text-sm font-medium">{log.event_type.replace(/_/g, ' ')}</span>
                                <span className="text-red-400 font-mono font-bold text-sm">{log.count}x</span>
                            </div>
                        ))}
                    </div>
                )}
            </Card>

            {/* Right: AI Coach */}
            <Card className="bg-gradient-to-br from-blue-900/20 to-purple-900/20 border border-blue-500/30 p-6 rounded-2xl relative overflow-hidden">
                <div className="absolute top-0 right-0 p-4 opacity-10">
                    <Lightbulb size={100} />
                </div>
                <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                    <Sparkles className="text-yellow-400" /> AI Recommendations
                </h3>
                <ul className="space-y-4">
                    {aiRecommendations.map((rec, i) => (
                        <li key={i} className="flex gap-3 text-sm text-gray-300 leading-relaxed">
                            <span className="text-blue-500 font-bold">•</span>
                            {rec}
                        </li>
                    ))}
                </ul>
            </Card>
        </div>

        {/* FOOTER ACTIONS */}
        <div className="flex gap-4 pt-4">
            <Button onClick={() => router.push('/dashboard')} className="flex-1 bg-gray-800 hover:bg-gray-700 h-12 text-lg">
                Return to Dashboard
            </Button>
            <Button onClick={() => router.push('/session/new')} className="flex-1 bg-blue-600 hover:bg-blue-500 h-12 text-lg shadow-lg shadow-blue-900/20">
                Start New Session <ArrowRight size={18} className="ml-2" />
            </Button>
        </div>

      </div>
    </div>
  );
}