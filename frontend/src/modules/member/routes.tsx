import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useTheme } from '../../context/ThemeContext';
import './styles/member.css';

import MemberProtectedRoute from './auth/MemberProtectedRoute';
import MemberLogin from './auth/MemberLogin';
import MemberRegister from './auth/MemberRegister';
import VerifyOtp from './auth/VerifyOtp';
import MemberLayout from './components/MemberLayout';

import Home from './pages/Home';
import Calendar from './pages/Calendar';
import Workouts from './pages/Workouts';
import WorkoutDetails from './pages/WorkoutDetails';
import AssignedWorkoutDetails from './pages/AssignedWorkoutDetails';
import Profile from './pages/Profile';
import AttendanceCalendar from './pages/AttendanceCalendar';
import Settings from './pages/Settings';
import Feedback from './pages/Feedback';
import ScanQR from './pages/ScanQR';
import AttendanceSuccess from './pages/AttendanceSuccess';
import FAQ from './pages/FAQ';
import TermsAndConditions from './pages/TermsAndConditions';
import AboutUs from './pages/AboutUs';
import PrivacyPolicy from './pages/PrivacyPolicy';
import Achievements from './pages/Achievements';
import UserSuccessStories from './pages/UserSuccessStories';

export const MemberRoutes: React.FC = () => {
  const { theme } = useTheme();

  return (
    <div
      className={`member-portal min-h-screen ${
        theme === 'dark' ? 'dark bg-[#121212] text-white' : 'bg-gray-50 text-gray-900'
      }`}
    >
      <Routes>
        <Route path="login" element={<MemberLogin />} />
        <Route path="register" element={<MemberRegister />} />
        <Route path="verify-otp" element={<VerifyOtp />} />

        <Route element={<MemberProtectedRoute />}>
          <Route path="scan" element={<ScanQR />} />
          <Route path="success" element={<AttendanceSuccess />} />

          <Route element={<MemberLayout />}>
            <Route index element={<Home />} />
            <Route path="calendar" element={<Calendar />} />
            <Route path="workouts" element={<Workouts />} />
            <Route path="workout/:id" element={<WorkoutDetails />} />
            <Route path="workout-details/:id" element={<AssignedWorkoutDetails />} />
            <Route path="profile" element={<Profile />} />
            <Route path="attendance-history" element={<AttendanceCalendar />} />
            <Route path="settings" element={<Settings />} />
            <Route path="feedback" element={<Feedback />} />
          </Route>

          <Route path="faq" element={<FAQ />} />
          <Route path="terms" element={<TermsAndConditions />} />
          <Route path="about" element={<AboutUs />} />
          <Route path="privacy" element={<PrivacyPolicy />} />
          <Route path="achievements" element={<Achievements />} />
          <Route path="stories" element={<UserSuccessStories />} />
        </Route>

        <Route path="*" element={<Navigate to="/member" replace />} />
      </Routes>
    </div>
  );
};

export default MemberRoutes;
