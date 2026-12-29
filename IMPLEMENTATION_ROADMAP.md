# خطة التنفيذ المرحلية — `IMPLEMENTATION_ROADMAP.md`

> **المبدأ الحاكم:** الحفاظ على الهيكل الحالي النظيف (`backend/src/modules/*`, `frontend/src/features/*`, `docs/`), عدم حذف أو استبدال أي ملف قائم قبل قرار صريح من Project Manager، وعدم كتابة منطق أعمال قبل تجميد المتطلبات والعقود.

---

## خارطة المراحل

```mermaid
flowchart LR
  P0["Phase 0\nحوكمة وحسم العوائق"] --> P1["Phase 1\nSRS والعقود\n(001-BR..008-BR)"]
  P1 --> P2["Phase 2\nتجهيز البناء\nوالأدوات والـ CI"]
  P2 --> P3["Phase 3\nDB Schema وAuth\nوRBAC والنواة"]
  P3 --> P4["Phase 4\nتطوير الشرائح\nالرأسية الأساسية"]
  P4 --> P5["Phase 5\nAI والتخزين واللوحات\nوالتقارير والتدقيق"]
  P5 --> P6["Phase 6\nالاختبارات والأمان\nوالإطلاق"]
```

---

## Phase 0 — الحوكمة وحسم القرارات العالقة (قبل أي تعديل على الكود)
**الهدف:** تنظيف حالة المستودع وإزالة الغموض الجوهري دون فقدان أي ملف.

- [ ] **قرار PM رقم 1 (تعارض النطاق):** تأكيد ما إذا كانت واجهة الجذر `src/App.tsx` (مستأجرون/عقود/صيانة/مدفوعات) نموذجاً أولياً خارج النطاق أم تتطلب إضافة وحدات جديدة.
- [ ] **قرار PM رقم 2 (مصير الجذر القديم):** إبقاء `src/`, `public/`, `index.html` كمرجع أم نقلها إلى `docs/ui-prototype/` بأمر صريح بعد الموافقة.
- [ ] **قرار PM رقم 3 (حالة Git):** مراجعة الـ 166 ملفاً المُدرجة في `develop` وعمل baseline commit واضح، وأخذ موافقة لإزالة/تجاهل الملف العرضي `witch -c develop`.
- [ ] **قرار PM رقم 4 (الأدوات):** تحديد مدير الحزم (`npm`/`pnpm`/`yarn`)، وسياسة Docker Compose لـ PostgreSQL محلياً، واستراتيجية الفروع (`main` مقابل `develop`).
- [ ] **تحديث ملفات الحوكمة (بعد الموافقة):**
  - إضافة `.env`, `.env.*`, `!.env.example`, `coverage/`, `*.tsbuildinfo` إلى `.gitignore`.
  - تصحيح `.github/CODEOWNERS` بصيغة صالحة تشمل الملفات المحمية المذكورة في `TEAM_FILE_OWNERSHIP.md`.
  - تعيين مالكي الوحدات الفعليين وتحديث `README.md`.

**معيار الخروج:** قرار موثق للنطاق + Commit أساسي نظيف على `develop` + قائمة ملكية فريق معتمدة.

---

## Phase 1 — المتطلبات وقواعد الأعمال وتجميد العقود (بدون Business Logic)
**الهدف:** إغلاق جميع النقاط المذكورة في `API_GAPS.md` و`DATABASE_GAPS.md`.

- [ ] إضافة وثيقة `SRS` وقواعد الأعمال `001-BR..008-BR` داخل `docs/srs/`.
- [ ] حسم معنى `Report` (بلاغات مخالفة أم تقارير تحليلية).
- [ ] حسم مصفوفة الصلاحيات (`Role`: `USER`, `OWNER`, `BROKER`, `ADMIN`) لكل عملية، بما فيها Ownership rules (مَن يعدّل/يرى ماذا؟).
- [ ] حسم سياسة JWT/Refresh/Logout (Cookie مقابل JSON body، تدوير وتخزين Refresh Tokens في DB أم لا).
- [ ] حسم سياسة الرفع للصور (`StorageModule` — Multipart مقابل Signed URLs).
- [ ] تحديث `docs/api/endpoints.md` (أو إضافة OpenAPI spec) ليشمل:
  - العقود الناقصة (CRUD/حالة/صور/حذف مفضلة/سجل تقييمات/إلخ — فقط ما يؤكده SRS).
  - Response/Error Envelopes موحدة، ومعايير Pagination/Filtering/Sorting.
