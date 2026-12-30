# Aqari AI — Property Management & Owner Dashboard API Contract

> **Owner:** Member 03 — Ahmed Al-Shamiri  
> **Coordination:** Farouk (Architecture / Auth / Admin Moderation) · Nasr (Property Details page)  
> **Base Path:** `/api/v1/properties` | **Envelope:** `{ success, data, timestamp }`

## 1. Shared Prisma Model & Status Enum

Only **one** `Property` model exists in [`backend/prisma/schema.prisma`](../../backend/prisma/schema.prisma), extended additively with:
- Core fields: `title`, `description`, `propertyType`, `purpose`, `price`, `currency`, `city`, `district`, `address`, `areaSqm`, `rooms`, `bathrooms`, `propertyAge`, `finishingCondition`, `facilities[]`
- Moderation fields (shared with Farouk's Admin Moderation): `status`, `moderationNote`, `ownerId`, `moderatedById`, `moderatedAt`
- Relations: `images` (`PropertyImage[]`), `reports` (`Report[]`), `inquiries` (`Inquiry[]`)

### Coordinated `PropertyStatus` Values
The previous placeholder names (`PENDING_REVIEW`, `APPROVED`, `ARCHIVED`) were updated across schema, Admin backend, Admin UI, and shared frontend types to:
- `DRAFT` — Saved privately by owner; not visible publicly or in moderation queue.
- `PENDING` — Submitted for admin review; appears in Admin Moderation queue.
- `PUBLISHED` — Approved and active; visible in public search and details endpoints.
- `REJECTED` — Rejected by admin with optional `moderationNote`; owner can edit and resubmit.
- `INACTIVE` — Deactivated by owner; hidden from public listings.

## 2. Status Transition Rules (`property-rules.ts`)
- **Non-admin owners can never directly publish an unreviewed listing.**
- Creating with `submitForReview: true` validates required fields (`title`, `description ≥ 10 chars`, `propertyType`, `purpose`, `price > 0`, `city`, `areaSqm > 0`) and stores `PENDING`.
- Deactivating a `PUBLISHED` or `PENDING` listing sets `INACTIVE`.
- Reactivating an `INACTIVE` listing restores `PUBLISHED` **only if** `moderatedAt !== null`; otherwise routes it to `PENDING`.
- `ADMIN` may set any status via moderation (`PATCH /api/v1/dashboard/admin/properties/:id/moderate`) or `PATCH /api/v1/properties/:id/status`.

## 3. Public Endpoints (For Search & Nasr's Details Page)

### `GET /api/v1/properties`
Strictly returns `status = PUBLISHED` listings.  
Query params: `page`, `limit`, `search`, `city`, `district`, `propertyType`, `purpose`, `minPrice`, `maxPrice`, `minArea`, `maxArea`, `rooms`, `bathrooms`, `sortBy` (`createdAt` | `price` | `areaSqm`), `sortOrder` (`asc` | `desc`).

### `GET /api/v1/properties/:id`
Returns full property details with ordered `images` (`isPrimary` first) and public `owner` summary (`id`, `fullName`, `phone`, `role` — no email exposed). Returns **`404`** for any non-`PUBLISHED` property.

## 4. Authenticated Management Endpoints
Allowed roles: `OWNER`, `BROKER`, `DEVELOPER`, `ADMIN`. Ownership enforced strictly on backend (`ownerId === user.id || user.role === 'ADMIN'`).

| Method | Path | Purpose |
| :--- | :--- | :--- |
| `GET` | `/properties/mine` | Paginated owner listings (`search`, `status`, `purpose`, `propertyType`) |
| `GET` | `/properties/mine/stats` | `{ total, published, pending, rejected, draft, inactive, totalInquiries, byStatus }` |
| `GET` | `/properties/mine/inquiries` | Paginated inquiries on owner's listings (optional `propertyId`) |
| `GET` | `/properties/:id/manage` | Full listing for edit form (includes drafts/rejected/inactive) |
| `GET` | `/properties/:id/inquiries` | Inquiries for a single owned property |
| `POST` | `/properties` | Create listing (`DRAFT` or `PENDING`) |
| `PATCH` | `/properties/:id` | Update owned listing fields (never overwrites `ownerId`, `status`, or moderation fields) |
| `POST` | `/properties/:id/submit` | Validate completeness and transition `DRAFT`/`REJECTED`/`INACTIVE` → `PENDING` |
| `PATCH` | `/properties/:id/status` | Activate/deactivate/revert status with role & moderation rules |
| `DELETE` | `/properties/:id` | Delete listing + cascade images + unlink stored files from disk |

## 5. Image Upload & Validation
- `POST /api/v1/properties/:id/images` — `multipart/form-data`, field name `images`, optional `primaryIndex`.
- `PATCH /api/v1/properties/:id/images/:imageId/primary` — Set main image atomically.
- `DELETE /api/v1/properties/:id/images/:imageId` — Remove image (auto-promotes next image if primary deleted).
- **Server-side validation (`StorageService`):**
  - Allowed MIME types: `image/jpeg`, `image/png`, `image/webp`.
  - Magic-byte signature check (rejects renamed/spoofed files).
  - Max size: `5 MB` per image; max `12` images per property.
  - Files stored under `STORAGE_LOCAL_DIR` (default `backend/uploads/`) using UUID filenames and served at `/uploads/...`.
  - Path traversal prevention via `path.resolve` containment check.

## 6. Frontend Routes
- `/properties/new` — 4-step Property Submission Wizard (`AddPropertyPage`)
- `/properties/:id/edit` — Edit existing listing using the same 4-step wizard
- `/owner` — Redirects to `/owner/dashboard`
- `/owner/dashboard` — Owner Dashboard (`OwnerDashboardPage`: KPIs, listings table, status toggle, delete confirmation, inquiries tab & modal)

> Note: Existing folder `frontend/src/features/owner-dashboard/` is reused (instead of creating a duplicate `src/features/owner/`) to preserve repository conventions.
