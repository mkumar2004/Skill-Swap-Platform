import React from "react";
import { Route, Routes } from "react-router-dom";
import Dashboard from "../page/Dashboard";
import Login from "../page/Login";
import Register from "../page/Register";
import ResetPassword from "../page/ResetPassword";
import GuestRoute from "./GuestRoute";
import { IndividualRoutes } from "./IndividualRoutes";
import { OrganizationRoutes } from "./OrganizationRoutes";
import { AdminRoutes } from "./AdminRoutes";

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Dashboard />} />
      <Route
        path="login"
        element={
          <GuestRoute>
            <Login />
          </GuestRoute>
        }
      />
      <Route
        path="register"
        element={
          <GuestRoute>
            <Register />
          </GuestRoute>
        }
      />
      <Route path="reset-password" element={<ResetPassword />} />
      {IndividualRoutes}
      {OrganizationRoutes}
      {AdminRoutes}
    </Routes>
  );
}

