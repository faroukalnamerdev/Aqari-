# Aqari AI — REST API Endpoints Specification

> Base path: `/api/v1` | Format: `application/json` | Auth: Bearer JWT + Global RBAC  
> Roles: `BUYER`, `OWNER`, `BROKER`, `DEVELOPER`, `ADMIN`

## Standard Response Envelopes

### Success Envelope
```json
{
  "success": true,
  "data": {},
  "timestamp": "2026-12-30T00:00:00.000Z"
}
```

### Error Envelope
```json
{
  "success": false,
  "statusCode": 400,
  "code": "VALIDATION_ERROR",
  "message": "Validation failed",
  "errors": ["email must be an email"],
  "path": "/api/v1/auth/register",
  "timestamp": "2026-12-30T00:00:00.000Z"
}
```

## Endpoints Table

| Module | Method | Route | Access / Roles | Status |
| :--- | :--- | :--- | :--- | :--- |
| system | GET | `/health` | Public | Implemented |
| auth | POST | `/auth/register` | Public (`BUYER`, `OWNER`, `BROKER`, `DEVELOPER`; `ADMIN` blocked) | Implemented |
| auth | POST | `/auth/login` | Public | Implemented |
| auth | POST | `/auth/refresh` | Public (authenticates via `refreshToken` body; rotates token) | Implemented |
| auth | POST | `/auth/logout` | Authenticated (revokes token or `allDevices: true`) | Implemented |
| auth | POST | `/auth/forgot-password` | Public (non-enumerating; stores hashed reset token) | Implemented |
| auth | POST | `/auth/reset-password` | Public (validates token, updates hash, revokes sessions) | Implemented |
| auth | GET | `/auth/me` | Authenticated | Implemented |
| users | GET | `/users/me` | Authenticated | Implemented |
| users | PATCH | `/users/me` | Authenticated | Implemented |
| users | GET | `/users` | `ADMIN` (paginated + `role`, `status`, `search`) | Implemented |
| users | GET | `/users/:id` | `ADMIN` | Implemented |
| users | PATCH | `/users/:id/role` | `ADMIN` (audited; cannot demote self) | Implemented |
| users | PATCH | `/users/:id/status` | `ADMIN` (audited; cannot suspend self; revokes tokens on suspend) | Implemented |
| reports | POST | `/reports` | Authenticated (submit listing report) | Implemented |
| reports | GET | `/reports` | `ADMIN` (paginated + `status`, `propertyId`, `search`) | Implemented |
| reports | GET | `/reports/:id` | `ADMIN` | Implemented |
| reports | PATCH | `/reports/:id` | `ADMIN` (update status/resolution note; audited) | Implemented |
| reports | POST | `/reports/complaints` | Authenticated (submit complaint) | Implemented |
| reports | GET | `/reports/complaints` | `ADMIN` (paginated + `status`, `category`, `search`) | Implemented |
| reports | GET | `/reports/complaints/:id` | `ADMIN` | Implemented |
| reports | PATCH | `/reports/complaints/:id` | `ADMIN` (update status/resolution note; audited) | Implemented |
| audit-logs | GET | `/audit-logs` | `ADMIN` (paginated + `actorId`, `action`, `entityType`, `entityId`, `from`, `to`) | Implemented |
| audit-logs | GET | `/audit-logs/:id` | `ADMIN` | Implemented |
| dashboard | GET | `/dashboard/summary` | `OWNER`, `BROKER`, `DEVELOPER`, `ADMIN` (full stats for `ADMIN`; placeholder for other roles) | Implemented |
| dashboard | GET | `/dashboard/admin/statistics` | `ADMIN` | Implemented |
| dashboard | GET | `/dashboard/admin/properties` | `ADMIN` (moderation queue; paginated + `status`, `search`) | Implemented |
| dashboard | PATCH | `/dashboard/admin/properties/:id/moderate` | `ADMIN` (audited) | Implemented |
| dashboard | GET | `/dashboard/admin/settings` | `ADMIN` | Implemented |
| dashboard | PATCH | `/dashboard/admin/settings/:key` | `ADMIN` (audited) | Implemented |
| properties | GET | `/properties` | Public (`PUBLISHED` only; paginated + filters & sorting) | Implemented |
| properties | GET | `/properties/:id` | Public (`PUBLISHED` only; 404 otherwise) | Implemented |
| properties | GET | `/properties/mine` | `OWNER`, `BROKER`, `DEVELOPER`, `ADMIN` (own listings) | Implemented |
| properties | GET | `/properties/mine/stats` | `OWNER`, `BROKER`, `DEVELOPER`, `ADMIN` (counts + total inquiries) | Implemented |
| properties | GET | `/properties/mine/inquiries` | `OWNER`, `BROKER`, `DEVELOPER`, `ADMIN` (inquiries on own listings) | Implemented |
| properties | GET | `/properties/:id/manage` | Owner or `ADMIN` (edit/review view incl. drafts/rejected) | Implemented |
| properties | GET | `/properties/:id/inquiries` | Owner or `ADMIN` (inquiries for one listing) | Implemented |
| properties | POST | `/properties` | `OWNER`, `BROKER`, `DEVELOPER`, `ADMIN` (`DRAFT` or `PENDING`) | Implemented |
| properties | PATCH | `/properties/:id` | Owner or `ADMIN` | Implemented |
| properties | POST | `/properties/:id/submit` | Owner or `ADMIN` (`DRAFT`/`REJECTED`/`INACTIVE` → `PENDING`) | Implemented |
| properties | PATCH | `/properties/:id/status` | Owner or `ADMIN` (activate/deactivate/draft; no self-approval) | Implemented |
| properties | DELETE | `/properties/:id` | Owner or `ADMIN` (removes DB record + uploaded files) | Implemented |
| properties | POST | `/properties/:id/images` | Owner or `ADMIN` (multipart `images`, max 12, JPEG/PNG/WebP ≤ 5 MB) | Implemented |
| properties | PATCH | `/properties/:id/images/:imageId/primary` | Owner or `ADMIN` | Implemented |
| properties | DELETE | `/properties/:id/images/:imageId` | Owner or `ADMIN` (promotes next image if primary deleted) | Implemented |
| inquiries | POST | `/inquiries` | Authenticated | TODO (Inquiries team) |
| inquiries | GET | `/inquiries` | RBAC-scoped | TODO (Inquiries team) |
| favorites | GET | `/favorites` | Authenticated | TODO (Favorites team) |
| favorites | POST | `/favorites/:propertyId` | Authenticated | TODO (Favorites team) |
| brokers | GET | `/brokers` | Public / `ADMIN` | TODO (Brokers team) |
| ai-valuation | POST | `/ai-valuation/estimate` | Authenticated | TODO (AI team) |