- [ ] رسم واعتماد مخطط ERD في `docs/diagrams/` يغطي النماذج والعلاقات والـ Enums والقيود.
- [ ] حسم التناظر بين Frontend وBackend (هل نضيف `features/brokers` أو مسار `/brokers/*`، وأين تسكن `users`/`reports`/`audit-logs`؟).

**معيار الخروج:** موافقة PM/Tech Lead/QA على SRS + ERD + API Contracts.

---

## Phase 2 — تأسيس البناء والتشغيل وCI (بدون منطق أعمال)
**الهدف:** جعل `backend/` و`frontend/` يبنيان ويعملان ويختبران بنجاح بالهيكل الحالي.

- [ ] **Backend Foundation:**
  - إضافة `backend/nest-cli.json`.
  - إصلاح `backend/tsconfig.json` (فصل `prisma/seed.ts` عن ناتج البناء الأساسي لضمان إنتاج `dist/main.js`).
  - حسم آلية حل Path Aliases (`@common/*`, `@modules/*`, `@infrastructure/*`) وقت التشغيل في `dist/`.
  - إضافة `@nestjs/config` (مع تحقق متغيرات البيئة) وإعدادات ESLint/Jest وتحديث سكربتات `lint`/`test` في `backend/package.json`.
  - توحيد `.env.example` في الجذر مع `backend/.env.example` (وإضافة `docker-compose.yml` لـ PostgreSQL إذا تقرر اعتماده في Phase 0).
- [ ] **Frontend Foundation:**
  - إضافة `frontend/index.html` (مع `#root`, `lang="ar"`, `dir="rtl"` إن اعتمدت العربية افتراضياً).
  - إضافة `frontend/vite.config.ts` مع `@vitejs/plugin-react` و`resolve.alias` لـ `@app`, `@features`, `@shared`.
  - إضافة `frontend/src/vite-env.d.ts` لحل أنواع `import.meta.env`.
  - إصلاح دمج `headers` ومعالجة `204` في `frontend/src/shared/services/apiClient.ts` (لا يزال بدون منطق ميزات).
  - إضافة إعداد ESLint/Test runner في `frontend/package.json`.
- [ ] **Lockfiles وCI:**
  - تثبيت الاعتماديات وحفظ lockfile واحد معتمد.
  - تحويل `.github/workflows/ci.yml` من `echo "TODO"` إلى خطوات حقيقية (install, prisma generate, lint, typecheck, test, build) على `main` و`develop`.
  - إضافة مسار `GET /api/v1/health` بسيط للتحقق من التشغيل.

**معيار الخروج:** نجاح `build` و`typecheck` و`lint` و`test` في `backend` و`frontend` محلياً وداخل GitHub Actions.

---

## Phase 3 — قاعدة البيانات والمصادقة وRBAC والعقود المشتركة
**الهدف:** بناء الأساس المشترك الذي تعتمد عليه كل فرق الميزات بالتوازي.

- [ ] كتابة `backend/prisma/schema.prisma` المعتمد (النماذج، العلاقات، Enums، الفهارس، القيود) وتوليد أول Migration نظيفة + `prisma generate`.
- [ ] ربط `PrismaService` بـ `PrismaClient` مع `OnModuleInit`/`OnModuleDestroy` و`enableShutdownHooks`.
- [ ] تطوير `HttpExceptionFilter` لإخراج Error Envelope موحد مع رسائل `ValidationPipe`.
- [ ] تطوير `AuthModule` بالكامل (`JwtModule`, `PassportModule`, `JwtStrategy`, تشفير كلمات المرور، تدفق `register`/`login`/`refresh`/`logout`) بناءً على القرار المعتمد في Phase 1.
- [ ] تطوير `JwtAuthGuard` و`RolesGuard` وتحويل `Roles` decorator لاستخدام `Role` enum المولد من Prisma، وحسم تطبيقهما (عالمياً مع `@Public()` أو وفق سياسة موثقة).
- [ ] تطوير `UsersModule` الأساسي (`GET /users/me` وإدارة المستخدمين للأدمن وفق SRS).
- [ ] **Frontend Shared Core:**
  - تعريف أنواع `Role` وأغلفة API/الأخطاء في `frontend/src/shared/types/`.
  - إكمال `apiClient.ts` (Auth header/credentials, refresh interceptor, typed errors, FormData).
  - بناء `auth` feature (Session/Context + صفحات الدخول/التسجيل) وربطها بـ `ProtectedRoute.tsx` (مع حالة تحميل و`allowedRoles` وصفحة 403 و404).

