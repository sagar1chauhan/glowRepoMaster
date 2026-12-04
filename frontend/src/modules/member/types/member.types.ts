export interface MemberProfile {
  id: string;
  memberId: string;
  firstName: string;
  lastName: string;
  name: string;
  mobile: string;
  email: string;
  weight: number | null;
  height: number | null;
  age: number | null;
  photo: string | null;
  endDate: string | null;
  status: string;
  gymId: string;
  role: 'member';
}

export interface MemberAuthResponse extends MemberProfile {
  token: string;
  refreshToken: string;
}

export interface OtpActionResponse {
  success: boolean;
  message: string;
}

export interface MemberStats {
  totalMembers: number;
  activeMembers: number;
  todayAttendance: number;
  activeInGym: number;
  activeTrainers: number;
  userStatus: {
    isPresent: boolean;
    isSessionActive?: boolean;
    type: 'checkin' | 'checkout' | null;
  };
}

export interface AttendanceRecord {
  id: string;
  date: string;
  checkIn: string;
  checkOut: string | null;
  durationMinutes: number | null;
  status: string;
}

export interface AttendanceScanResponse {
  success: boolean;
  type: 'checkin' | 'checkout' | 'expired';
  message: string;
  record?: {
    id: string;
    checkIn: string;
    checkOut: string | null;
    durationMinutes?: number | null;
    status: string;
  };
}

export interface AssignedExercise {
  _id: string;
  workoutId?: string | null;
  exercise: string;
  name: string;
  category: string;
  sets: string;
  reps: string;
  weight?: string;
  description?: string | null;
  images?: string[];
}

export interface AssignedWorkoutDay {
  day: string;
  exercises: AssignedExercise[];
}

export interface AssignedWorkoutPlan {
  _id: string;
  id: string;
  name: string;
  goal?: string;
  startDate: string;
  targetDaysPerWeek?: number;
  schedule: AssignedWorkoutDay[];
}

export interface WorkoutLibraryItem {
  _id: string;
  id: string;
  title: string;
  category: string;
  description?: string;
  images: string[];
  sets: string;
  reps: string;
  duration: string;
  calories?: string;
  difficulty?: string;
  targetMuscle?: string;
  instructions?: string[];
}

export interface WorkoutStatusResponse {
  completed: boolean;
  completedDays: string[];
}

export interface WorkoutStatsResponse {
  progress: number;
  completions: number;
  target: number;
  todayType: string;
  activeWorkoutId: string | null;
}

export interface DietMeal {
  id?: string;
  mealType: string;
  itemName: string;
  foodType: string;
  timing: string;
  quantity: string;
  unit: string;
  description?: string;
  calories?: number | null;
}

export interface DietPlan {
  id: string;
  name: string;
  weeklyPlan: Array<{
    day: string;
    meals: DietMeal[];
  }>;
}

export interface WaterIntake {
  glasses: number;
  target: number;
  date?: string;
}

export interface MemberFeedbackItem {
  _id: string;
  id: string;
  feedbackId: string;
  type: 'Suggestion' | 'Complaint' | 'Compliment' | string;
  message: string;
  rating: number;
  reply?: string | null;
  status?: string;
  createdAt: string;
}

export interface TrainerStory {
  _id: string;
  id: string;
  title: string;
  beforeImage: string;
  afterImage: string;
  duration?: string;
  description?: string;
  memberName?: string;
  trainerId?: {
    firstName: string;
    lastName: string;
    photo?: string | null;
  } | null;
}

export interface PresentTrainer {
  _id: string;
  id: string;
  firstName: string;
  lastName: string;
  photo?: string | null;
  experience?: number;
  gymActivities?: string[];
}
