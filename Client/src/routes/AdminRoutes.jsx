import React from "react";
import { Route } from "react-router-dom";
import ProtectedRoute from "../components/auth/ProtectedRoute";
import AdminDashboard from "../page/portals/AdminDashboard";

export const AdminRoutes = (
  <Route
    path="admin/dashboard"
    element={
      <ProtectedRoute allowedPortals={["ADMIN"]}>
        <AdminDashboard />
      </ProtectedRoute>
    }
  />
);