**معيار الخروج:** دورة Auth + JWT + RBAC تعمل من طرف إلى طرف (E2E) وتمنع الوصول غير المصرح به.

---

## Phase 4 — تطوير الشرائح الرأسية الأساسية (توازي الفرق)
**الهدف:** تنفيذ الوحدات الأساسية كاملةً (Domain → Application → Infrastructure → Presentation → Frontend Feature → Tests).

- [ ] **Properties** (`modules/properties` ↔ `features/properties`): إدراج، بحث/تصفية/تصفح، تفاصيل، تعديل/حالة/ملكية وفق `001-BR..008-BR`، ورفع الصور عبر `StorageService`.
- [ ] **Brokers** (`modules/brokers` ↔ واجهة الوسطاء المتفق عليها): عرض الوسطاء، ملف الوسيط، وتوثيقه (وفق SRS).
- [ ] **Favorites & Compare** (`modules/favorites` ↔ `features/favorites-compare`): إضافة/حذف/قائمة المفضلة وميزة المقارنة.
- [ ] **Inquiries** (`modules/inquiries` ↔ `features/inquiries`): إرسال الاستفسار وقراءته ضمن النطاق المصرح به لكل دور (وتحديث الحالة/الرد إن أكدته SRS).

**معيار الخروج:** كل شريحة تجتاز اختبارات Unit/Integration/API وتطابق `docs/api/endpoints.md`.

---

## Phase 5 — الذكاء الاصطناعي واللوحات والتقارير والتدقيق
**الهدف:** إكمال الوحدات المتقدمة المعتمدة على مخرجات Phase 4.

- [ ] **AI Valuation** (`infrastructure/ai-adapter` + `modules/ai-valuation` ↔ `features/ai-valuation`): التكامل مع مزود AI الخارجي عبر `AI_SERVICE_BASE_URL` و`AI_SERVICE_API_KEY`، مع Timeout/Fallback/Validation، وتخزين السجل.
- [ ] **Dashboards** (`modules/dashboard` ↔ `owner-dashboard`, `broker-dashboard`, `admin-dashboard`): مؤشرات حقيقية مبنية على البيانات الفعلية لكل دور.
- [ ] **Reports** (`modules/reports` ↔ واجهة الأدمن/المستخدم حسب تعريف SRS).
- [ ] **Audit Logs** (`modules/audit-logs` ↔ واجهة الأدمن): تسجيل العمليات الحساسة آلياً وفق السياسة المعتمدة.
- [ ] *(اختياري ومشروط بقرار Phase 0)* إعادة تصميم مكونات الواجهة البصرية مع الاسترشاد بهوية الألوان/RTL الموجودة في `src/App.css` دون نقل بيانات ثابتة أو نطاق خاطئ.

**معيار الخروج:** اكتمال جميع الوحدات المتفق عليها في SRS دون بيانات ثابتة أو TODO متبقية في المسارات الحرجة.

---

## Phase 6 — التحصين الأمني والاختبارات الشاملة وجاهزية الإطلاق
- [ ] مراجعة OWASP الأساسية: Rate limiting (خصوصاً `auth` و`ai-valuation`)، Helmet، مراجعة CORS وCookies، فحص تسريب الأسرار في المستودع.
- [ ] اختبارات E2E شاملة لـ RBAC وOwnership عبر جميع الأدوار (`USER`, `OWNER`, `BROKER`, `ADMIN`).
- [ ] توثيق النشر والتشغيل والنسخ الاحتياطي داخل `README.md` و`docs/testing/`.
- [ ] مراجعة أداء استعلامات Prisma والفهارس (Indexes) بناءً على استعلامات البحث الحقيقية.
- [ ] تفعيل خط أنابيب Build/Release وتوثيق خطة التراجع (Rollback) لـ Prisma Migrations.

**معيار الخروج:** اجتياز جميع فحوصات CI/E2E/Security واعتماد Launch Readiness من PM وTech Lead.
