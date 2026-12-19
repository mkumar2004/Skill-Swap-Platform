import React from "react";
import { Route } from "react-router-dom";
import ProtectedRoute from "../components/auth/ProtectedRoute";
import IndividualDashboard from "../page/portals/IndividualDashboard";

export const IndividualRoutes = (
  <Route
    path="individual/dashboard"
    element={
      <ProtectedRoute allowedPortals={["INDIVIDUAL"]}>
        <IndividualDashboard />
      </ProtectedRoute>
    }
  />
);

