import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { clearMemberSession, getMemberToken } from '../api/memberApi';

const MemberProtectedRoute: React.FC = () => {
  const token = getMemberToken();
  if (!token) {
    return <Navigate to="/member/login" replace />;
  }

  // Reject malformed non-JWT strings immediately
  if (token.split('.').length !== 3) {
    clearMemberSession();
    return <Navigate to="/member/login" replace />;
  }

  return <Outlet />;
};

export default MemberProtectedRoute;
