/* ============================================
   CareerPilot — TypeScript Type Definitions
   ============================================ */

// ---- Auth ----
export interface User {
  id: string;
  email: string;
  role?: string;
}

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  avatar_url?: string;
  cv_filename?: string;
  cv_uploaded_at?: string;
  cv_parsed_json?: Record<string, string>;
  onboarding_complete: boolean;
  created_at: string;
  updated_at: string;
}

export interface AuthSession {
  access_token: string;
  refresh_token: string;
  expires_at: number;
}

// ---- CV ----
export interface CVSection {
  id: string;
  user_id: string;
  section_type: 'education' | 'experience' | 'skills' | 'projects' | 'summary';
  content: string;
  metadata?: Record<string, unknown>;
  embedding_id?: string;
  created_at: string;
}

export interface CVProfile {
  profile: Profile;
  sections: CVSection[];
}

export interface CVStatus {
  status: 'no_cv' | 'processing' | 'ready' | 'error';
  filename?: string;
  uploaded_at?: string;
}

// ---- Jobs ----
export interface JobCard {
  title: string;
  company: string;
  location: string;
  description: string;
  salary_range?: string;
  deadline?: string;
  posted?: string;
  schedule?: string;
  url?: string;
  source?: string;
  fit_score: number;
  fit_breakdown: FitBreakdown;
  fit_reasoning: string;
  matched_skills: string[];
  missing_skills: string[];
}

export interface SavedJob {
  id: string;
  user_id: string;
  title: string;
  company: string;
  location?: string;
  salary_range?: string;
  deadline?: string;
  description?: string;
  url?: string;
  source?: string;
  fit_score?: number;
  fit_breakdown?: FitBreakdown;
  fit_reasoning?: string;
  status: JobStatus;
  status_history?: Array<{ status: string; date: string }>;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface FitBreakdown {
  skills_match: number;
  experience_match: number;
  education_match: number;
  project_match: number;
}

export interface FitScore extends FitBreakdown {
  overall_score: number;
  matched_skills: string[];
  missing_skills: string[];
  reasoning: string;
}

export type JobStatus = 'wishlist' | 'applied' | 'interviewing' | 'offer' | 'rejected';

// ---- Chat ----
export interface ChatSession {
  id: string;
  user_id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface ChatMessage {
  id: string;
  session_id: string;
  role: 'user' | 'assistant';
  content: string;
  metadata?: Record<string, unknown>;
  created_at: string;
}

// ---- Tracker ----
export interface Todo {
  id: string;
  user_id: string;
  text: string;
  completed: boolean;
  priority: 'low' | 'medium' | 'high';
  due_date?: string;
  linked_job_id?: string;
  created_at: string;
}

export interface Goal {
  id: string;
  user_id: string;
  title: string;
  target_value: number;
  current_value: number;
  deadline?: string;
  category: 'applications' | 'learning' | 'networking' | 'other';
  created_at: string;
}

export interface CalendarEvent {
  id: string;
  user_id: string;
  title: string;
  description?: string;
  event_date: string;
  event_type: 'deadline' | 'interview' | 'goal' | 'reminder' | 'other';
  linked_job_id?: string;
  color?: string;
  created_at: string;
}

export interface ProgressStats {
  total_applications: number;
  status_breakdown: Record<string, number>;
  avg_fit_score: number;
  todos_completed: number;
  todos_total: number;
  goals_progress: number;
  recent_activity: Array<{ action: string; created_at: string; metadata?: Record<string, unknown> }>;
  total_jobs_saved: number;
}
