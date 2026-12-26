export const OVERVIEW_STATS = [
  { label: "Total Users", value: "12,480", delta: "+14.2% vs last 30d" },
  { label: "Organizations", value: "418", delta: "+8.6% vs last 30d" },
  { label: "Active Subscriptions", value: "362", delta: "+11.4% vs last 30d" },
  { label: "Monthly Revenue", value: "$48,920", delta: "+16.8% vs last 30d" },
];

export const GROWTH_SERIES = {
  "7d": [
    { label: "Mon", users: 18, orgs: 3, rev: 1400 },
    { label: "Tue", users: 24, orgs: 4, rev: 1850 },
    { label: "Wed", users: 19, orgs: 2, rev: 1620 },
    { label: "Thu", users: 31, orgs: 5, rev: 2240 },
    { label: "Fri", users: 28, orgs: 4, rev: 2100 },
    { label: "Sat", users: 14, orgs: 2, rev: 980 },
    { label: "Sun", users: 16, orgs: 2, rev: 1120 },
  ],
  "30d": [
    { label: "W1", users: 112, orgs: 14, rev: 9800 },
    { label: "W2", users: 148, orgs: 19, rev: 12400 },
    { label: "W3", users: 136, orgs: 16, rev: 11900 },
    { label: "W4", users: 174, orgs: 23, rev: 14820 },
  ],
  "90d": [
    { label: "M1", users: 420, orgs: 48, rev: 34200 },
    { label: "M2", users: 510, orgs: 61, rev: 41600 },
    { label: "M3", users: 570, orgs: 72, rev: 48920 },
  ],
};

export const RECENT_ACTIVITIES = [
  { id: "a1", action: "Organization verified: Northlight Studio", type: "VERIFICATION", time: "12m ago" },
  { id: "a2", action: "Subscription upgraded: Acme Corp → Professional", type: "SUBSCRIPTION", time: "44m ago" },
  { id: "a3", action: "User suspended: david.lee@example.com", type: "SECURITY", time: "2h ago" },
  { id: "a4", action: "New organization registered: Meridian Health", type: "ORGANIZATION", time: "3h ago" },
  { id: "a5", action: "Platform setting updated: OTP expiry set to 10m", type: "SETTINGS", time: "5h ago" },
];

export const MOCK_USERS = [
  { id: "u1", name: "Alex Morgan", email: "alex@acme.io", accountType: "ORGANIZATION", role: "OWNER", org: "Acme Corp", status: "ACTIVE", joined: "2026-10-12", lastLogin: "2h ago" },
  { id: "u2", name: "Priya Nair", email: "priya@vanguard.co", accountType: "ORGANIZATION", role: "ADMIN", org: "Vanguard Co", status: "ACTIVE", joined: "2026-10-28", lastLogin: "15m ago" },
  { id: "u3", name: "Sam Chen", email: "sam.chen@gmail.com", accountType: "INDIVIDUAL", role: "INDIVIDUAL", org: "—", status: "ACTIVE", joined: "2026-11-04", lastLogin: "1d ago" },
  { id: "u4", name: "David Lee", email: "david.lee@example.com", accountType: "INDIVIDUAL", role: "INDIVIDUAL", org: "—", status: "SUSPENDED", joined: "2026-09-19", lastLogin: "6d ago" },
  { id: "u5", name: "Elena Rostova", email: "elena@meridian.io", accountType: "ORGANIZATION", role: "EMPLOYEE", org: "Meridian Health", status: "ACTIVE", joined: "2026-11-15", lastLogin: "3h ago" },
  { id: "u6", name: "Rohan Verma", email: "rohan@northlight.dev", accountType: "ORGANIZATION", role: "OWNER", org: "Northlight Studio", status: "INACTIVE", joined: "2026-08-22", lastLogin: "18d ago" },
];

export const MOCK_ORGANIZATIONS = [
  { id: "o1", name: "Acme Corp", slug: "acme-corp", owner: "Alex Morgan", email: "ops@acme.io", members: 24, plan: "Professional", status: "ACTIVE", verification: "VERIFIED", created: "2026-08-10" },
  { id: "o2", name: "Vanguard Co", slug: "vanguard-co", owner: "Priya Nair", email: "admin@vanguard.co", members: 14, plan: "Enterprise", status: "ACTIVE", verification: "VERIFIED", created: "2026-09-02" },
  { id: "o3", name: "Meridian Health", slug: "meridian-health", owner: "Elena Rostova", email: "team@meridian.io", members: 9, plan: "Starter", status: "ACTIVE", verification: "PENDING", created: "2026-11-12" },
  { id: "o4", name: "Northlight Studio", slug: "northlight-studio", owner: "Rohan Verma", email: "hello@northlight.dev", members: 6, plan: "Starter", status: "SUSPENDED", verification: "REJECTED", created: "2026-10-05" },
];

