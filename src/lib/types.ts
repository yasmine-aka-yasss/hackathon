export type Role = "admin" | "leader" | "member";
export type TeamStatus = "registered" | "verified" | "disqualified";
export type PresentationType = "canva" | "google_slides" | "powerpoint";
export type ScheduleCategory =
  | "activity"
  | "workshop"
  | "break"
  | "ceremony"
  | "other"
  | "lunch"
  | "dinner"
  | "coffee_break";

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  username?: string;
  role: Role;
  team_id: string | null;
  created_at: string;
}

export interface Team {
  id: string;
  name: string;
  team_code: string;
  qr_token: string;
  leader_id: string;
  status: TeamStatus;
  created_at: string;
}

export interface TeamMember {
  id: string;
  full_name: string;
  email: string;
  role: Role;
  is_leader: boolean;
  joined_at: string;
}

export interface Invitation {
  id: string;
  team_id: string;
  email: string;
  status: "pending" | "accepted" | "revoked" | "expired";
  created_at: string;
  expires_at: string;
}

export interface PublicSettings {
  event_name: string;
  club_name: string;
  topic_published: boolean;
  reveal_at: string;
  deadline_at: string;
  countdown_target_at: string;
  event_start_at: string | null;
  event_end_at: string | null;
  registration_open: boolean;
}

export interface Criterion {
  name: string;
  weight: number;
  description: string;
}

export interface ProjectBrief {
  revealed: boolean;
  reveal_at: string;
  deadline_at: string;
  topic_title?: string;
  topic_overview?: string;
  objectives?: string[];
  requirements?: string[];
  constraints?: string[];
  grading_criteria?: Criterion[];
}

export interface AdminSettings extends PublicSettings {
  id: number;
  topic_title: string | null;
  topic_overview: string | null;
  objectives: string[];
  requirements: string[];
  constraints: string[];
  grading_criteria: Criterion[];
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  pinned: boolean;
  created_at: string;
}

export interface EmailBlacklistEntry {
  id: string;
  email: string;
  reason: string;
  created_at: string;
  created_by: string | null;
}

export interface ScheduleItem {
  id: string;
  title: string;
  description: string;
  category: ScheduleCategory;
  starts_at: string;
  ends_at: string;
  location: string;
}

export interface Submission {
  id: string;
  team_id: string;
  presentation_type: PresentationType;
  presentation_url: string | null;
  presentation_storage_path: string | null;
  presentation_file_name: string | null;
  repository_url: string;
  submitted_at: string;
  updated_at: string;
}

export interface TeamTicket {
  team: Team;
  members: TeamMember[];
  registration_status: TeamStatus;
  qr_data_url: string;
  ticket_url: string;
}

export interface TicketVerificationResult {
  found: boolean;
  already_verified?: boolean;
  first_verified_at?: string | null;
  team?: {
    id: string;
    name: string;
    team_code: string;
    status: TeamStatus;
    created_at: string;
    member_count: number;
    members: Array<{
      id: string;
      full_name: string;
      email: string;
      is_leader: boolean;
    }>;
  };
}
