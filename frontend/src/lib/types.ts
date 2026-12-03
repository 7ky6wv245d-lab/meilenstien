// Hand-written mirrors of backend/models/core.py — keep in sync.
export type ChallengeType = "run" | "cleanup" | "steps";
export type ChallengeStatus = "open" | "proposed" | "rejected" | "archived";
export type PostKind = "thought" | "progress" | "idea" | "milestone" | "photo";
export type Unit = "km" | "steps" | "rsvp";

export interface Me {
  user_id: string;
  role: string;
  game_name: string;
  avatar: string;
  lang: string;
  joined_count: number;
  completed_count: number;
  character: Character;
  champion: string | null;
}

export interface Attributes {
  stamina: number;
  care: number;
  persistence: number;
  community: number;
}

export interface Character {
  level: number;
  xp: number;
  level_floor: number;
  next_level: number | null;
  attributes: Attributes;
  badges: string[];
  districts: string[];
}

export interface Challenge {
  id: string;
  type: ChallengeType;
  title_de: string;
  title_en: string;
  description_de: string;
  description_en: string;
  location: string;
  start_date: string;
  end_date: string;
  goal: number;
  unit: Unit;
  status: ChallengeStatus;
  official: boolean;
  proposed_by: string | null;
  voucher_partner: string | null;
  medal_gated: boolean;
  cover_image: string | null;
  district: string | null;
  lat: number | null;
  lng: number | null;
  participant_count: number;
  created_at: string;
}

export interface ChallengeIn {
  type: ChallengeType;
  title_de: string;
  title_en: string;
  description_de: string;
  description_en: string;
  location: string;
  start_date: string;
  end_date: string;
  goal: number;
  voucher_partner: string | null;
  cover_image: string | null;
  district: string | null;
  lat: number | null;
  lng: number | null;
  status: ChallengeStatus;
}

export interface ProposalIn {
  type: ChallengeType;
  title: string;
  description: string;
  location: string;
  start_date: string;
  end_date: string;
  goal: number;
  district: string | null;
  lat: number | null;
  lng: number | null;
}

export interface Participation {
  id: string;
  challenge_id: string;
  user_id: string;
  progress: number;
  completed: boolean;
  joined_at: string;
  completed_at: string | null;
  certificate_id: string | null;
  imported_steps: number;
}

export interface Participant {
  game_name: string;
  avatar: string;
  progress: number;
  completed: boolean;
  level: number;
  champion: boolean;
}

export interface ChallengeDetail {
  challenge: Challenge;
  participants: Participant[];
  me: Participation | null;
}

export interface Certificate {
  id: string;
  serial: string;
  user_id: string;
  game_name: string;
  avatar: string;
  challenge_id: string;
  challenge_title_de: string;
  challenge_title_en: string;
  challenge_type: ChallengeType;
  goal: number;
  unit: string;
  location: string;
  issued_at: string;
}

export interface Voucher {
  id: string;
  code: string;
  partner: string;
  discount_label: string;
  batch: string;
  assigned_to: string | null;
  assigned_at: string | null;
  challenge_id: string | null;
  redeemed: boolean;
  created_at: string;
}

export interface CompletionResult {
  participation: Participation;
  certificate: Certificate | null;
  voucher: Voucher | null;
  level_up: number | null;
}

export interface VoucherMintIn {
  partner: string;
  discount_label: string;
  codes: string[];
  prefix: string;
  count: number;
}

export interface Promo {
  id: string;
  code: string;
  partner: string;
  description: string;
  shared_by: string;
  avatar: string;
  user_id: string;
  hidden: boolean;
  created_at: string;
}

export interface Comment {
  id: string;
  user_id: string;
  game_name: string;
  avatar: string;
  text: string;
  created_at: string;
}

export interface Post {
  id: string;
  kind: PostKind;
  text: string;
  game_name: string;
  avatar: string;
  image_url: string | null;
  challenge_id: string | null;
  challenge_title: string | null;
  certificate_id: string | null;
  kudos_count: number;
  kudoed: boolean;
  mine: boolean;
  flag_count: number;
  hidden: boolean;
  comments: Comment[];
  champion: boolean;
  created_at: string;
}

export interface Stats {
  members: number;
  km: number;
  steps: number;
  cleanups: number;
  certificates: number;
  open_challenges: number;
}

export interface UserRow {
  user_id: string;
  role: string;
  game_name: string;
  avatar: string;
  created_at: string | null;
}

export interface UsersPage {
  roles: string[];
  users: UserRow[];
}

export interface AdminOverview {
  pending_proposals: number;
  vouchers_available: number;
  vouchers_assigned: number;
  flagged_posts: number;
  members: number;
}

export interface PromoIn {
  code: string;
  partner: string;
  description: string;
}

export interface PromoIn {
  code: string;
  partner: string;
  description: string;
}

export interface DistrictImpact {
  name: string;
  completions: number;
  cleanups: number;
  km: number;
  steps: number;
  active_challenges: number;
}

export interface MapPin {
  id: string;
  type: ChallengeType;
  title_de: string;
  title_en: string;
  lat: number;
  lng: number;
  district: string | null;
}

export interface Impact {
  districts: DistrictImpact[];
  pins: MapPin[];
}

export interface ActivityItem {
  kind: "completed" | "joined";
  game_name: string;
  avatar: string;
  level: number;
  champion: boolean;
  challenge_id: string;
  challenge_title_de: string;
  challenge_title_en: string;
  challenge_type: ChallengeType;
  district: string | null;
  at: string;
}

export interface CreditedChallenge {
  challenge_id: string;
  title_de: string;
  title_en: string;
  added: number;
  completed: boolean;
}

export interface StepImportResult {
  days: number;
  total_steps: number;
  first_day: string | null;
  last_day: string | null;
  credited: CreditedChallenge[];
  level_up: number | null;
}

export interface RivalryRow {
  district: string;
  points: number;
  cleanups: number;
  runs: number;
  steps: number;
  members: number;
}

export interface Champion {
  month: string;
  district: string;
  points: number;
  cleanups: number;
  lat: number;
  lng: number;
}

export interface Rivalry {
  month: string;
  month_end: string;
  days_left: number;
  standings: RivalryRow[];
  reigning: Champion | null;
  champions: Champion[];
}
