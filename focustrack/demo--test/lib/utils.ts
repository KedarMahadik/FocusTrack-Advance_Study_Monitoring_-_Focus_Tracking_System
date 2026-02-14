import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

/**
 * 1. CLASS MERGER (Standard for Tailwind)
 * Why: Allows us to combine default styles with custom ones.
 * Usage: cn("bg-red-500", isError && "border-2 border-white")
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * 2. TIME FORMATTER
 * Why: Converts raw seconds (e.g., 125) into a clean timer (e.g., "02:05").
 * Used in: Session Timer, Dashboard Stats.
 */
export function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  
  // .padStart(2, '0') ensures we see "05" instead of just "5"
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
}

/**
 * 3. DATE FORMATTER
 * Why: Converts computer timestamps (ISO string) into human readable dates.
 * Used in: Session History Table.
 */
export function formatDate(dateString: string): string {
  if (!dateString) return "N/A"
  
  return new Date(dateString).toLocaleDateString('en-US', {
    weekday: 'short', // "Mon"
    month: 'short',   // "Dec"
    day: 'numeric',   // "29"
    hour: 'numeric',  // "11 PM"
    minute: 'numeric' // "15"
  })
}

/**
 * 4. SCORE COLORIZER
 * Why: Returns a color code based on the focus score.
 * Usage: <span className={getScoreColor(score)}>{score}%</span>
 */
export function getScoreColor(score: number): string {
  if (score >= 80) return "text-green-500" // High focus
  if (score >= 50) return "text-yellow-500" // Medium focus
  return "text-red-500" // Distracted
}