'use client';

import React, { useEffect, useRef } from 'react';
import { Terminal, AlertTriangle, Info, CheckCircle } from 'lucide-react';

interface LogEntry {
  id: number;
  message: string;
  timestamp: string;
  type: 'info' | 'warning' | 'error' | 'success';
}

interface LiveLogProps {
  logs: LogEntry[];
}

export default function LiveLog({ logs }: LiveLogProps) {
  const endRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to the bottom whenever a new log arrives
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [logs]);

  return (
    <div className="flex flex-col h-full bg-black/80 border-l border-gray-800 backdrop-blur-md w-80 font-mono text-sm shadow-2xl">
      
      {/* Header */}
      <div className="flex items-center gap-2 p-3 border-b border-gray-800 bg-gray-900/50">
        <Terminal size={14} className="text-blue-400" />
        <span className="text-gray-400 font-bold uppercase text-xs tracking-wider">System Events</span>
        <div className="ml-auto flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
          <span className="text-[10px] text-green-500">ONLINE</span>
        </div>
      </div>

      {/* Log Feed */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
        {logs.length === 0 && (
          <div className="text-gray-600 text-center italic mt-10 opacity-50">
            Waiting for events...
          </div>
        )}

        {logs.map((log) => {
          // Determine icon and color based on log type
          let icon = <Info size={12} />;
          let colorClass = "text-blue-400 border-blue-900/30 bg-blue-900/10";

          if (log.type === 'warning') {
            icon = <AlertTriangle size={12} />;
            colorClass = "text-yellow-400 border-yellow-900/30 bg-yellow-900/10";
          } else if (log.type === 'error') {
            icon = <AlertTriangle size={12} />;
            colorClass = "text-red-400 border-red-900/30 bg-red-900/10";
          } else if (log.type === 'success') {
            icon = <CheckCircle size={12} />;
            colorClass = "text-green-400 border-green-900/30 bg-green-900/10";
          }

          return (
            <div 
              key={log.id} 
              className={`flex items-start gap-2 p-2 rounded border ${colorClass} animate-in fade-in slide-in-from-left-2 duration-300`}
            >
              <div className="mt-0.5 shrink-0 opacity-70">{icon}</div>
              <div>
                <div className="text-[10px] opacity-50 mb-0.5">{log.timestamp}</div>
                <div className="leading-tight">{log.message}</div>
              </div>
            </div>
          );
        })}
        {/* Invisible element to anchor scroll */}
        <div ref={endRef} />
      </div>

      {/* Footer Status */}
      <div className="p-2 bg-gray-900 border-t border-gray-800 text-[10px] text-gray-500 text-center">
        Monitoring Active • v1.0.4
      </div>
    </div>
  );
}