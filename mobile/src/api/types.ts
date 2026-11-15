export type MobileUser = {
  id: number;
  name: string;
  email: string;
  email_verified?: boolean;
  birth_date?: string | null;
  age?: number | null;
  is_minor?: boolean;
  height_cm?: number | null;
  weight_kg?: number | null;
  profile_consent_at?: string | null;
  leaderboard_opt_in?: boolean;
};



export type ProfileResponse = {
  data: MobileUser;
};

export type AuthResponse = {
  data: {
    user: MobileUser;
    token: string;
    requires_verification?: boolean;
  };
};

export type VerifyEmailResponse = {
  data: {
    user: MobileUser;
  };
};

export type ActivityType = 'walking' | 'jogging';

export type ActivitySource = 'manual' | 'gps';

export type ActivityRecord = {
  id: number;
  activity_type: ActivityType;
  source: ActivitySource;
  started_at: string;
  ended_at: string;
  duration_seconds: number;
  distance_m: number;
  route?: { latitude: number; longitude: number }[] | null;
  visibility: 'private';
  metrics_verified: boolean;
  created_at: string;
  updated_at: string;
};

export type ActivityResponse = {
  data: ActivityRecord;
};

export type ActivitiesResponse = {
  data: ActivityRecord[];
};

export type GoalMetric = 'duration';

export type GoalPeriod = 'daily' | 'weekly';

export type GoalActivityType = 'walking' | 'jogging' | null;

export type GoalRecord = {
  id: number;
  title: string | null;
  metric: GoalMetric;
  activity_type: GoalActivityType;
  period: GoalPeriod;
  target_value: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type GoalPayload = {
  title?: string | null;
  metric: GoalMetric;
  activity_type: GoalActivityType;
  period: GoalPeriod;
  target_value: number;
  is_active?: boolean;
};

export type GoalResponse = {
  data: GoalRecord;
};

export type GoalsResponse = {
  data: GoalRecord[];
};

export type HealthRecordEntry = {
  id: number;
  record_type: string;
  record_date: string;
  notes: string | null;
};

export type HealthRecordPayload = {
  record_type: string;
  record_date: string;
  notes?: string | null;
};

export type HealthRecordResponse = {
  data: HealthRecordEntry;
};

export type HealthRecordsResponse = {
  data: HealthRecordEntry[];
};
