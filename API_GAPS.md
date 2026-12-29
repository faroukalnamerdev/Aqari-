# فجوات عقود API — `API_GAPS.md`

> **المراجع الفعلية المفحوصة:** `docs/api/endpoints.md`, `backend/src/main.ts`, `backend/src/common/filters/http-exception.filter.ts`, `backend/src/modules/*/presentation/*.controller.ts`, `frontend/src/shared/services/apiClient.ts`, `frontend/src/app/routes/AppRoutes.tsx`.  
> **بادئة API المتفق عليها فعلياً في الملفات:** `/api/v1` (متطابقة بين `backend/.env.example` و`backend/src/main.ts` و`frontend/.env.example` و`docs/api/endpoints.md`).  
> **ملاحظة:** جميع المسارات الإضافية المذكورة أدناه ليست متطلبات مؤكدة بعد؛ بل هي **نواقص دورة حياة واضحة تحتاج تأكيداً عبر SRS وقواعد الأعمال `001-BR..008-BR`**.

---

## 1. مطابقة المسارات الموثقة في `docs/api/endpoints.md` (18 مساراً)

| # | الوحدة | Method | Route (بعد `/api/v1`) | الصلاحية الموثقة | Handler في Controller؟ | DTO / Schema؟ | Guard مفعّل؟ | تعارض / غموض |
| :---: | :--- | :--- | :--- | :--- | :---: | :---: | :---: | :--- |
| 1 | `auth` | `POST` | `/auth/register` | Public | لا | لا | لا | غير محدد هل يمكن اختيار الدور عند التسجيل (`USER` فقط أم `OWNER`/`BROKER`؟) |
| 2 | `auth` | `POST` | `/auth/login` | Public | لا | لا | لا | آلية تسليم `refreshToken` غير محددة (JSON body أم HttpOnly cookie؟) |
| 3 | `auth` | `POST` | `/auth/refresh` | Authenticated | لا | لا | لا | **تعارض تقني:** إذا كان يعني Access Token صالح فلن ينجح التجديد بعد انتهائه! يجب توضيح أنه يُصادق عبر Refresh Token |
| 4 | `auth` | `POST` | `/auth/logout` | Authenticated | لا | لا | لا | غير محدد هل يبطل جلسة واحدة أم جميع الجلسات، وهل يتطلب جدولاً في DB |
| 5 | `users` | `GET` | `/users/me` | Authenticated | لا | لا | لا | الحقول المعادة (ومنع تسريب `passwordHash`) غير محددة |
| 6 | `users` | `GET` | `/users` | ADMIN | لا | لا | لا | غياب Pagination وFilter (role/status/search) |
| 7 | `properties` | `GET` | `/properties` | Public | لا | لا | لا | غياب معايير البحث والتصفية والفرز والتصفح (Pagination) والحالة المرئية للعامة |
| 8 | `properties` | `GET` | `/properties/:id` | Public | لا | لا | لا | غير محدد سلوك الوصول لعقار غير منشور/مرفوض (هل يعود 404 للعامة و200 للمالك/الأدمن؟) |
| 9 | `properties` | `POST` | `/properties` | OWNER, BROKER, ADMIN | لا | لا | لا | غير محدد حالة العقار الابتدائية (مسودة/بانتظار المراجعة/منشور) ولا طريقة رفع الصور |
| 10 | `inquiries` | `POST` | `/inquiries` | Authenticated | لا | لا | لا | غير محدد منع المستخدم من مراسلة نفسه أو تكرار الاستفسار أو حماية ضد Spam |
| 11 | `inquiries` | `GET` | `/inquiries` | RBAC-scoped | لا | لا | لا | **غموض RBAC:** غير محدد ما يراه `USER` (المرسلة) مقابل `OWNER`/`BROKER` (المستلمة) مقابل `ADMIN` (الكل) |
| 12 | `favorites` | `GET` | `/favorites` | Authenticated | لا | لا | لا | غير محدد إن كان يعيد قائمة `propertyId` أم بيانات العقار المختصرة |
| 13 | `favorites` | `POST` | `/favorites/:propertyId` | Authenticated | لا | لا | لا | سلوك Idempotency عند التكرار غير محدد (`200`/`201` أم `409 Conflict`؟) |
| 14 | `brokers` | `GET` | `/brokers` | Public / ADMIN | لا | لا | لا | **غموض RBAC:** يجمع صلاحيتين مختلفتين في مسار واحد — هل تتغير الحقول والحالات المرئية حسب الدور أم ينفصل لمسار إداري؟ |
| 15 | `ai-valuation` | `POST` | `/ai-valuation/estimate` | Authenticated | لا | لا | لا | غير محدد: هل المدخل `propertyId` أم خصائص عقار حرة؟ وهل توجد حدود استخدام (Rate limit)؟ وماذا عند فشل مزود AI الخارجي؟ |
| 16 | `reports` | `GET` | `/reports` | ADMIN | لا | لا | لا | **غموض وظيفي:** بلاغات مخالفة أم تقارير تحليلية؟ ولا توجد معايير تصفية |
| 17 | `audit-logs` | `GET` | `/audit-logs` | ADMIN | لا | لا | لا | غياب Pagination والتصفية بـ `actorId`/`action`/`entityType`/نطاق زمني |
| 18 | `dashboard` | `GET` | `/dashboard/summary` | OWNER, BROKER, ADMIN | لا | لا | لا | غير محدد شكل الاستجابة لكل دور (موحّد أم مختلف حسب الدور؟) |

