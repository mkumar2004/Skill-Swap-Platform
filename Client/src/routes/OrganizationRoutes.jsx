import React from "react";
import { Route } from "react-router-dom";
import ProtectedRoute from "../components/auth/ProtectedRoute";
import OrganizationDashboard from "../page/portals/OrganizationDashboard";

export const OrganizationRoutes = (
  <Route
    path="organization/dashboard"
    element={
      <ProtectedRoute allowedPortals={["ORGANIZATION"]}>
        <OrganizationDashboard />
      </ProtectedRoute>
    }
  />
);

