// 1. Database Entities (Matches your Supabase Schema)
export interface User {
  id: string;
  email: string;
  created_at: string;
}

export interface Session {
  id: number;
  user_id: string;
  created_at: string;
  status: 'active' | 'completed' | 'aborted';
  score: number;
  duration: number; // in seconds
}

export interface DistractionLog {
  id: number;
  session_id: number;
  created_at: string;
  event_type: string; // e.g., "look_away", "forbidden_content"
  details?: string;   // e.g., "ChatGPT detected"
}

// 2. Dashboard Stats (Matches API Response)
export interface DashboardStats {
  total_sessions: number;
  total_hours: number;
  average_score: number;
}

// 3. UI/Component Types
export interface LogEntry {
  id: number;
  message: string;
  timestamp: string;
  type: 'info' | 'warning' | 'error' | 'success';
}

export type DistractionType = 
  | 'LOOK_AWAY'
  | 'MULTIPLE_FACES'
  | 'NO_FACE'
  | 'FORBIDDEN_OBJECT'
  | 'FORBIDDEN_CONTENT'
  | 'TAB_SWITCH';

// 4. API Request/Response Types
export interface CreateSessionRequest {
  user_id: string;
}

export interface CompleteSessionRequest {
  session_id: number;
  duration: number;
  score: number;
}

export interface LogEventRequest {
  session_id: number;
  event_type: string;
  details?: string;
}