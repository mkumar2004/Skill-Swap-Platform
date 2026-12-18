import { baseApi } from "./baseApi";

export const authApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    login: builder.mutation({
      query: (credentials) => ({
        url: "/auth/login",
        method: "POST",
        body: credentials,
      }),
    }),
    register: builder.mutation({
      query: (payload) => ({
        url: "/auth/register",
        method: "POST",
        body: payload,
      }),
    }),
    registerIndividual: builder.mutation({
      query: (payload) => ({
        url: "/auth/register/individual",
        method: "POST",
        body: payload,
      }),
    }),
    verifyEmail: builder.mutation({
      query: (payload) => ({
        url: "/auth/verify-email",
        method: "POST",
        body: payload,
      }),
    }),
    resendVerification: builder.mutation({
      query: (payload) => ({
        url: "/auth/resend-verification",
        method: "POST",
        body: payload,
      }),
    }),
    forgotPassword: builder.mutation({
      query: (payload) => ({
        url: "/auth/forgot-password",
        method: "POST",
        body: payload,
      }),
    }),
    resetPassword: builder.mutation({
      query: (payload) => ({
        url: "/auth/reset-password",
        method: "POST",
        body: payload,
      }),
    }),
    selectOrganization: builder.mutation({
      query: (payload) => ({
        url: "/auth/select-organization",
        method: "POST",
        body: payload,
      }),
    }),
    logout: builder.mutation({
      query: () => ({
        url: "/auth/logout",
        method: "POST",
      }),
    }),
    verifySuperAdminOtp: builder.mutation({
      query: (payload) => ({
        url: "/auth/super-admin/verify-otp",
        method: "POST",
        body: payload,
      }),
    }),
    resendSuperAdminOtp: builder.mutation({
      query: (payload) => ({
        url: "/auth/super-admin/resend-otp",
        method: "POST",
        body: payload,
      }),
    }),
    checkSuperAdminEmail: builder.mutation({
      query: (payload) => ({
        url: "/super-admin/auth/check-email",
        method: "POST",
        body: payload,
      }),
    }),
  }),
});

export const {
  useLoginMutation,
  useRegisterMutation,
  useRegisterIndividualMutation,
  useVerifyEmailMutation,
  useResendVerificationMutation,
  useForgotPasswordMutation,
  useResetPasswordMutation,
  useSelectOrganizationMutation,
  useLogoutMutation,
  useVerifySuperAdminOtpMutation,
  useResendSuperAdminOtpMutation,
  useCheckSuperAdminEmailMutation,
} = authApi;

