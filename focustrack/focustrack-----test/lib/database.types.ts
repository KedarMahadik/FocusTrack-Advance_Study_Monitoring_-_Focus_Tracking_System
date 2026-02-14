// lib/database.types.ts

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      // 1. SESSIONS TABLE: Tracks the overall study block
      sessions: {
        Row: {
          id: number
          user_id: string
          created_at: string
          ended_at: string | null // Null while session is active
          duration: number        // Total seconds studied
          score: number           // Final Focus Score (0-100)
          status: string          // 'active', 'completed', or 'abandoned'
        }
        Insert: {
          id?: number             // Optional because DB generates it
          user_id: string
          created_at?: string
          ended_at?: string | null
          duration?: number
          score?: number
          status?: string
        }
        Update: {
          id?: number
          user_id?: string
          created_at?: string
          ended_at?: string | null
          duration?: number
          score?: number
          status?: string
        }
      }

      // 2. LOGS TABLE: Tracks every mistake/distraction
      session_logs: {
        Row: {
          id: number
          session_id: number
          timestamp: string
          event_type: string      // e.g., 'LOOK_AWAY', 'PHONE_DETECTED'
          details: string | null  // e.g., "User looked Left for 5s"
        }
        Insert: {
          id?: number
          session_id: number
          timestamp?: string
          event_type: string
          details?: string | null
        }
        Update: {
          id?: number
          session_id?: number
          timestamp?: string
          event_type?: string
          details?: string | null
        }
      }

      // 3. PROFILES TABLE: Stores user details (synced with Auth)
      profiles: {
        Row: {
          id: string              // Links to auth.users
          email: string | null
          full_name: string | null
          avatar_url: string | null
        }
        Insert: {
          id: string
          email?: string | null
          full_name?: string | null
          avatar_url?: string | null
        }
        Update: {
          id?: string
          email?: string | null
          full_name?: string | null
          avatar_url?: string | null
        }
      }
    }
    // 👇 ADD THESE SECTIONS TO FIX THE ERROR
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}