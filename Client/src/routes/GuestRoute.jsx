import React from "react";
import { Navigate } from "react-router-dom";
import { useSelector } from "react-redux";

export default function GuestRoute({ children }) {
  const { isAuthenticated, redirectTo } = useSelector((state) => state.auth);

  if (isAuthenticated) {
    return <Navigate to={redirectTo || "/individual/dashboard"} replace />;
  }

  return children;
}