**نسبة التنفيذ الفعلية للمسارات الـ 18:** **`0 / 18` (0%)** — جميع الـ Controllers خالية تماماً من أي decorators (`@Get`, `@Post`, إلخ).

---

## 2. عقود عرضية مفقودة تماماً (Cross-Cutting API Contracts)

1. **غلاف الاستجابة القياسي (Response Envelope):** غير موثق هل تُعاد البيانات مباشرةً (`{ ... }` أو `[...]`) أم ضمن غلاف موحد (`{ data, meta }`).
2. **غلاف الخطأ القياسي (Error Envelope):**
   - `backend/src/common/filters/http-exception.filter.ts` يعيد حالياً:
     ```json
     { "statusCode": 400, "path": "...", "timestamp": "...", "message": "TODO: Format exception payload" }
     ```
   - يفتقد: رسالة الخطأ الفعلية، أخطاء الحقول التفصيلية من `ValidationPipe`، رمز خطأ ثابت (`code` مثل `VALIDATION_ERROR`, `UNAUTHORIZED`, `FORBIDDEN`)، و`requestId`.
3. **معايير التصفح والتصفية والفرز (Pagination / Filtering / Sorting):** غير محددة (`page`/`limit` مقابل `cursor`، أقصى `limit` مسموح، صيغة `meta`).
4. **عقد المصادقة وتجديد الجلسة بين `backend` و`frontend`:**
   - `backend/src/main.ts` يفعّل `credentials: true` في CORS، مما قد يشير إلى استخدام HttpOnly Cookies للـ Refresh Token، لكن لا يوجد `cookie-parser` ولا توثيق يقرر: Cookie مقابل JSON body.
   - `frontend/src/shared/services/apiClient.ts` لا يمرّر `credentials: 'include'` ولا `Authorization: Bearer <token>`.
5. **خلل فعلي في `frontend/src/shared/services/apiClient.ts`:**
   - ترتيب الدمج `{ headers: { 'Content-Type': 'application/json', ...options.headers }, ...options }` يجعل تمرير `options.headers` يلغي `'Content-Type': 'application/json'`.
   - استدعاء `await response.json()` دائماً يكسر استجابات `204 No Content`.
6. **سياسة رفع الملفات (Multipart Upload):** رغم وجود `StorageModule` و`PropertyImage` (TODO)، لا يوجد أي عقد لرفع الصور (Multipart `FormData` مقابل Pre-signed URLs، الحجم الأقصى، الأنواع المسموحة).
7. **إصدار وتوثيق OpenAPI / Swagger:** غير مثبت (`@nestjs/swagger` غير موجود في `backend/package.json`).
8. **تنسيق المسار مع `API_BASE_URL`:** `apiRequest` يركّب `${API_BASE_URL}${path}` مباشرة؛ يجب اعتماد قاعدة تمنع التكرار/النقص في `/` (مثلاً `VITE_API_BASE_URL` بلا `/` في النهاية، و`path` يبدأ بـ `/`).

