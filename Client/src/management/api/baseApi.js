import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

const RAW_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:3000"
).replace(/\/+$/, "");

const BASE_URL = RAW_URL.endsWith("/api/v1") ? RAW_URL : `${RAW_URL}/api/v1`;

export const baseApi = createApi({
  reducerPath: "api",
  baseQuery: fetchBaseQuery({
    baseUrl: BASE_URL,
    credentials: "include",
    prepareHeaders: (headers, { getState }) => {
      let token = getState()?.auth?.accessToken;
      if (!token) {
        try {
          const raw = sessionStorage.getItem("kairo_auth");
          const parsed = raw ? JSON.parse(raw) : null;
          token = parsed?.accessToken || parsed?.token || null;
        } catch {
          token = null;
        }
      }
      if (token) {
        headers.set("Authorization", `Bearer ${token}`);
      }
      return headers;
    },
  }),
  tagTypes: ["Auth", "User", "SuperAdminOverview", "SuperAdminUsers", "SuperAdminOrganizations", "SuperAdminEmployees", "SuperAdminCommunications", "SuperAdminBilling", "SuperAdminAnalytics", "SuperAdminSupport", "SuperAdminSystem", "SuperAdminSecurity", "SuperAdminSettings"],
  endpoints: () => ({}),
});

