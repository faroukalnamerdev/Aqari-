# Aqari AI — REST API Endpoints (Starter Specification)

> Base path: `/api/v1` | Format: `application/json` | Auth: Bearer JWT + RBAC
> Status: Skeleton only — finalize contracts against SRS and business rules `001-BR` through `008-BR`.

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
| brokers | GET | `/brokers` | Public / ADMIN | TODO |
| ai-valuation | POST | `/ai-valuation/estimate` | Authenticated | TODO |
| reports | GET | `/reports` | ADMIN | TODO |
| audit-logs | GET | `/audit-logs` | ADMIN | TODO |
| dashboard | GET | `/dashboard/summary` | OWNER, BROKER, ADMIN | TODO |
