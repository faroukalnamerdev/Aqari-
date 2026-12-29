# مراجعة المعمارية — `ARCHITECTURE_REVIEW.md`

> **نطاق المراجعة:** Backend (`NestJS`), Frontend (`React + Vite`), نظام الصلاحيات (`JWT + RBAC`), البنية التكوينية والاعتماديات، استناداً إلى الملفات الفعلية داخل `/home/alnamr/Documents/Aqari`.

---

## 1. تقييم المعمارية الحالية

يتبنى الهيكل الجديد (`backend/` + `frontend/`) نمط **Monorepo مبسط بمجلدين مستقلين** بدون workspace manager موحد، مع فصل طبقات جيد داخل كل وحدة:

- **Backend:** يطبق تقسيماً نظيفاً (Clean/Layered Architecture) داخل كل Module (`presentation/`, `application/`, `domain/`, `infrastructure/`). هذا النمط مناسب جداً للتطوير الجماعي ويقلل الاحتكاك.
- **Frontend:** يطبق تقسيماً مبنياً على الميزات (Feature-Based Architecture) تحت `frontend/src/features/*` مع طبقة مشتركة `shared/` وتوجيه مركزي `app/routes/`.

> **نقطة القوة الأساسية:** الاتساق العالي في التسمية والهيكل عبر الوحدات الـ 10 في الخلفية والميزات الـ 8 في الواجهة. **نقطة الضعف الأساسية:** المعمارية حالياً **قشرة هيكلية غير قابلة للبناء أو التشغيل** لغياب ملفات تكوين حيوية، وترابطات وحدات غير مكتملة، وغياب عقد موحد للأنواع والصلاحيات.

---

## 2. مراجعة Backend Modules وتسجيلها داخل `AppModule`

تم التحقق من `backend/src/app.module.ts` مقابل المجلدات الفعلية تحت `backend/src/modules/` و`backend/src/infrastructure/`:

| الفئة | الوحدة (Module) | المسار | مسجّل في `AppModule`؟ | `@Global()` | Controller Prefix | Handlers منفذة؟ | Guards / `@Roles` | `imports` داخل الوحدة |
| :--- | :--- | :--- | :---: | :---: | :--- | :---: | :---: | :---: |
| Infra | `PrismaModule` | `infrastructure/prisma/prisma.module.ts` | نعم | نعم | — | — | — | لا يوجد |
| Infra | `StorageModule` | `infrastructure/storage/storage.module.ts` | نعم | نعم | — | — | — | لا يوجد |
| Infra | `AiAdapterModule` | `infrastructure/ai-adapter/ai-adapter.module.ts` | نعم | نعم | — | — | — | لا يوجد |
| Feature | `AuthModule` | `modules/auth/auth.module.ts` | نعم | لا | `/auth` | 0 | لا | ناقص (`JwtModule`, `PassportModule`) |
| Feature | `UsersModule` | `modules/users/users.module.ts` | نعم | لا | `/users` | 0 | لا | لا يوجد |
| Feature | `PropertiesModule` | `modules/properties/properties.module.ts` | نعم | لا | `/properties` | 0 | لا | لا يوجد |
| Feature | `InquiriesModule` | `modules/inquiries/inquiries.module.ts` | نعم | لا | `/inquiries` | 0 | لا | لا يوجد |
| Feature | `FavoritesModule` | `modules/favorites/favorites.module.ts` | نعم | لا | `/favorites` | 0 | لا | لا يوجد |
| Feature | `BrokersModule` | `modules/brokers/brokers.module.ts` | نعم | لا | `/brokers` | 0 | لا | لا يوجد |
| Feature | `AiValuationModule` | `modules/ai-valuation/ai-valuation.module.ts` | نعم | لا | `/ai-valuation` | 0 | لا | لا يوجد |
| Feature | `ReportsModule` | `modules/reports/reports.module.ts` | نعم | لا | `/reports` | 0 | لا | لا يوجد |
| Feature | `AuditLogsModule` | `modules/audit-logs/audit-logs.module.ts` | نعم | لا | `/audit-logs` | 0 | لا | لا يوجد |
| Feature | `DashboardModule` | `modules/dashboard/dashboard.module.ts` | نعم | لا | `/dashboard` | 0 | لا | لا يوجد |

