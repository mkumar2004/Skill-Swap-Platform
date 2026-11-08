# AI-Powered Multi-Tenant CRM SaaS

A production-oriented CRM SaaS architecture built with **Node.js,
Express.js, MongoDB, and Mongoose**, with a frontend built using
**React + Vite**. The platform supports multiple organizations
(tenants), role-based access control, CRM workflows, AI-powered
insights, and SaaS subscription management.

> **Architecture principle:** Every organization-owned record must be
> scoped to its `organization` ID. The backend must derive the
> organization from the authenticated user/session and must never trust
> a tenant ID supplied by the frontend.

------------------------------------------------------------------------

## Table of Contents

1.  [Project Overview](#project-overview)
2.  [Technology Stack](#technology-stack)
3.  [Model Inventory](#model-inventory)
4.  [Database Relationships](#database-relationships)
5.  [Model Responsibilities and Key
    Fields](#model-responsibilities-and-key-fields)
6.  [Multi-Tenant Data Isolation](#multi-tenant-data-isolation)
7.  [Role-Based Access Control](#role-based-access-control)
8.  [AI and RAG Architecture](#ai-and-rag-architecture)
9.  [Subscription and Usage
    Architecture](#subscription-and-usage-architecture)
10. [Recommended Project Structure](#recommended-project-structure)
11. [Implementation Order](#implementation-order)
12. [Production Checklist](#production-checklist)

------------------------------------------------------------------------

## Project Overview

This project is a multi-tenant AI CRM platform. A company creates an
organization, invites employees, assigns roles and departments, and
manages its customers, leads, contacts, deals, tasks, and activities.

AI capabilities can: - Maintain AI assistant conversation history. -
Generate customer and sales insights. - Score and prioritize leads. -
Recommend sales actions. - Answer questions using company-specific
knowledge through RAG. - Trigger configured CRM automations.

SaaS capabilities can: - Offer Free, Starter, Professional, and
Enterprise plans. - Associate each organization with a subscription. -
Track API, AI, token, and storage usage. - Maintain audit trails. -
Connect third-party services.

## Technology Stack

  -----------------------------------------------------------------------
  Layer                               Technology
  ----------------------------------- -----------------------------------
  Frontend                            React + Vite

  Backend                             Node.js + Express.js

  Database                            MongoDB

  ODM                                 Mongoose

  Authentication                      Secure session or JWT-based
                                      authentication

  Authorization                       Role-Based Access Control (RBAC)

  AI integration                      LLM provider through a backend
                                      service

  RAG / vector search                 Qdrant (or another selected vector
                                      database)

  File storage                        Object storage such as S3 or
                                      Cloudinary

  Background jobs                     Queue/worker system for AI
                                      processing and automations
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## Model Inventory

The architecture contains **27 planned Mongoose models**, grouped into
four modules.

### 1. Authentication and Organization Models

  Model            Purpose
  ---------------- ----------------------------------------------
  `User`           Login identity and organization membership
  `Organization`   Tenant/company using the CRM SaaS
  `Profile`        Employee profile information
  `Department`     Organization-specific departments
  `Invitation`     Invitations sent to new organization members
  `Role`           Organization-specific roles
  `Permission`     Permission catalog used by roles

### 2. CRM Core Models

  -----------------------------------------------------------------------
  Model                               Purpose
  ----------------------------------- -----------------------------------
  `Account`                           A customer business/company managed
                                      by a CRM tenant

  `Contact`                           An individual person associated
                                      with a customer account

  `Lead`                              A potential customer or sales
                                      prospect

  `Pipeline`                          Sales process and its stages

  `Deal`                              A sales opportunity moving through
                                      a pipeline

  `Task`                              Follow-up work assigned to
                                      employees

  `Activity`                          Calls, emails, meetings, and other
                                      customer interactions

  `Note`                              Notes attached to CRM records

  `Meeting`                           Scheduled customer or internal
                                      meetings
  -----------------------------------------------------------------------

### 3. AI-Powered CRM Models

  Model              Purpose
  ------------------ ---------------------------------------------
  `AIConversation`   AI assistant conversation history
  `AIInsight`        AI-generated customer and sales insights
  `LeadScore`        AI-generated lead score and scoring factors
  `Recommendation`   AI-suggested sales actions
  `KnowledgeBase`    Company-specific knowledge source metadata
  `Automation`       Configurable CRM workflow definitions

### 4. SaaS Management Models

  -----------------------------------------------------------------------
  Model                               Purpose
  ----------------------------------- -----------------------------------
  `Plan`                              Available SaaS plans and their
                                      limits

  `Subscription`                      Plan subscribed to by an
                                      organization

  `Usage`                             API, AI, token, and storage usage
                                      counters

  `AuditLog`                          Records important user and system
                                      actions

  `Integration`                       Third-party service connection
                                      metadata and encrypted credentials
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## Database Relationships

### High-level relationship map

``` mermaid
flowchart TD
    O[Organization]
    U[User]
    P[Profile]
    D[Department]
    I[Invitation]
    R[Role]
    PM[Permission]

    O --> U
    O --> D
    O --> I
    O --> R
    U --> P
    U --> R
    U --> D
    R --> PM

    O --> A[Account]
    O --> C[Contact]
    O --> L[Lead]
    O --> PL[Pipeline]
    O --> DE[Deal]
    O --> T[Task]
    O --> AC[Activity]
    O --> N[Note]
    O --> M[Meeting]

    A --> C
    L --> DE
    PL --> DE
    C --> DE

    O --> AIC[AIConversation]
    O --> AI[AIInsight]
    O --> LS[LeadScore]
    O --> REC[Recommendation]
    O --> KB[KnowledgeBase]
    O --> AUTO[Automation]

    O --> SUB[Subscription]
    PLAN[Plan] --> SUB
    O --> USE[Usage]
    O --> AUD[AuditLog]
    O --> INT[Integration]
```

### Important relationship decisions

-   `Organization` is the tenant using this CRM product.
-   `Account` is a customer company managed by a tenant. Do not confuse
    `Account` with `Organization`.
-   One organization has many users, departments, CRM records, AI
    records, audit logs, and integrations.
-   A user has one profile and belongs to an organization in this
    initial membership model.
-   A profile references a department. Department membership can be
    queried from users/profiles; avoid maintaining a duplicate
    `employees` array unless there is a specific performance
    requirement.
-   A role references permissions. A user references a role.
-   An invitation should reference a `Role` document, rather than a
    hard-coded role enum, if organization admins can create custom
    roles.
-   A deal belongs to a pipeline and can be associated with a lead,
    contact, and/or account.
-   AI insight and recommendation records can use `refPath` to refer to
    supported CRM entity types.
-   `Plan` is a platform-level catalog. `Subscription` links an
    organization to a plan.

------------------------------------------------------------------------

## Model Responsibilities and Key Fields

The following is the intended schema blueprint. Field names can be
adapted as implementation evolves. The exact Mongoose schema should
enforce validation, indexes, and tenant ownership.

### Authentication and Organization

#### `User`

Stores authentication identity and organization membership.

Suggested fields: - `name` - `email` (required, lowercase, trimmed) -
`passwordHash` (never store a plain-text password) - `organization` →
`Organization` - `role` → `Role` - `isActive` - `emailVerifiedAt` -
`lastLoginAt`

Recommended indexes: - Unique normalized email, depending on the chosen
account model. - `{ organization: 1, isActive: 1 }`.

> If the product later supports one user belonging to multiple
> organizations, introduce a separate `Membership` model rather than
> keeping a single `organization` and `role` on `User`.

#### `Organization`

Represents a tenant/company using the CRM.

Suggested fields: - `name`, `slug` - `logo`, `description` - `email`,
`phoneNo`, `website` - `address` (`street`, `city`, `state`, `country`,
`postalCode`) - `industry`, `companySize` - `timezone` - `status`
(`active`, `suspended`, `pending`) - `subscriptionPlan` (optional
display/cache field; `Subscription` should be the billing source of
truth)

Recommended indexes: - Unique `slug`. - Unique or appropriately scoped
organization email, depending on signup requirements.

#### `Profile`

Stores employee-specific information separate from authentication
credentials.

Suggested fields: - `user` → `User` (required, unique) - `bio` -
`phoneNo` - `department` → `Department` - `location` (`city`, `state`,
`country`) - `language`

#### `Department`

Stores departments created within an organization.

Suggested fields: - `organization` → `Organization` - `name` -
`description` - `manager` → `User` (optional) - `isActive`

Recommended unique index: `{ organization: 1, name: 1 }`.

Do not store both `manager` and an `employees` array by default. Query
department members through the profile or membership relationship.

#### `Invitation`

Tracks invitations to join an organization.

Suggested fields: - `organization` → `Organization` - `email` -
`invitedBy` → `User` - `department` → `Department` (optional) - `role` →
`Role` - `tokenHash` (store a hash, not the raw invitation token) -
`status` (`pending`, `accepted`, `expired`, `revoked`) - `expiresAt` -
`acceptedAt`

Security: - Generate high-entropy random invitation tokens. - Store only
a cryptographic hash of the token. - Verify the accepting user's email
matches the invitation. - Check status and expiry in the acceptance
endpoint; do not rely only on MongoDB TTL deletion. - Verify that the
invited role and department belong to the same organization.

#### `Role`

Stores organization-specific roles.

Suggested fields: - `organization` → `Organization` - `name` -
`description` - `permissions` → array of `Permission` references -
`isSystemRole` - `isActive`

Recommended unique index: `{ organization: 1, name: 1 }`.

#### `Permission`

A permission catalog, typically seeded and shared across organizations.

Suggested fields: - `name` (for example, `leads.create`) - `resource`
(for example, `leads`) - `action` (`create`, `read`, `update`, `delete`,
`manage`, `export`, `assign`) - `description`

Example permission names: - `leads.create` - `leads.read` -
`leads.update` - `leads.delete` - `contacts.read` - `deals.manage` -
`users.invite` - `reports.export`

### CRM Core

#### `Account`

Represents a customer business/company (not the SaaS tenant).

Suggested fields: - `organization` → `Organization` - `name` -
`website` - `industry` - `companySize` - `phone` - `email` - `address` -
`owner` → `User` - `createdBy` → `User` - `status`

#### `Contact`

Represents an individual person.

Suggested fields: - `organization` → `Organization` - `account` →
`Account` (optional) - `firstName`, `lastName` - `email`, `phone` -
`jobTitle` - `owner` → `User` - `source` - `status`

#### `Lead`

Represents a potential customer before or during qualification.

Suggested fields: - `organization` → `Organization` - `firstName`,
`lastName` - `email`, `phone` - `companyName` - `source` - `status` -
`owner` → `User` - `score` (optional cached display value; score history
belongs in `LeadScore`) - `convertedAt` - `convertedContact` → `Contact`
(optional) - `convertedAccount` → `Account` (optional)

#### `Pipeline`

Defines an organization's sales process.

Suggested fields: - `organization` → `Organization` - `name` -
`description` - `stages` (ordered stage definitions with name, order,
probability, and status) - `isDefault` - `isActive`

#### `Deal`

Represents a sales opportunity.

Suggested fields: - `organization` → `Organization` - `title` -
`account` → `Account` - `contact` → `Contact` - `lead` → `Lead`
(optional) - `pipeline` → `Pipeline` - `stage` (stage identifier/name
belonging to the pipeline) - `amount`, `currency` -
`expectedCloseDate` - `owner` → `User` - `status` (`open`, `won`,
`lost`)

#### `Task`

Represents follow-up work.

Suggested fields: - `organization` → `Organization` - `title`,
`description` - `assignedTo` → `User` - `createdBy` → `User` -
`relatedTo` and `relatedToModel` (polymorphic CRM reference) - `dueAt` -
`priority` - `status`

#### `Activity`

Stores interactions such as calls, emails, and customer touchpoints.

Suggested fields: - `organization` → `Organization` - `type` (`call`,
`email`, `meeting`, `message`, `other`) - `subject`, `description` -
`performedBy` → `User` - `relatedTo` and `relatedToModel` - `occurredAt`

#### `Note`

Stores notes attached to CRM records.

Suggested fields: - `organization` → `Organization` - `content` -
`createdBy` → `User` - `relatedTo` and `relatedToModel` - `visibility`
(for example, private or organization-wide)

#### `Meeting`

Stores scheduled meetings.

Suggested fields: - `organization` → `Organization` - `title`,
`agenda` - `startAt`, `endAt` - `attendees` (user/contact references) -
`relatedTo` and `relatedToModel` - `createdBy` → `User` - `status`

### AI-Powered CRM

#### `AIConversation`

Stores AI chat sessions and messages.

Suggested fields: - `organization` → `Organization` - `user` → `User` -
`title` - `messages` (role, content, timestamp) - `context` (optional
lead/contact/deal references) - `model` - `isArchived`

For large or long-running conversations, move messages to a separate
`AIMessage` collection to avoid unbounded document growth.

#### `AIInsight`

Stores AI-generated customer and sales insights.

Suggested fields: - `organization` → `Organization` - `relatedTo` +
`relatedToModel` (Lead, Contact, Account, or Deal) - `insightType` -
`title`, `description` - `confidence` (0--1, optional) - `priority` -
`status` - `generatedAt`, `expiresAt`

#### `LeadScore`

Stores lead scoring results and history.

Suggested fields: - `organization` → `Organization` - `lead` → `Lead` -
`score` (0--100) - `category` (`cold`, `warm`, `hot`) - `factors`
(factor name, impact, explanation) - `explanation` - `modelVersion` -
`scoredAt`

Keep historical scoring records; query the latest record for the current
score.

#### `Recommendation`

Stores AI-suggested actions.

Suggested fields: - `organization` → `Organization` - `relatedTo` +
`relatedToModel` - `type` (`follow_up`, `send_email`,
`schedule_meeting`, `upsell`, `cross_sell`, etc.) - `title`,
`description` - `priority` - `suggestedAction` - `status` (`pending`,
`accepted`, `rejected`, `completed`) - `dueAt`

#### `KnowledgeBase`

Stores metadata for company-specific knowledge sources.

Suggested fields: - `organization` → `Organization` - `name`,
`description` - `sourceType` (`pdf`, `docx`, `txt`, `url`, `manual`) -
`sourceUrl`, `fileName` - `status` (`pending`, `processing`, `ready`,
`failed`) - `chunkCount` - `vectorStore` (provider and collection
metadata) - `uploadedBy` → `User` - `lastSyncedAt` - `isActive`

Store actual chunks and embeddings separately (for example, in a
`KnowledgeChunk` collection or Qdrant). Do not put a large
embedding/chunk array into one `KnowledgeBase` document.

#### `Automation`

Stores workflow definitions, not arbitrary executable code.

Suggested fields: - `organization` → `Organization` - `name`,
`description` - `trigger` (event and validated conditions) - `actions`
(typed action and validated config) - `isActive` - `createdBy` →
`User` - `lastExecutedAt` - `executionCount`

Run automations through a controlled backend worker/queue. Validate each
trigger and action configuration against an allowlist.

### SaaS Management

#### `Plan`

Platform-level catalog of subscription plans.

Suggested fields: - `name` (`free`, `starter`, `professional`,
`enterprise`) - `description` - `price` (`amount`, `currency`) -
`billingInterval` - `limits` (users, contacts, leads, AI requests,
storage) - `features` - `isActive` - `isPublic`

Plan limits should be enforced by backend services, not just displayed
in the UI.

#### `Subscription`

Links an organization to a plan.

Suggested fields: - `organization` → `Organization` - `plan` → `Plan` -
`status` (`trialing`, `active`, `past_due`, `cancelled`, `expired`,
`incomplete`) - `billingInterval` - `currentPeriodStart`,
`currentPeriodEnd` - `trialEndsAt` - `cancelAtPeriodEnd`,
`cancelledAt` - `paymentProvider` - `providerCustomerId`,
`providerSubscriptionId`

A unique organization index is suitable if the application stores one
current subscription document per tenant. If retaining subscription
history in this collection, use a different indexing strategy and define
how the current subscription is selected.

#### `Usage`

Stores usage counters per organization and billing period.

Suggested fields: - `organization` → `Organization` - `periodStart`,
`periodEnd` - `metrics` (`apiRequests`, `aiRequests`, `inputTokens`,
`outputTokens`, `storageBytes`, `activeUsers`)

Recommended unique index: `{ organization: 1, periodStart: 1 }`.

Use atomic MongoDB updates such as `$inc` for concurrent counters. For
high-volume or billing-critical metering, consider an append-only
usage-event ledger with idempotency keys and aggregate counters.

#### `AuditLog`

Records important user and system actions.

Suggested fields: - `organization` → `Organization` - `actor` → `User`
(optional for system actions) - `action` - `resourceType`,
`resourceId` - `changes`, `metadata` - `ipAddress`, `userAgent`,
`requestId` - `createdAt`

Audit logs should be append-only from normal application routes. Never
log passwords, raw tokens, API keys, or other secrets.

#### `Integration`

Stores third-party integration metadata.

Suggested fields: - `organization` → `Organization` - `provider`
(`google`, `slack`, `whatsapp`, `razorpay`, `stripe`, etc.) - `name` -
`externalAccountId` - encrypted credentials - `scopes` - `config` -
`status` - `connectedBy` → `User` - `tokenExpiresAt`, `lastSyncedAt`,
`lastError`

Encrypt credentials at the application/service layer. Keep encryption
keys outside MongoDB in environment secrets or a managed secret store.
Do not expose credentials in API responses.

------------------------------------------------------------------------

## Multi-Tenant Data Isolation

Every tenant-owned collection should include:

``` js
organization: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "Organization",
  required: true,
  index: true
}
```

Example query:

``` js
const leads = await Lead.find({
  organization: req.user.organization
});
```

Do not do this:

``` js
// Unsafe: organization comes directly from an untrusted client request.
const leads = await Lead.find({
  organization: req.body.organizationId
});
```

For every create, read, update, and delete operation: 1. Authenticate
the user. 2. Resolve their organization from the verified session/token
and database membership. 3. Check the user's permission for the
requested action. 4. Scope the database query by that organization. 5.
Validate that referenced documents (lead, contact, department, role,
etc.) belong to the same organization. 6. Avoid returning cross-tenant
records or leaking whether another tenant's IDs exist.

For updates and deletes, include the tenant condition in the query
itself:

``` js
const updatedLead = await Lead.findOneAndUpdate(
  {
    _id: req.params.leadId,
    organization: req.user.organization
  },
  { $set: validatedUpdates },
  { new: true, runValidators: true }
);
```

------------------------------------------------------------------------

## Role-Based Access Control

Use this relationship:

``` text
User → Role → Permission
```

Example: - Sales employee: read/create/update assigned leads and
contacts. - Sales manager: manage team leads, deals, and assignments. -
Organization admin: manage organization settings, users, departments,
and billing. - Platform super-admin: platform-level operations, separate
from tenant-admin roles.

Important rules: - Never trust role names or permission arrays submitted
by the frontend. - Resolve role permissions on the backend. - Check both
permission and tenant ownership. - Prevent organization admins from
granting platform-level super-admin access. - Seed the global permission
catalog in a controlled migration/seed script.

------------------------------------------------------------------------

## AI and RAG Architecture

Suggested document ingestion flow:

``` mermaid
flowchart TD
    U[Company uploads document]
    K[Create KnowledgeBase record]
    P[Background processing]
    E[Extract text]
    C[Split into chunks]
    V[Generate embeddings]
    Q[Store vectors in Qdrant]
    R[Retrieve relevant chunks]
    L[Send context to LLM]
    A[Return grounded answer]

    U --> K --> P --> E --> C --> V --> Q
    Q --> R --> L --> A
```

Each vector/chunk must carry tenant metadata such as `organizationId`
and `knowledgeBaseId`. Retrieval must filter by the authenticated
organization's ID. A vector search without tenant filtering can expose
another company's knowledge.

AI outputs should be treated as suggestions. Validate generated data
before writing it to CRM collections, and require appropriate user
permission/confirmation for consequential actions.

------------------------------------------------------------------------

## Subscription and Usage Architecture

``` text
Plan
  |
  v
Subscription <--- Organization
  |
  v
Plan limits checked by backend
  |
  +--> API usage
  +--> AI request/token usage
  +--> Storage usage
  +--> User/contact/lead limits
```

Recommended flow: 1. Organization selects a plan. 2. Backend creates or
updates the subscription through the payment provider. 3. Verify
payment-provider webhooks using the provider's signature verification.
4. Update subscription status only from trusted backend/webhook flows.
5. Check plan limits in backend services before allowing metered
actions. 6. Record usage atomically and make billing events idempotent.
7. Keep invoices and payment transactions in dedicated models if billing
history is required.

------------------------------------------------------------------------

## Recommended Project Structure

``` text
backend/
├── src/
│   ├── config/
│   │   ├── database.js
│   │   └── env.js
│   ├── models/
│   │   ├── User.js
│   │   ├── Organization.js
│   │   ├── Profile.js
│   │   ├── Department.js
│   │   ├── Invitation.js
│   │   ├── Role.js
│   │   ├── Permission.js
│   │   ├── Account.js
│   │   ├── Contact.js
│   │   ├── Lead.js
│   │   ├── Pipeline.js
│   │   ├── Deal.js
│   │   ├── Task.js
│   │   ├── Activity.js
│   │   ├── Note.js
│   │   ├── Meeting.js
│   │   ├── AIConversation.js
│   │   ├── AIInsight.js
│   │   ├── LeadScore.js
│   │   ├── Recommendation.js
│   │   ├── KnowledgeBase.js
│   │   ├── Automation.js
│   │   ├── Plan.js
│   │   ├── Subscription.js
│   │   ├── Usage.js
│   │   ├── AuditLog.js
│   │   └── Integration.js
│   ├── controllers/
│   ├── routes/
│   ├── middleware/
│   ├── services/
│   │   ├── ai/
│   │   ├── billing/
│   │   ├── integrations/
│   │   └── automation/
│   ├── jobs/
│   ├── validators/
│   ├── utils/
│   └── app.js
└── server.js
```

------------------------------------------------------------------------

## Implementation Order

Build and test incrementally rather than creating all models and routes
at once.

  -----------------------------------------------------------------------
  Phase                               Models / Work
  ----------------------------------- -----------------------------------
  1\. Tenant foundation               Organization, User, Profile

  2\. Access management               Permission, Role, Department,
                                      Invitation

  3\. CRM foundation                  Account, Contact, Lead

  4\. Sales management                Pipeline, Deal

  5\. Daily CRM operations            Task, Activity, Note, Meeting

  6\. AI capabilities                 AIConversation, AIInsight,
                                      LeadScore, Recommendation

  7\. Company knowledge               KnowledgeBase, chunk storage,
                                      embeddings, RAG retrieval

  8\. Workflow automation             Automation, background worker,
                                      execution logs

  9\. SaaS management                 Plan, Subscription, Usage

  10\. Security and integrations      AuditLog, Integration, webhook and
                                      OAuth flows
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## Production Checklist

### Database and tenant isolation

-   [ ] Add `organization` to every tenant-owned model.
-   [ ] Add compound indexes for common tenant-scoped queries.
-   [ ] Validate referenced documents belong to the same organization.
-   [ ] Use pagination for list endpoints.
-   [ ] Avoid unbounded arrays in MongoDB documents.
-   [ ] Define retention and archival policies.

### Authentication and authorization

-   [ ] Hash passwords with a modern password-hashing algorithm.
-   [ ] Implement secure access and refresh token/session handling.
-   [ ] Enforce RBAC on the backend.
-   [ ] Verify organization membership on every protected request.
-   [ ] Rate-limit authentication and sensitive endpoints.
-   [ ] Protect invitation and password-reset tokens.

### AI and automation

-   [ ] Keep provider API keys on the backend.
-   [ ] Filter RAG/vector retrieval by organization.
-   [ ] Validate AI-generated structured output.
-   [ ] Track AI requests and token usage.
-   [ ] Run long AI and automation jobs in background workers.
-   [ ] Make automation execution idempotent where possible.
-   [ ] Require authorization/confirmation for consequential actions.

### SaaS billing and integrations

-   [ ] Verify payment webhook signatures.
-   [ ] Make webhook processing idempotent.
-   [ ] Enforce plan limits on the backend.
-   [ ] Encrypt third-party credentials.
-   [ ] Never log secrets or payment credentials.
-   [ ] Keep audit records for sensitive changes.

### Testing and operations

-   [ ] Add schema validation and API integration tests.
-   [ ] Add cross-tenant isolation tests for every major resource.
-   [ ] Test concurrent usage-counter updates.
-   [ ] Add structured logs and error monitoring.
-   [ ] Back up MongoDB and test restore procedures.
-   [ ] Use environment variables/secret management for credentials.

------------------------------------------------------------------------

## Important Design Notes

1.  **This README is the consolidated architecture and schema
    blueprint**, not a claim that all 27 models have already been
    implemented or tested.
2.  The previously discussed `Profile.department` enum should be
    replaced with a `Department` ObjectId reference when departments are
    configurable per organization.
3.  If custom roles are supported, `Invitation.role` should reference
    `Role`, not use a fixed role enum.
4.  `Permission` can be a shared global catalog; `Role` remains
    organization-scoped.
5.  `Organization.subscriptionPlan` should not become a competing
    billing source of truth. Use `Subscription.plan` for actual
    subscription state.
6.  Add supporting models such as `KnowledgeChunk`, `AIMessage`,
    `Invoice`, `Payment`, or `UsageEvent` only when the implementation
    requires them.

------------------------------------------------------------------------

## License

Add your project's chosen license here.
