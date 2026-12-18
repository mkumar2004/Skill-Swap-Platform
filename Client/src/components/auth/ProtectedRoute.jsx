import React from "react";
import { Navigate } from "react-router-dom";
import { useSelector } from "react-redux";

export default function ProtectedRoute({ children, allowedPortals = [] }) {
  const { isAuthenticated, portal, redirectTo } = useSelector(
    (state) => state.auth
  );

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (
    allowedPortals.length > 0 &&
    portal &&
    !allowedPortals.includes(portal)
  ) {
    return <Navigate to={redirectTo || "/login"} replace />;
  }

  return children;
}