### ملاحظات معمارية هامة في Backend
1. **جميع الوحدات الـ 13 مسجّلة فعلاً داخل `AppModule`** ولا توجد وحدات يتيمة على القرص.
2. **لا توجد وحدة فحص صحة (Health Check)** مثل `/health`.
3. **غياب تحميل متغيرات البيئة (`.env`):** `backend/package.json` لا يحتوي على `@nestjs/config` أو `dotenv`، و`main.ts` يقرأ `process.env.API_PREFIX` و`process.env.CORS_ORIGIN` و`process.env.PORT` مباشرة — لن تُقرأ قيم `backend/.env` تلقائياً عند التشغيل المحلي.
4. **خلل بناء وتشغيل في `backend/tsconfig.json` مقابل `package.json`:**
   - `tsconfig.json` يضع `"include": ["src/**/*", "prisma/seed.ts"]` مع `"outDir": "./dist"` وبدون `"rootDir": "./src"`.
   - وجود `prisma/seed.ts` خارج `src/` يجعل TypeScript يخرج الملفات داخل `dist/src/main.js` بدلاً من `dist/main.js`.
   - سكربت `start:prod` في `backend/package.json` ينفذ `node dist/main`، مما سيؤدي إلى فشل تشغيل الإنتاج (`MODULE_NOT_FOUND`).
5. **Path Aliases في `backend/tsconfig.json` غير محمية وقت التشغيل:**
   - يعرّف `tsconfig.json` الاختصارات `@common/*`, `@modules/*`, `@infrastructure/*`.
   - عند التشغيل بـ `node dist/main`، لا يحل Node.js هذه الاختصارات تلقائياً دون إعداد إضافي (مثل `tsconfig-paths/register` أو عدم استخدامها في الاستيرادات البرمجية / ضبط bundler).
   - لا يوجد ملف `backend/nest-cli.json`.
6. **مكتبات أساسية غير موجودة في `backend/package.json`:**
   - `@nestjs/config` (أو آلية موحدة للتحقق من `env` عند الإقلاع).
   - مكتبة تشفير كلمات المرور (`bcrypt` أو `argon2`).
   - أدوات الاختبار والـ lint (`jest`, `ts-jest`, `eslint` — السكربتات حالياً `echo "TODO..."`).
   - `@nestjs/swagger` (اختياري لكنه موصى به لتوثيق REST API تلقائياً).
   - لا توجد استراتيجية Passport JWT (`jwt.strategy.ts`) رغم تثبيت `@nestjs/passport` و`passport-jwt`.
7. **`PrismaService`** (`backend/src/infrastructure/prisma/prisma.service.ts`) لا يرث `PrismaClient` ولا ينفذ `OnModuleInit`/`OnModuleDestroy`.
8. **`HttpExceptionFilter`** (`backend/src/common/filters/http-exception.filter.ts`) يخفي رسالة الخطأ الحقيقية ويعيد النص الثابت `'TODO: Format exception payload'`، مما سيعطّل رسائل التحقق الصادرة من `ValidationPipe`.
9. **تفعيل `forbidNonWhitelisted: true` في `main.ts`:** جيد أمنياً، لكنه يستلزم انضباطاً تاماً في DTOs لاحقاً حتى لا تُرفض الحقول الإضافية من الواجهة.
10. **إعداد CORS في `main.ts`:** `credentials: true` مع `origin: process.env.CORS_ORIGIN?.split(',') ?? false` — سلوك آمن افتراضياً، لكنه يفرض التنسيق مع `frontend` في سياسة إرسال `credentials` (خصوصاً إن استُخدمت كوكيز للـ Refresh Token).
11. **إدارة الـ Global Modules:** جعل `PrismaModule` و`StorageModule` و`AiAdapterModule` كلها `@Global()` يسهّل الحقن لكنه يُخفي التبعيات الفعلية لكل وحدة. لا حاجة لتغييره الآن، لكن يجب الحفاظ على حقن `AiAdapterService` و`StorageService` ضمن الوحدات المعنية بها فقط (عدم استدعائها عشوائياً من كل وحدة).

---

## 3. مراجعة Frontend Routes والصفحات غير المنفذة

### جدول المسارات الحالية (`frontend/src/app/routes/AppRoutes.tsx`)

