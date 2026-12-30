# Aqari AI — Auth, RBAC & Admin Integration Guide

This guide explains how all team modules integrate with the shared authentication, RBAC, audit logging, and API conventions implemented on branch `feature/auth-admin`.

## 1. Global Backend Guards & Conventions

`AppModule` registers the following globally:
- `JwtAuthGuard` (`APP_GUARD`) — **Every route requires a valid Bearer access token by default.**
- `RolesGuard` (`APP_GUARD`) — Enforces `@Roles(Role...)` metadata on the backend.
- `ResponseInterceptor` (`APP_INTERCEPTOR`) — Wraps successful responses in `{ success: true, data, timestamp }`.
- `HttpExceptionFilter` (in `main.ts`) — Returns `{ success: false, statusCode, code, message, errors?, path, timestamp }`.

### Marking a Route as Public
```ts
import { Public } from '../../../common/decorators/public.decorator';

@Public()
@Get()
listPublicProperties() { ... }
```

### Restricting by Role
```ts
import { Role } from '@prisma/client';
import { Roles } from '../../../common/decorators/roles.decorator';

@Roles(Role.OWNER, Role.BROKER, Role.DEVELOPER, Role.ADMIN)
@Post()
createProperty(@CurrentUser('id') userId: string) { ... }
```

### Reading the Authenticated User
Use `@CurrentUser()` (full `AuthenticatedUser`) or `@CurrentUser('id')` / `@CurrentUser('role')`.

### Recording Audit Events
Import `AuditLogsModule` in your feature module and inject `AuditLogsService`:
```ts
await this.auditLogs.record({
  actorId: userId,
  action: 'PROPERTY_CREATED',
  entityType: 'Property',
  entityId: property.id,
  metadata: { status: property.status },
  ipAddress: req.ip,
  userAgent: req.get('user-agent'),
});
```
Sensitive metadata keys (`password`, `passwordHash`, `token`, `refreshToken`, `secret`, `authorization`) are automatically redacted before persistence.

## 2. Authentication Flow & Token Lifecycle
- Passwords are hashed with `bcryptjs` (cost factor 12). Never store or log plaintext passwords.
- **Public Registration (`POST /api/v1/auth/register`)** allows `BUYER`, `OWNER`, `BROKER`, and `DEVELOPER`. `ADMIN` is strictly rejected both by DTO validation (`400`) and defensively in `AuthService` (`403`).
- **Token Transport:** Both `accessToken` (default `15m`) and `refreshToken` (default `7d`) are returned in the JSON response body. Only the SHA-256 hash of `refreshToken` is stored in PostgreSQL (`RefreshToken` table).
- **Rotation:** `POST /api/v1/auth/refresh` revokes the used refresh token and issues a new pair.
- **Logout / Suspension:** Revokes refresh tokens in PostgreSQL.
- **Password Reset:** `POST /api/v1/auth/forgot-password` is non-enumerating and stores only a SHA-256 hash in `PasswordResetToken`. Outbound email delivery is **not configured yet** — plug in your SMTP/provider adapter inside `AuthService.forgotPassword` once credentials are provisioned.

> **Security Note (Frontend Token Storage):** Because refresh tokens are returned in JSON per architectural decision, the frontend keeps `accessToken` in memory only and persists `refreshToken` in `localStorage` for session hydration. Teams must avoid `dangerouslySetInnerHTML`, keep strict Content Security Policy headers in production, and consider migrating refresh tokens to `HttpOnly; Secure; SameSite=Lax` cookies before production launch.

## 3. Frontend Integration
- Import `useAuth` from `@app/providers/AuthContext` (or `@features/auth/hooks`).
- Use `apiRequest<T>(path, options)` from `@shared/services/apiClient`:
  - Automatically attaches `Authorization: Bearer <accessToken>`.
  - Automatically performs single-flight token refresh on `401` and retries once.
  - Unwraps `{ success: true, data }` envelopes and throws typed `ApiError` (`statusCode`, `code`, `message`, `errors`).
  - Supports `FormData` automatically (does not override `Content-Type`).
- Use `<ProtectedRoute allowedRoles={[...]} />` in `@app/routes/AppRoutes.tsx` for role-gated pages (remember: backend RBAC is the source of truth).
- Reuse UI primitives from `@shared/components` (`Button`, `Input`, `Select`, `Card`, `Badge`, `Alert`, `Spinner`, `EmptyState`, `Pagination`, `Modal`).

## 4. Database Setup (Local)
1. Copy `backend/.env.example` to `backend/.env` and fill in real local `DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` (and optional `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`).
2. Copy `frontend/.env.example` to `frontend/.env`.
3. From `backend/`:
   ```bash
   npx prisma generate
   npx prisma migrate dev --name auth_admin_init
   npm run prisma:seed
   ```
4. Properties / Brokers / Favorites / Inquiries / AI Valuation teams can add their models (`BrokerProfile`, `PropertyImage`, `Favorite`, `Inquiry`, `AiValuation`) and extra columns on `Property` through additive Prisma migrations.

## 5. Module Ownership Note (No Duplication)
No separate `AdminModule` was created. Administrative endpoints live inside the existing modules registered in `AppModule`:
- `users/` — profile + admin user management
- `reports/` — reported listings + complaints
- `audit-logs/` — audit logging helper + admin viewer
- `dashboard/` — admin statistics, property moderation queue, and system settings