export const MOCK_EMPLOYEES = [
  { id: "e1", name: "Elena Rostova", email: "elena@meridian.io", org: "Meridian Health", dept: "Sales", role: "Sales Executive", status: "ACTIVE", joined: "2026-11-15" },
  { id: "e2", name: "Maya Patel", email: "maya@acme.io", org: "Acme Corp", dept: "Marketing", role: "Manager", status: "ACTIVE", joined: "2026-09-21" },
  { id: "e3", name: "Liam Brooks", email: "liam@vanguard.co", org: "Vanguard Co", dept: "Support", role: "Support Lead", status: "ACTIVE", joined: "2026-10-08" },
  { id: "e4", name: "Noah Kim", email: "noah@acme.io", org: "Acme Corp", dept: "Sales", role: "Sales Executive", status: "PENDING", joined: "2026-12-01" },
];

export const MOCK_SUBSCRIPTIONS = [
  { id: "s1", org: "Acme Corp", plan: "Professional", interval: "Monthly", amount: "$49", status: "ACTIVE", renews: "2027-01-10" },
  { id: "s2", org: "Vanguard Co", plan: "Enterprise", interval: "Yearly", amount: "$1,990", status: "ACTIVE", renews: "2027-09-02" },
  { id: "s3", org: "Meridian Health", plan: "Starter", interval: "Monthly", amount: "$19", status: "TRIALING", renews: "2026-12-30" },
  { id: "s4", org: "Northlight Studio", plan: "Starter", interval: "Monthly", amount: "$19", status: "CANCELLED", renews: "—" },
];

export const MOCK_PLANS = [
  { name: "Starter", price: "$19 / mo", users: "Up to 5", contacts: "2,500", ai: "100 req/mo", active: 148 },
  { name: "Professional", price: "$49 / mo", users: "Up to 25", contacts: "25,000", ai: "2,000 req/mo", active: 176 },
  { name: "Enterprise", price: "Custom", users: "Unlimited", contacts: "Unlimited", ai: "Unlimited", active: 38 },
];

export const MOCK_TICKETS = [
  { id: "TK-1042", subject: "SSO metadata upload issue", org: "Vanguard Co", category: "TECHNICAL", priority: "HIGH", status: "OPEN", created: "2026-12-25" },
  { id: "TK-1041", subject: "Invoice PDF download blank", org: "Acme Corp", category: "BILLING", priority: "MEDIUM", status: "IN_PROGRESS", created: "2026-12-24" },
  { id: "TK-1040", subject: "Add extra seats to workspace", org: "Meridian Health", category: "ACCOUNT", priority: "LOW", status: "RESOLVED", created: "2026-12-22" },
];

export const MOCK_SECURITY_EVENTS = [
  { id: "se1", event: "FAILED_LOGIN", email: "david.lee@example.com", ip: "103.21.14.9", status: "FAILED", time: "18m ago" },
  { id: "se2", event: "LOGIN", email: "admin@kairo.io", ip: "10.0.1.4", status: "SUCCESS", time: "42m ago" },
  { id: "se3", event: "PASSWORD_RESET", email: "alex@acme.io", ip: "192.168.1.24", status: "SUCCESS", time: "3h ago" },
  { id: "se4", event: "ACCOUNT_LOCKED", email: "david.lee@example.com", ip: "103.21.14.9", status: "SUCCESS", time: "6d ago" },
];

export const MOCK_AUDIT_LOGS = [
  { id: "al1", actor: "Root Admin", action: "ORGANIZATION_VERIFIED", resource: "Northlight Studio", status: "SUCCESS", time: "2026-12-26 09:40 UTC" },
  { id: "al2", actor: "Root Admin", action: "USER_SUSPENDED", resource: "david.lee@example.com", status: "SUCCESS", time: "2026-12-25 17:15 UTC" },
  { id: "al3", actor: "Root Admin", action: "SETTINGS_SECURITY_UPDATED", resource: "PlatformSettings", status: "SUCCESS", time: "2026-12-25 11:02 UTC" },
];

export const MOCK_SYSTEM_SERVICES = [
  { id: "backend", name: "Backend API", status: "Awaiting integration", latency: "—" },
  { id: "database", name: "Database (MongoDB)", status: "Awaiting integration", latency: "—" },
  { id: "api", name: "API Monitoring", status: "Awaiting integration", latency: "—" },
  { id: "email", name: "Email Service (SMTP)", status: "Awaiting integration", latency: "—" },
  { id: "storage", name: "Cloud Storage", status: "Awaiting integration", latency: "—" },
  { id: "errors", name: "Error Logs", status: "Awaiting integration", latency: "—" },
];

export const DEFAULT_ADMIN_SETTINGS = {
  platformName: "Kairo CRM",
  supportEmail: "support@kairo.io",
  defaultTimezone: "Asia/Kolkata",
  maintenanceMode: false,
  individualRegistration: true,
  organizationRegistration: true,
  emailVerificationRequired: true,
  aiInsightsEnabled: true,
  securityAlertsEnabled: true,
};