| المسار (Route) | الحماية الحالية | الحالة الفعلية | الميزة المقابلة تحت `features/` | الأدوار الممررة حالياً |
| :--- | :--- | :--- | :--- | :---: |
| `/` | عام | `<div>Aqari AI — Starter Skeleton</div>` | غير محدد (صفحة رئيسية) | — |
| `/auth/*` | عام | `<div>TODO: auth routes</div>` | `features/auth` | — |
| `/properties/*` | عام | `<div>TODO: properties routes</div>` | `features/properties` | — |
| `/ai-valuation/*` | `<ProtectedRoute />` | `<div>TODO: ai-valuation routes</div>` | `features/ai-valuation` | **غير محددة** |
| `/favorites-compare/*` | `<ProtectedRoute />` | `<div>TODO: favorites-compare routes</div>` | `features/favorites-compare` | **غير محددة** |
| `/inquiries/*` | `<ProtectedRoute />` | `<div>TODO: inquiries routes</div>` | `features/inquiries` | **غير محددة** |
| `/owner/*` | `<ProtectedRoute />` | `<div>TODO: owner-dashboard routes</div>` | `features/owner-dashboard` | **غير محددة** |
| `/broker/*` | `<ProtectedRoute />` | `<div>TODO: broker-dashboard routes</div>` | `features/broker-dashboard` | **غير محددة** |
| `/admin/*` | `<ProtectedRoute />` | `<div>TODO: admin-dashboard routes</div>` | `features/admin-dashboard` | **غير محددة** |

### ثغرات ونواقص توجيه Frontend
1. **كل المسارات المحمية تعيد التوجيه دائماً إلى `/auth/login`:** لأن `<ProtectedRoute />` يُستدعى بدون props فتأخذ `isAuthenticated` القيمة الافتراضية `false`.
2. **لا يوجد تمرير `allowedRoles` أو `userRole`** لأي مسار لوحة تحكم (`/owner/*`, `/broker/*`, `/admin/*`).
3. **غياب مسارات لصفحات متوقعة بحسب وحدات Backend و`docs/api/endpoints.md`:**
   - `/brokers/*` (موجود كـ Backend module و`GET /brokers` في `endpoints.md`، غير موجود في `AppRoutes.tsx` أو `features/`).
   - مسار ملف المستخدم الشخصي (مثلاً مقابل `GET /users/me`).
   - مسار `*` (صفحة 404 Not Found).
   - مسار مخصص لـ "غير مصرح" (`/unauthorized` أو 403) — حالياً `ProtectedRoute` يعيد توجيه غير المخوّل بصمت إلى `/`.
4. **عدم وجود حالة تحميل (`isLoading` / `isHydrating`)** في `ProtectedRoute.tsx` لمنع وميض التوجيه إلى صفحة الدخول أثناء استعادة الجلسة.
5. **غياب 3 ملفات أساسية تمنع تشغيل Frontend:**
   - `frontend/index.html` (لا يوجد `#root` ولا تحميل `/src/main.tsx`).
   - `frontend/vite.config.ts` (لإعداد `@vitejs/plugin-react` و`resolve.alias` لـ `@app`, `@features`, `@shared`).
   - `frontend/src/vite-env.d.ts` (تعريف أنواع `import.meta.env.VITE_API_BASE_URL`، بدونها يفشل `tsc --noEmit` مع `strict: true`).
6. **خلل فعلي في `frontend/src/shared/services/apiClient.ts`:**
   ```ts
   const response = await fetch(`${API_BASE_URL}${path}`, {
     headers: {
       'Content-Type': 'application/json',
       ...options.headers,
     },
     ...options,
   });
   ```
   لأن `...options` موضوعة **بعد** `headers`، فإن تمرير أي `options.headers` (مثل `Authorization`) سيؤدي إلى **استبدال كائن `headers` بالكامل وفقدان `'Content-Type': 'application/json'`**.
   بالإضافة لذلك ينقص `apiClient.ts`:
   - إرفاق رمز Bearer JWT.
   - معالجة `401` وتجديد التوكن (`refresh`).
   - التعامل مع ردود `204 No Content` (استدعاء `response.json()` ينهار على جسم فارغ).
   - تحليل أخطاء الخادم القياسية بدلاً من `new Error('API request failed with status ...')`.
   - دعم `FormData` لرفع صور العقارات.

### عدم التناظر بين وحدات Backend وميزات Frontend

| Backend Module (10) | Frontend Feature (8) | ملاحظة |
| :--- | :--- | :--- |
| `auth` | `auth` | متطابق |
| `properties` | `properties` | متطابق |
| `inquiries` | `inquiries` | متطابق |
| `favorites` | `favorites-compare` | متطابق (مع توسيع المقارنة في الواجهة) |
| `ai-valuation` | `ai-valuation` | متطابق |
| `dashboard` | `owner-dashboard`, `broker-dashboard`, `admin-dashboard` | 1 وحدة خلفية مقابل 3 ميزات واجهة |
| `users` | غير موجودة كميزة مستقلة | يلزم توضيح موقعها (غالباً تحت `auth` و`admin-dashboard`) |
| `brokers` | غير موجودة كميزة مستقلة | يلزم توضيح موقعها (عام / `broker-dashboard` / `admin-dashboard`) |
| `reports` | غير موجودة كميزة مستقلة | يلزم توضيح موقعها (غالباً تحت `admin-dashboard` أو `properties`) |
| `audit-logs` | غير موجودة كميزة مستقلة | غالباً تحت `admin-dashboard` |

