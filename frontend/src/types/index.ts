export type UserRole = 'student' | 'admin';

export interface User {
  id: string;
  email: string;
  full_name: string;
  phone?: string;
  role: UserRole;
}

export interface ItemAttributes {
  colour: string;
  brand: string;
  object_type: string;
  material: string;
  visible_marks: string;
}

export interface Item {
  _id: string;
  user_id: string;
  status: 'lost' | 'found' | 'returned';
  category: string;
  title: string;
  description: string;
  distinguishing_details?: string;
  image_url: string;
  location_name: string;
  latitude: number;
  longitude: number;
  occurred_at: string;
  attributes: ItemAttributes;
  is_public: boolean;
  is_redacted?: boolean;
  created_at: string;
}

export interface MatchRecord {
  _id: string;
  lost_item_id: string;
  found_item_id: string;
  image_score: number;
  text_score: number;
  location_score: number;
  time_score: number;
  attribute_score: number;
  metadata_score: number;
  final_score: number;
  explanation: string;
  status: 'pending' | 'notified' | 'claimed' | 'dismissed';
  lost_item?: Item | null;
  found_item?: Item | null;
  created_at: string;
}

export interface ClaimQuestion {
  id: string;
  question: string;
  expected_hint?: string;
}

export interface ClaimAnswer {
  question_id: string;
  answer: string;
  score: number;
  feedback: string;
}

export interface Claim {
  _id: string;
  match_id: string;
  claimant_id: string;
  questions: ClaimQuestion[];
  answers: ClaimAnswer[];
  ai_recommendation: 'pending' | 'approve' | 'review' | 'reject';
  ai_confidence: number;
  admin_decision: 'pending' | 'approved' | 'rejected';
  admin_notes: string;
  status: 'pending_answers' | 'under_review' | 'approved' | 'rejected';
  created_at: string;
}

export interface Handover {
  _id: string;
  claim_id: string;
  pickup_location: string;
  pickup_time: string;
  collection_code: string;
  status: 'scheduled' | 'completed';
  completed_at?: string;
}

export interface NotificationItem {
  _id: string;
  title: string;
  message: string;
  type: 'match_found' | 'claim_update' | 'handover_ready';
  match_id?: string;
  claim_id?: string;
  read: boolean;
  created_at: string;
}

export interface AdminAnalytics {
  totals: {
    total_items: number;
    lost_items: number;
    found_items: number;
    returned_items: number;
    total_matches: number;
    total_claims: number;
    pending_review_claims: number;
    completed_handovers: number;
  };
  recovery_rate_percent: number;
  avg_match_score: number;
  top_categories: Array<{ category: string; count: number }>;
  bottlenecks: string[];
}
