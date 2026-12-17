# Kairo CRM Backend

## Email OTP Registration & Verification Workflow

1. **Initiate Registration (`POST /api/v1/auth/register`)**
   - Validates `fullName`, `email`, `password`, and `organizationName`.
   - Stores a `PendingRegistration` record with a `bcrypt` password hash and a `SHA-256` hashed 6-digit OTP (10-minute expiry).
   - Sends a monochromatic Kairo HTML + plain-text verification email via Nodemailer (SMTP).

2. **Verify Email (`POST /api/v1/auth/verify-email`)**
   - Validates `email` and 6-digit `otp` against the stored hash using `crypto.timingSafeEqual`.
   - Enforces expiration (10 minutes) and max attempts (5).
   - Atomically marks the pending registration as `VERIFIED`, creates the `User`, `Profile`, `Organization`, default roles, and `OWNER` `Membership` in a transaction, and issues the auth token.

3. **Resend Verification (`POST /api/v1/auth/resend-verification`)**
   - Enforces a 60-second cooldown, invalidates the previous OTP, generates a new 6-digit OTP, resets attempts, and sends a new email.

4. **Verification Status (`GET /api/v1/auth/verification-status?email=...`)**
   - Returns `{ verificationRequired, isVerified, isExpired }` without exposing sensitive fields.

## Environment Variables

Configure these in `.env` (see `.env.example`):

- `SMTP_HOST` – SMTP server hostname
- `SMTP_PORT` – SMTP port (default: `587`)
- `SMTP_SECURE` – `true` for port 465, `false` for STARTTLS (default: `false`)
- `SMTP_USER` – SMTP username
- `SMTP_PASS` – SMTP password
- `EMAIL_FROM` – Sender email address
- `EMAIL_FROM_NAME` – Sender display name (default: `Kairo`)
- `EMAIL_VERIFICATION_EXPIRES_MINUTES` – OTP expiry in minutes (default: `10`)
- `EMAIL_VERIFICATION_MAX_ATTEMPTS` – Max OTP attempts (default: `5`)
- `EMAIL_VERIFICATION_RESEND_COOLDOWN_SECONDS` – Resend cooldown in seconds (default: `60`)
- `APP_NAME` – Application name (default: `Kairo`)
- `APP_URL` – Frontend URL

## Running Tests

```bash
node --test tests/registration.test.js
```

