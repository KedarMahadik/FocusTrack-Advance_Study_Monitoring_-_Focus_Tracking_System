import React from 'react';
import { Card } from '@/components/ui/Card';
import { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StatCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  color?: 'blue' | 'green' | 'purple' | 'red' | 'yellow'; // Support different themes
  className?: string;
}

export default function StatCard({ 
  label, 
  value, 
  icon: Icon, 
  color = 'blue', 
  className 
}: StatCardProps) {
  
  // Define styles for each color theme
  const themes = {
    blue:   { bg: "bg-blue-950/20",   border: "border-blue-900/50",   iconBg: "bg-blue-500/20",   iconText: "text-blue-400" },
    green:  { bg: "bg-green-950/20",  border: "border-green-900/50",  iconBg: "bg-green-500/20",  iconText: "text-green-400" },
    purple: { bg: "bg-purple-950/20", border: "border-purple-900/50", iconBg: "bg-purple-500/20", iconText: "text-purple-400" },
    red:    { bg: "bg-red-950/20",    border: "border-red-900/50",    iconBg: "bg-red-500/20",    iconText: "text-red-400" },
    yellow: { bg: "bg-yellow-950/20", border: "border-yellow-900/50", iconBg: "bg-yellow-500/20", iconText: "text-yellow-400" },
  };

  const theme = themes[color];

  return (
    <Card className={cn(
      "flex items-center gap-4 transition-transform hover:scale-[1.02]", 
      theme.bg, 
      theme.border, 
      className
    )}>
      {/* Icon Wrapper */}
      <div className={cn("p-3 rounded-full", theme.iconBg, theme.iconText)}>
        <Icon size={32} />
      </div>

      {/* Text Content */}
      <div>
        <p className="text-sm text-gray-400 uppercase font-bold tracking-wider">
          {label}
        </p>
        <p className="text-3xl font-mono font-bold text-white mt-1">
          {value}
        </p>
      </div>
    </Card>
  );
}