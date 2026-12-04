import axios, { type AxiosRequestConfig } from 'axios';
import type {
  MemberAuthResponse,
  MemberProfile,
  OtpActionResponse,
  MemberStats,
  AttendanceRecord,
  AttendanceScanResponse,
  AssignedWorkoutPlan,
  WorkoutLibraryItem,
  WorkoutStatusResponse,
  WorkoutStatsResponse,
  DietPlan,
  WaterIntake,
  MemberFeedbackItem,
  TrainerStory,
  PresentTrainer,
} from '../types/member.types';

export const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:3001';

export const MEMBER_TOKEN_KEY = 'glowrep_member_token';
export const MEMBER_REFRESH_KEY = 'glowrep_member_refresh_token';
export const MEMBER_USER_KEY = 'glowrep_member_user';

export function getMemberToken(): string | null {
  try {
    return localStorage.getItem(MEMBER_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function getStoredMember(): MemberProfile | null {
  try {
    const raw = localStorage.getItem(MEMBER_USER_KEY);
    return raw ? (JSON.parse(raw) as MemberProfile) : null;
  } catch {
    return null;
  }
}

export function setMemberSession(data: MemberAuthResponse): void {
  localStorage.setItem(MEMBER_TOKEN_KEY, data.token);
  if (data.refreshToken) {
    localStorage.setItem(MEMBER_REFRESH_KEY, data.refreshToken);
  }
  localStorage.setItem(MEMBER_USER_KEY, JSON.stringify(data));
}

export function clearMemberSession(): void {
  try {
    localStorage.removeItem(MEMBER_TOKEN_KEY);
    localStorage.removeItem(MEMBER_REFRESH_KEY);
    localStorage.removeItem(MEMBER_USER_KEY);
  } catch {
    // ignore storage errors
  }
}

const memberHttp = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

memberHttp.interceptors.request.use((config) => {
  const token = getMemberToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshPromise: Promise<string | null> | null = null;

async function tryRefreshToken(): Promise<string | null> {
  const refreshToken = localStorage.getItem(MEMBER_REFRESH_KEY);
  if (!refreshToken) return null;

  try {
    const res = await axios.post<MemberAuthResponse>(
      `${API_BASE_URL}/api/user/auth/refresh`,
      { refreshToken },
    );
    setMemberSession(res.data);
    return res.data.token;
  } catch {
    return null;
  }
}

memberHttp.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config as AxiosRequestConfig & { _retry?: boolean };
    if (
      error.response?.status === 401 &&
      !original?._retry &&
      !String(original?.url || '').includes('/api/user/auth/')
    ) {
      original._retry = true;
      if (!refreshPromise) {
        refreshPromise = tryRefreshToken().finally(() => {
          refreshPromise = null;
        });
      }
      const newToken = await refreshPromise;
      if (newToken) {
        original.headers = {
          ...original.headers,
          Authorization: `Bearer ${newToken}`,
        };
        return memberHttp(original);
      }
      clearMemberSession();
      if (window.location.pathname.startsWith('/member') && window.location.pathname !== '/member/login') {
        window.location.href = '/member/login';
      }
    }
    return Promise.reject(error);
  },
);

export const memberApi = {
  sendOtp: async (mobile: string, name?: string): Promise<OtpActionResponse> => {
    const res = await memberHttp.post<OtpActionResponse>('/api/user/auth/send-otp', { mobile, name });
    return res.data;
  },
  register: async (name: string, mobile: string): Promise<OtpActionResponse> => {
    const res = await memberHttp.post<OtpActionResponse>('/api/user/auth/register', { name, mobile });
    return res.data;
  },
  verifyOtp: async (mobile: string, otp: string): Promise<MemberAuthResponse> => {
    const res = await memberHttp.post<MemberAuthResponse>('/api/user/auth/verify-otp', { mobile, otp });
    return res.data;
  },
  logout: async (): Promise<void> => {
    try {
      if (getMemberToken()) {
        await memberHttp.post('/api/user/auth/logout');
      }
    } finally {
      clearMemberSession();
    }
  },
  getMe: async (): Promise<MemberProfile> => {
    const res = await memberHttp.get<MemberProfile>('/api/user/auth/me');
    return res.data;
  },
  getProfile: async (): Promise<MemberProfile> => {
    const res = await memberHttp.get<MemberProfile>('/api/user/profile');
    return res.data;
  },
  updateProfile: async (payload: FormData): Promise<MemberProfile> => {
    const res = await memberHttp.put<MemberProfile>('/api/user/profile', payload, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },
  deleteAccount: async (): Promise<OtpActionResponse> => {
    const res = await memberHttp.delete<OtpActionResponse>('/api/user/account');
    return res.data;
  },
  getStats: async (): Promise<MemberStats> => {
    const res = await memberHttp.get<MemberStats>('/api/user/stats');
    return res.data;
  },
  scanAttendance: async (gymId: string): Promise<AttendanceScanResponse> => {
    const res = await memberHttp.post<AttendanceScanResponse>('/api/user/attendance/scan', { gymId });
    return res.data;
  },
  getAttendanceHistory: async (): Promise<AttendanceRecord[]> => {
    const res = await memberHttp.get<AttendanceRecord[]>('/api/user/attendance');
    return res.data;
  },
  getAssignedWorkouts: async (): Promise<AssignedWorkoutPlan[]> => {
    const res = await memberHttp.get<AssignedWorkoutPlan[]>('/api/user/workouts');
    return res.data;
  },
  getWorkoutLibrary: async (): Promise<WorkoutLibraryItem[]> => {
    const res = await memberHttp.get<WorkoutLibraryItem[]>('/api/user/workout-library');
    return res.data;
  },
  getWorkoutLibraryItem: async (id: string): Promise<WorkoutLibraryItem> => {
    const res = await memberHttp.get<WorkoutLibraryItem>(`/api/user/workout-library/${id}`);
    return res.data;
  },
  getWorkoutStatus: async (workoutId: string): Promise<WorkoutStatusResponse> => {
    const res = await memberHttp.get<WorkoutStatusResponse>('/api/user/workouts/status', {
      params: { workoutId },
    });
    return res.data;
  },
  getWorkoutStats: async (): Promise<WorkoutStatsResponse> => {
    const res = await memberHttp.get<WorkoutStatsResponse>('/api/user/workouts/stats');
    return res.data;
  },
  logWorkout: async (payload: {
    workoutId: string;
    day: string;
    completedExercises: string[];
  }): Promise<{ success: boolean }> => {
    const res = await memberHttp.post<{ success: boolean }>('/api/user/workouts/log', payload);
    return res.data;
  },
  getDietPlan: async (): Promise<DietPlan> => {
    const res = await memberHttp.get<DietPlan>('/api/user/diet-plan');
    return res.data;
  },
  getWaterIntake: async (): Promise<WaterIntake> => {
    const res = await memberHttp.get<WaterIntake>('/api/user/water-intake');
    return res.data;
  },
  updateWaterIntake: async (glasses: number, target = 8): Promise<WaterIntake> => {
    const res = await memberHttp.post<WaterIntake>('/api/user/water-intake', { glasses, target });
    return res.data;
  },
  getFeedback: async (): Promise<MemberFeedbackItem[]> => {
    const res = await memberHttp.get<MemberFeedbackItem[]>('/api/user/feedback');
    return res.data;
  },
  submitFeedback: async (payload: {
    type: string;
    message: string;
    rating: number;
  }): Promise<MemberFeedbackItem> => {
    const res = await memberHttp.post<MemberFeedbackItem>('/api/user/feedback', payload);
    return res.data;
  },
  getTrainerStories: async (): Promise<TrainerStory[]> => {
    const res = await memberHttp.get<TrainerStory[]>('/api/user/trainer/stories');
    return res.data;
  },
  getPresentTrainers: async (): Promise<PresentTrainer[]> => {
    const res = await memberHttp.get<PresentTrainer[]>('/api/user/trainers/present');
    return res.data;
  },
};
