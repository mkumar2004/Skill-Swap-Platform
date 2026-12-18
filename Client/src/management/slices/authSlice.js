import { createSlice } from "@reduxjs/toolkit";

const STORAGE_KEY = "kairo_auth";

function loadAuthState() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

const persisted = loadAuthState();

const initialState = {
  user: persisted?.user || null,
  accessToken: persisted?.accessToken || null,
  accountType: persisted?.accountType || null,
  role: persisted?.role || null,
  portal: persisted?.portal || null,
  redirectTo: persisted?.redirectTo || null,
  organization: persisted?.organization || null,
  availableOrganizations: persisted?.availableOrganizations || [],
  requiresOrganizationSelection: persisted?.requiresOrganizationSelection || false,
  isAuthenticated: Boolean(persisted?.accessToken && persisted?.user),
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setCredentials: (state, action) => {
      const payload = action.payload || {};
      state.user = payload.user ?? state.user;
      state.accessToken = payload.accessToken ?? payload.token ?? state.accessToken;
      state.accountType = payload.accountType ?? state.accountType;
      state.role = payload.role ?? state.role;
      state.portal = payload.portal ?? state.portal;
      state.redirectTo = payload.redirectTo ?? state.redirectTo;
      state.organization = payload.organization ?? null;
      state.availableOrganizations = payload.availableOrganizations ?? [];
      state.requiresOrganizationSelection =
        payload.requiresOrganizationSelection ?? false;
      state.isAuthenticated = Boolean(state.accessToken && state.user);

      try {
        sessionStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            user: state.user,
            accessToken: state.accessToken,
            accountType: state.accountType,
            role: state.role,
            portal: state.portal,
            redirectTo: state.redirectTo,
            organization: state.organization,
            availableOrganizations: state.availableOrganizations,
            requiresOrganizationSelection: state.requiresOrganizationSelection,
          })
        );
      } catch {
        // Ignore storage errors
      }
    },
    logoutSuccess: (state) => {
      state.user = null;
      state.accessToken = null;
      state.accountType = null;
      state.role = null;
      state.portal = null;
      state.redirectTo = null;
      state.organization = null;
      state.availableOrganizations = [];
      state.requiresOrganizationSelection = false;
      state.isAuthenticated = false;

      try {
        sessionStorage.removeItem(STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
    },
  },
});

export const { setCredentials, logoutSuccess } = authSlice.actions;
export default authSlice.reducer;

