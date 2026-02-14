import React from 'react';
import { cn } from '@/lib/utils'; 

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  // 1. ADDED 'ghost' to the allowed list of variants
  variant?: 'primary' | 'secondary' | 'danger' | 'outline' | 'ghost';
}

export const Button = ({ 
  className, 
  variant = 'primary', 
  children, 
  ...props 
}: ButtonProps) => {
  
  // Define styles for each variant
  const variants = {
    primary: "bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-900/20",
    secondary: "bg-gray-700 hover:bg-gray-600 text-gray-100",
    danger: "bg-red-600 hover:bg-red-700 text-white",
    outline: "border-2 border-gray-700 hover:border-gray-500 text-gray-300 bg-transparent",
    
    // 2. ADDED 'ghost' styling (Transparent with subtle hover)
    ghost: "bg-transparent hover:bg-gray-800/50 text-gray-400 hover:text-white transition-colors"
  };

  return (
    <button
      className={cn(
        // Base styles (applied to all buttons)
        "px-6 py-2.5 rounded-lg font-medium transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2",
        // Variant specific styles
        variants[variant],
        // Allow overriding via className prop
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
};