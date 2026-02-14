'use client';

import React, { useEffect, useState } from 'react';
// Changed ShieldAlert to Shield due to potential version conflicts. 
// If you have the latest Lucide, ShieldAlert is fine too.
import { AlertTriangle, EyeOff, Shield, MonitorX } from 'lucide-react';

interface DistractionAlertProps {
  active: boolean;
  message: string;
}

export default function DistractionAlert({ active, message }: DistractionAlertProps) {
  const [visible, setVisible] = useState(false);

  // Sync visibility with the active prop
  useEffect(() => {
    setVisible(active);
  }, [active]);

  if (!visible) return null;

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-red-900/40 backdrop-blur-sm animate-in fade-in duration-200 rounded-xl pointer-events-none">
      <div className="bg-red-950 border-2 border-red-500 rounded-2xl p-8 max-w-md text-center shadow-2xl shadow-red-900/50 transform animate-in zoom-in-95 duration-200">
        
        {/* Dynamic Icon based on the type of distraction */}
        <div className="flex justify-center mb-4 text-red-500 animate-bounce">
          {message.includes("LOOK") || message.includes("FACE") ? (
            <EyeOff size={64} />
          ) : message.includes("CONTENT") || message.includes("FORBIDDEN") ? (
            <Shield size={64} />
          ) : (
            <AlertTriangle size={64} />
          )}
        </div>

        <h2 className="text-3xl font-black text-white mb-2 tracking-wide uppercase">
          Warning
        </h2>
        
        <p className="text-xl text-red-200 font-bold uppercase leading-tight">
          {message}
        </p>

        <div className="mt-6 p-2 bg-red-900/30 rounded border border-red-500/30 text-xs text-red-300 font-mono">
          <span className="animate-pulse">●</span> Event Logged. Return to focus immediately.
        </div>
      </div>
    </div>
  );
}