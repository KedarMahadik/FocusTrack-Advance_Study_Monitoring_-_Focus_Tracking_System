import React from 'react';
import { cn } from '@/lib/utils';

export const Card = ({ 
  className, 
  children 
}: { 
  className?: string, 
  children: React.ReactNode 
}) => {
  return (
    <div className={cn(
      // Default Card Look: Dark background, subtle border
      "bg-gray-900 border border-gray-800 rounded-xl p-6 shadow-xl",
      className
    )}>
      {children}
    </div>
  );
};