---

## 3. مسارات قد تلزم لاحقاً (فجوات مرصودة — تحتاج تأكيد SRS وليست متطلبات مؤكدة)

بمقارنة `docs/api/endpoints.md` مع الوحدات الـ 10، والنماذج الـ 9 (TODO)، وميزات الواجهة الـ 8، نلاحظ **غياب عمليات أساسية في دورة حياة البيانات** يجب سؤال أصحاب المصلحة عن شمولها في V1:

| الوحدة | مسارات مفقودة محتملة (للتأكيد في SRS) | سبب الإشارة إليها |
| :--- | :--- | :--- |
| `properties` | تعديل العقار (`PATCH /properties/:id`)، حذف/أرشفة (`DELETE /properties/:id`)، إدارة صور العقار (رفع/حذف/ترتيب)، تغيير حالة المراجعة/النشر للأدمن | وجود `StorageModule` و`PropertyImage` ولوحات المالك والوسيط والأدمن |
| `users` | تحديث الملف الشخصي (`PATCH /users/me`)، تفاصيل/تعديل حالة أو دور مستخدم للأدمن (`GET/PATCH /users/:id`) | وجود `users` module ولوحة الأدمن |
| `brokers` | عرض تفاصيل وسيط (`GET /brokers/:id`)، إنشاء/تحديث ملف الوسيط وتوثيقه من الأدمن | وجود `BrokerProfile` (TODO) و`broker-dashboard` و`admin-dashboard` |
| `inquiries` | عرض تفاصيل استفسار (`GET /inquiries/:id`)، الرد أو تحديث الحالة (`PATCH /inquiries/:id`) | وجود ميزة `inquiries` ولوحات المالك والوسيط |
| `favorites` | إزالة من المفضلة (`DELETE /favorites/:propertyId`)، مقارنة عقارات (في الواجهة `favorites-compare` — هل تتم محلياً بـ `GET /properties` أم بمسار مخصص؟) | اسم ميزة الواجهة `favorites-compare` |
| `ai-valuation` | عرض سجل التقييمات السابقة وتفاصيل تقييم (`GET /ai-valuation`, `GET /ai-valuation/:id`) | وجود نموذج `AiValuation` (TODO) في `schema.prisma` |
| `reports` | إنشاء بلاغ/تقرير (`POST /reports`)، عرض تفاصيل وتحديث حالة المراجعة (`GET/PATCH /reports/:id`) | وجود نموذج `Report` (TODO) |
| `audit-logs` | عرض تفصيلي لسجل (`GET /audit-logs/:id`) | وجود وحدة `audit-logs` |
| `system` | فحص صحة الخدمة (`GET /health`) | لازم لعمليات المراقبة والنشر وCI |

> **تنبيه نطاق:** لم تُدرج هنا أي مسارات لـ *المستأجرين/العقود/الصيانة/المدفوعات* الظاهرة في `src/App.tsx` لأنها **غير ممثلة في `backend/` أو `docs/api/endpoints.md`** وتنتظر قرار PM بشأن النطاق.

---

## 4. تعارضات التغطية بين Backend API وFrontend Features
- `GET /brokers`: له وحدة خلفية ومسار موثق، لكن **لا يوجد** مسار `/brokers/*` في `AppRoutes.tsx` ولا مجلد `features/brokers/`.
- `GET /users/me` و`GET /users`: **لا يوجد** مسار صريح لملف المستخدم أو ميزة `users/`.
- `GET /reports` و`GET /audit-logs`: يفترض ضمناً وضعهما داخل `admin-dashboard`، لكن ذلك غير موثق في `AppRoutes.tsx`.
- مسارات `auth` الفرعية المتوقعة من الواجهة (`/auth/login`, `/auth/register`, وربما استعادة كلمة المرور) غير مفصّلة في `AppRoutes.tsx` (مسجّلة كـ `/auth/*` فقط).
