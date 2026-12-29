# Aqari AI — REST API Endpoints

> Base path: `/api/v1` | Format: `application/json` | Auth: Bearer JWT + RBAC

## Existing Starter Endpoints (Other Team Modules)

| Module | Method | Route | Access / Roles | Status |
| :--- | :--- | :--- | :--- | :--- |
| auth | POST | `/auth/register` | Public | TODO |
| auth | POST | `/auth/login` | Public | TODO |
| auth | POST | `/auth/refresh` | Authenticated | TODO |
| auth | POST | `/auth/logout` | Authenticated | TODO |
| users | GET | `/users/me` | Authenticated | TODO |
| users | GET | `/users` | ADMIN | TODO |
| properties | GET | `/properties` | Public | TODO |
| properties | GET | `/properties/:id` | Public | TODO |
| properties | POST | `/properties` | OWNER, BROKER, ADMIN | TODO |
| inquiries | POST | `/inquiries` | Authenticated | TODO |
| inquiries | GET | `/inquiries` | RBAC-scoped | TODO |
| favorites | GET | `/favorites` | Authenticated | TODO |
| favorites | POST | `/favorites/:propertyId` | Authenticated | TODO |
| ai-valuation | POST | `/ai-valuation/estimate` | Authenticated | TODO |
| reports | GET | `/reports` | ADMIN | TODO |
| audit-logs | GET | `/audit-logs` | ADMIN | TODO |
| dashboard | GET | `/dashboard/summary` | OWNER, BROKER, ADMIN | TODO |

## Module 06 — Brokers, Developers & Development Projects (Implemented)

### Brokers (`/api/v1/brokers`)

| Method | Route | Access / Roles | Ownership Check | Description |
| :--- | :--- | :--- | :--- | :--- |
| GET | `/brokers` | Public | Approved only | Directory of approved brokers (supports `search`, `city`, `page`, `limit`). |
| GET | `/brokers/:id` | Public | Approved only | Public broker profile details. |
| GET | `/brokers/me/profile` | BROKER, ADMIN | Authenticated user | Get current broker profile (creates pending profile if missing). |
| PATCH | `/brokers/me/profile` | BROKER, ADMIN | Self only | Update profile image, full name, contact info, bio, years of experience, service areas, specializations, license. Cannot change `approvalStatus`. |
| GET | `/brokers/me/dashboard` | BROKER, ADMIN | Self only | Dashboard KPIs: `managedProperties`, `publishedListings`, `pendingReview`, `totalInquiries`, `activeClients`, `activeInquiries`, `aiRecommendationsCount`, `publishedRate`, `aiDisclaimer`. |
| GET | `/brokers/me/properties` | BROKER, ADMIN | Self only | List managed properties with `search`, `status` (`ALL`, `PUBLISHED`, `PENDING`, `PAUSED`, `DRAFT`, `ARCHIVED`, `AI_RECOMMENDED`), pagination. |
| POST | `/brokers/me/properties` | BROKER, ADMIN | Assigned to self | Create a new managed listing (non-admins start as `DRAFT` or `PENDING`). |
| GET | `/brokers/me/properties/:propertyId` | BROKER, ADMIN | Managed by self | View managed property details with linked inquiries. |
| PATCH | `/brokers/me/properties/:propertyId` | BROKER, ADMIN | Managed by self | Update managed property fields or status (`PAUSED`, `PUBLISHED`, `PENDING`, `ARCHIVED`) with transition validation. |
| GET | `/brokers/me/inquiries` | BROKER, ADMIN | Broker's listings | Retrieve inquiries for managed properties (`search`, `status`, pagination). |
| PATCH | `/brokers/me/inquiries/:inquiryId/status` | BROKER, ADMIN | Broker's listings | Update client inquiry status (`NEW`, `OPEN`, `SCHEDULED`, `FOLLOW_UP`, `CLOSED`). |
| PATCH | `/brokers/:id/profile` | BROKER, ADMIN | `BrokerOwnershipGuard` + service | Update broker profile by ID. |
| PATCH | `/brokers/:id/approval` | ADMIN | Admin only | Approve, reject, or suspend a broker profile. |