---

## 4. مراجعة Roles وRBAC وتحديد التعارضات

| المصدر | تعريف الأدوار | النوع (Type Safety) | الحالة / التعارض |
| :--- | :--- | :--- | :--- |
| `backend/prisma/schema.prisma` | `enum Role { USER, OWNER, BROKER, ADMIN }` | Prisma Enum | التعريف الأوضح لكنه غير مولّد (`prisma generate` لم يُشغّل) |
| `backend/src/common/decorators/roles.decorator.ts` | `...roles: string[]` | غير مقيد (`string[]`) | تعليق TODO يقر بضرورة التحويل إلى `Role` enum |
| `backend/src/common/guards/roles.guard.ts` | `getAllAndOverride<string[]>` | غير مقيد (`string[]`) | **غير منفذ**: يرمي `new Error('RolesGuard not implemented')` (500) لأي مسار محمي بدور |
| `backend/src/common/guards/jwt-auth.guard.ts` | — | — | **غير منفذ**: يرمي `new Error('JwtAuthGuard not implemented')` (500)، ولا يرث `AuthGuard('jwt')` |
| `frontend/src/app/routes/ProtectedRoute.tsx` | `allowedRoles?: string[]`, `userRole?: string` | غير مقيد (`string`) | لا يوجد أي تعريف `Role` مشترك في `frontend/src/shared/types/index.ts` |
| `docs/api/endpoints.md` | `Public`, `Authenticated`, `RBAC-scoped`, `Public / ADMIN`, `OWNER, BROKER, ADMIN`, `ADMIN` | نصي وصفي | تعبيرات غامضة (`RBAC-scoped`, `Public / ADMIN`) لم تُحسم قواعدها لكل دور |
| `src/App.tsx` (نموذج الجذر) | `"مديرة العقارات"` | نص ثابت في الواجهة | **تعارض تسمية/نطاق:** لا يوجد دور `PROPERTY_MANAGER` في `enum Role` |

### مخاطر RBAC حالية
- **لا يوجد أي Guard مفعّل لا عالمياً (`APP_GUARD`) ولا على مستوى الـ Controllers.** عند البدء بتنفيذ المسارات قد يقع أحد المطورين في خطأ ترك مسار محمي مكشوفاً دون `@UseGuards(JwtAuthGuard, RolesGuard)`.
- **غياب آلية Ownership / Resource-level Authorization:** فحص الدور (`OWNER` أو `BROKER`) لا يكفي لمنع مالك من تعديل/حذف عقار مالك آخر أو قراءة استفسارات غيره. هذا النوع من القواعد يحتاج تحديداً واضحاً في Domain/Application Layer بمجرد توفر قواعد الأعمال `001-BR..008-BR`.
- **تضارب في `POST /auth/refresh`:** موثق بأنه `Authenticated`؛ إن كان ذلك يعني اشتراط Access Token صالح فسيعجز المستخدم عن التجديد بعد انتهاء صلاحية الـ Access Token (انظر `API_GAPS.md`).

---

## 5. توصيات معمارية مبدئية (للموافقة قبل التنفيذ)

1. **تحديد مصير الجذر القديم أولاً** (أرشفته أو عزله عن `frontend/`) قبل أي تطوير UI لتجنب العمل في مكان خاطئ.
2. **اعتماد حزمة أدوات بناء وتشغيل متسقة** (`frontend/index.html`, `vite.config.ts`, `vite-env.d.ts`, `backend/nest-cli.json`, فصل `seed.ts` عن `outDir` الأساسي، وحسم استراتيجية path aliases وقت التشغيل في Backend).
3. **إعداد `@nestjs/config` مع تحقق بيئة (env validation)** بدلاً من قراءة `process.env` الخام.
4. **اعتماد حارس مصادقة وتفويض موحد** (`APP_GUARD` مع `@Public()` decorator اختياري أو تطبيق صريح موثق على كل Controller) مع `Role` enum واحد يُعاد تعريفه كعقد صارم في الواجهة.
5. **توحيد عقد الاستجابات والأخطاء (Envelope)** داخل `HttpExceptionFilter` و`apiClient.ts` قبل بدء الفرق بكتابة الوحدات.
6. **تثبيت مدير حزم واحد وتوليد lockfile** قبل تفعيل خطوات CI الفعلية في `.github/workflows/ci.yml`.