### Developers (`/api/v1/developers`)

| Method | Route | Access / Roles | Ownership Check | Description |
| :--- | :--- | :--- | :--- | :--- |
| GET | `/developers` | Public | Approved only | Directory of approved developers. |
| GET | `/developers/:id` | Public | Approved only | Public developer profile details. |
| GET | `/developers/me/profile` | DEVELOPER, ADMIN | Authenticated user | Get current developer profile. |
| PATCH | `/developers/me/profile` | DEVELOPER, ADMIN | Self only | Update company name, logo, description, contact info, website, address, WAFI license. Cannot self-approve. |
| GET | `/developers/me/dashboard` | DEVELOPER, ADMIN | Self only | KPIs: `totalProjects`, `activeProjects`, `underConstructionProjects`, `totalProperties`, `totalUnits`, `availableUnits`, `publishedProperties`, `publishedRate`, `totalInquiries`, `todayInquiries`, `avgResponseMinutes`, indicative `demandInsights`. |
| GET | `/developers/me/inquiries` | DEVELOPER, ADMIN | Developer's projects/units | List inquiries across all developer projects and properties (`search`, `status`, `projectId`, pagination). |
| PATCH | `/developers/me/inquiries/:inquiryId/status` | DEVELOPER, ADMIN | Developer's projects/units | Update inquiry status. |
| PATCH | `/developers/:id/profile` | DEVELOPER, ADMIN | `DeveloperOwnershipGuard` + service | Update developer profile by ID. |
| PATCH | `/developers/:id/approval` | ADMIN | Admin only | Approve, reject, or suspend a developer profile. |

### Development Projects (`/api/v1/projects`)

| Method | Route | Access / Roles | Ownership Check | Description |
| :--- | :--- | :--- | :--- | :--- |
| GET | `/projects` | Public | Public statuses | List published/active projects (`ACTIVE`, `UNDER_CONSTRUCTION`, `READY`, `SOLD_OUT`). |
| GET | `/projects/:id` | Public | Public statuses | View published project details. |
| GET | `/projects/:id/properties` | Public | Public project | List published properties belonging to a published project. |
| GET | `/projects/mine` | DEVELOPER, ADMIN | Authenticated developer | List developer's own portfolio across all statuses (`ALL`, `DRAFT_PENDING`, `PUBLISHED`, `REJECTED`, `INACTIVE`, or exact status). |
| POST | `/projects` | DEVELOPER, ADMIN | Linked to self | Create a new development project (non-admins default to `DRAFT`/`PLANNING`/`PENDING`). |
| GET | `/projects/:id/manage` | DEVELOPER, ADMIN | `ProjectOwnershipGuard` + service | View full project details including drafts and review notes. |
| PATCH | `/projects/:id` | DEVELOPER, ADMIN | `ProjectOwnershipGuard` + service | Update project metadata, inventory counts (`availableUnits <= totalUnits`), status. |
| PATCH | `/projects/:id/status` | DEVELOPER, ADMIN | `ProjectOwnershipGuard` + service | Transition project status (submit for review, toggle visibility, archive). |
| DELETE | `/projects/:id` | DEVELOPER, ADMIN | `ProjectOwnershipGuard` + service | Delete a project owned by the developer (associated properties are unlinked via `SetNull`). |
| GET | `/projects/:id/manage/properties` | DEVELOPER, ADMIN | `ProjectOwnershipGuard` + service | View all properties (including drafts) associated with the project. |
| POST | `/projects/:id/properties` | DEVELOPER, ADMIN | `ProjectOwnershipGuard` + service | Create a new property inside the project OR link an existing owned property (`existingPropertyId`). |
| PATCH | `/projects/:id/properties/:propertyId` | DEVELOPER, ADMIN | `ProjectOwnershipGuard` + service | Update a property belonging to the project. |
| DELETE | `/projects/:id/properties/:propertyId` | DEVELOPER, ADMIN | `ProjectOwnershipGuard` + service | Unlink a property from the project. |
| GET | `/projects/:id/inquiries` | DEVELOPER, ADMIN | `ProjectOwnershipGuard` + service | View all inquiries for the project and its associated properties. |
