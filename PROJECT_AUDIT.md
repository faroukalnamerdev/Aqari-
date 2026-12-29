# تقرير فحص المشروع — `PROJECT_AUDIT.md`

> **نطاق الفحص:** جميع ملفات المستودع `/home/alnamr/Documents/Aqari` (باستثناء `.git/`).  
> **تاريخ المراجعة:** 2026-12-29  
> **الفرع النشط:** `develop` (مطابق لـ `main` و`origin/main` و`origin/develop` عند الالتزام `6d3d0e3`).  
> **المنهجية:** فحص فعلي لكل ملف داخل المستودع دون حذف أو تعديل أو تنفيذ منطق أعمال.

---

## 1. ملخص تنفيذي

يحتوي المستودع حالياً على **180 ملفاً** فعلياً (بدون `node_modules/` لأن الاعتماديات غير مثبتة أصلاً)، ويمر بمرحلة **انتقالية غير مكتملة** بين:

1. **نموذج واجهة أولي قديم في الجذر (`src/`, `index.html`, `public/`)**: مبني كقالب Vite أولي ويحتوي على لوحة تحكم **إدارة عقارات وإيجارات وصيانة ومدفوعات** ببيانات ثابتة، ولا يمكن تشغيله حالياً لغياب `package.json` في الجذر وكون `index.html` فارغاً تماماً داخل `<body>`.
2. **هيكل معماري حديث مضاف ومُدرج في Git (`staged` غير مُلتزم به بعد)** يشمل `backend/` (NestJS + Prisma)، و`frontend/` (React + TypeScript + Vite)، و`docs/`، و`.github/workflows/ci.yml`، و`.env.example`. هذا الهيكل يعكس منصة **إدراج عقارات ووساطة وتقييم بالذكاء الاصطناعي**، وجميع ملفاته تقريباً **هيكلية (Skeleton/Stub)** بدون منطق أعمال أو قواعد بيانات فعلية.

### أبرز المخاطر الفورية (Blockers)
- **تعارض نطاق العمل (Domain Mismatch):** واجهة الجذر `src/App.tsx` تمثل نظام *إدارة أملاك/إيجارات/صيانة/مدفوعات*، بينما `backend/` و`frontend/` و`docs/api/endpoints.md` تمثل نظام *منصة عقارية/وساطة/مفضلة/استفسارات/تقييم AI*.
- **غياب المتطلبات المرجعية:** المراجع البرمجية تذكر مراراً قواعد الأعمال `001-BR` إلى `008-BR` وملف `SRS`، لكن مجلد `docs/srs/` فارغ ولا يحتوي المستودع على أي وثيقة SRS أو قواعد أعمال.
- **عوائق تشغيل وبناء حقيقية:**
  - `frontend/` يفتقد `index.html` و`vite.config.ts` و`src/vite-env.d.ts`.
  - `backend/tsconfig.json` يتضمن `prisma/seed.ts` مما يغيّر مسار الإخراج المتوقع عند البناء (`dist/src/main.js` بدلاً من `dist/main.js` الذي يشغله `start:prod`).
  - `index.html` في الجذر يحتوي على `<body></body>` فارغ.
  - `.gitignore` لا يستثني `.env` أو `.env.*`.
  - `.github/CODEOWNERS` بصيغة خاطئة (`.@faroukalnamerdev`).
  - ملف عرضي غير متتبع في الجذر باسم `witch -c develop` (8,647 بايت) يحتوي مخرجات `git status --short`.
  - **166 ملفاً جديداً** في حالة `Changes to be committed` (Staged) لم تُلتزم (`commit`) بعد.

---

## 2. جرد الملفات الإجمالي وتصنيفها (180 ملفاً)

| الفئة | المسار | العدد | الحالة الهندسية |
| :--- | :--- | :---: | :--- |
| ملفات جذر أخرى | `.env.example`, `.gitignore`, `README.md`, `index.html`, `witch -c develop` | 5 | خليط: قالب غير مكتمل + `index.html` مكسور + ملف عرضي |
| أصول عامة في الجذر | `public/favicon.svg`, `public/icons.svg` | 2 | أصول قالب Vite افتراضية (غير مستخدمة) |
| كود الجذر القديم | `src/App.tsx`, `src/App.css`, `src/index.css`, `src/main.tsx`, `src/assets/*` | 7 | نموذج UI ثابت ببيانات وهمية + أصول Vite |
| إعدادات GitHub | `.github/CODEOWNERS`, `.github/workflows/ci.yml` | 2 | `CODEOWNERS` خاطئ صياغياً + CI هيكلي (TODO) |
| التوثيق | `docs/api/endpoints.md` + 5 ملفات `.gitkeep` | 6 | مسودة API أولية + 5 ملفات فارغة |
| إعدادات Backend | `backend/.env.example`, `backend/package.json`, `backend/tsconfig.json` | 3 | هيكل إعدادات يحتاج تصحيحات ومكتبات ناقصة |
| Prisma | `backend/prisma/schema.prisma`, `seed.ts`, `migrations/.gitkeep` | 3 | هيكلي (بدون Models أو Migrations) |
| نواة Backend | `backend/src/main.ts`, `backend/src/app.module.ts` | 2 | هيكلي جاهز مبدئياً (يحتاج تحسينات تشغيل) |
| Common Backend | `backend/src/common/**` | 4 | هيكلي بالكامل (Guards ترمي Exceptions) |
| Infrastructure Backend | `backend/src/infrastructure/**` | 6 | هيكلي بالكامل (Services فارغة) |
| Backend Modules (تعريفات) | `backend/src/modules/*/*.module.ts` | 10 | هيكلي مسجّل بالكامل في `AppModule` |
| Backend Controllers | `backend/src/modules/*/presentation/*.controller.ts` | 10 | هيكلي فارغ (بدون أي Routes) |
| Backend Services | `backend/src/modules/*/application/*.service.ts` | 10 | هيكلي فارغ (بدون أي Methods) |
| Backend Barrel Stubs | `backend/src/modules/*/{application/{dto,use-cases},domain/{entities,rules},infrastructure/repositories}/index.ts` | 50 | ملفات فارغة عملياً (`export {};` + تعليقات TODO) |
| إعدادات Frontend | `frontend/.env.example`, `frontend/package.json`, `frontend/tsconfig.json` | 3 | غير مكتمل (تنقص `index.html`, `vite.config.ts`, `vite-env.d.ts`) |
| نقطة دخول Frontend | `frontend/src/main.tsx` | 1 | هيكلي قابل للاستخدام بعد إضافة `index.html` |
| تطبيق وتوجيه Frontend | `frontend/src/app/App.tsx`, `routes/AppRoutes.tsx`, `routes/ProtectedRoute.tsx` | 3 | هيكلي (مسارات `TODO` وحارس غير موصول بالجلسة) |
| Frontend Shared | `frontend/src/shared/services/apiClient.ts` + 4 ملفات `index.ts` | 5 | `apiClient` هيكلي فيه خلل دمج headers + 4 Stubs |
| Frontend Features Roots | `frontend/src/features/*/index.ts` | 8 | ملفات إعادة تصدير فقط (Barrel) |
| Frontend Features Subdirs | `frontend/src/features/*/{components,hooks,pages,services,types}/index.ts` | 40 | ملفات فارغة عملياً (`export {};` + تعليقات TODO) |
| **الإجمالي** | | **180** | **متطابق 100% مع الجرد الفعلي** |

---

## 3. تصنيف الملفات حسب مستوى الاكتمال

### أ) ملفات مكتملة أو شبه قابلة للاستخدام كما هي (مع ملاحظات صيانة)
> لا يوجد في المشروع حالياً أي ملف يحقق **منطق أعمال مكتمل لإنتاج فعلي**، لكن الملفات التالية تؤدي دورها الهيكلي بصورة جيدة ويمكن الحفاظ عليها كأساس:
- `backend/src/app.module.ts` — يستورد جميع وحدات البنية التحتية (3) والميزات (10).
- `backend/src/main.ts` — يضبط `API_PREFIX` وCORS و`ValidationPipe` و`HttpExceptionFilter` (ينقصه تحميل `.env`، إغلاق آمن، وSwagger لاحقاً).
- `backend/src/modules/*/*.module.ts` (10 ملفات) — هيكل سليم مبدئياً لكنه يفتقد استيرادات الوحدات التابعة (مثل `JwtModule`).
- `backend/src/infrastructure/*/*.module.ts` (3 ملفات) — وحدات `@Global()` جاهزة كحاويات.
- `frontend/src/main.tsx` و`frontend/src/app/App.tsx` — جاهزة بمجرد إضافة `frontend/index.html` و`vite.config.ts`.
- `frontend/src/features/*/index.ts` (8 ملفات) — Barrels نظيفة لإعادة التصدير.
- `.env.example`, `backend/.env.example`, `frontend/.env.example` — قوالب بيئة آمنة بدون أسرار حقيقية (تحتاج توحيد التسمية بين الجذر والـ Backend).

### ب) ملفات نموذج أولي (UI Prototype) / بقايا قالب Vite قديم
- `src/App.tsx` (7,861 بايت) — نموذج واجهة عربية RTL متكامل بصرياً ولكن ببيانات ثابتة، وبنطاق أعمال مختلف (إدارة أملاك وإيجارات وصيانة ومدفوعات).
- `src/App.css` (11,624 بايت) — يمزج CSS افتراضياً من Vite (أسطر 1–167: `.counter`, `.hero`, `#next-steps`) مع CSS مصغر للوحة التحكم (سطر 168).
- `src/index.css` (438 بايت) و`src/main.tsx` (230 بايت).
- `public/favicon.svg`, `public/icons.svg`, `src/assets/hero.png`, `src/assets/react.svg`, `src/assets/vite.svg`.
- `README.md` (1,285 بايت) — نص قالب Vite/Oxlint افتراضي مع تكرار `# Aqari-` مرتين في النهاية.

### ج) ملفات هيكلية (Skeleton / TODO)
- **Backend:**
  - `backend/prisma/schema.prisma` (يحتوي `enum Role` فقط + قائمة TODO بـ 9 نماذج).
  - `backend/prisma/seed.ts` (يطبع رسالة فقط).
  - `backend/src/common/decorators/roles.decorator.ts`, `filters/http-exception.filter.ts`, `guards/jwt-auth.guard.ts`, `guards/roles.guard.ts`.
  - `backend/src/infrastructure/{prisma,storage,ai-adapter}/*.service.ts`.
  - `backend/src/modules/*/presentation/*.controller.ts` (10 ملفات بدون Endpoints).
  - `backend/src/modules/*/application/*.service.ts` (10 ملفات فارغة).
- **Frontend:**
  - `frontend/src/app/routes/AppRoutes.tsx` (كل المسارات عناصر `<div>TODO...</div>`).
  - `frontend/src/app/routes/ProtectedRoute.tsx` (لا يستقبل حالة مصادقة أو أدوار).
  - `frontend/src/shared/services/apiClient.ts` (دالة `fetch` مبدئية بدون Auth/Refresh/Error envelope).
- **CI والتوثيق:**
  - `.github/workflows/ci.yml` (خطوات `echo "TODO: ..."`).
  - `docs/api/endpoints.md` (18 مساراً كلها `TODO`).

### د) ملفات Stub فارغة برمجياً (تحتوي تعليقاً + `export {};` فقط)
- 50 ملف `index.ts` داخل طبقات الوحدات في `backend/src/modules/*/`.
- 40 ملف `index.ts` داخل المجلدات الفرعية لميزات `frontend/src/features/*/`.
- 4 ملفات `index.ts` داخل `frontend/src/shared/{components,hooks,types,utils}/`.

### هـ) ملفات صفرية البايت (Empty 0-byte files)
1. `backend/prisma/migrations/.gitkeep`
2. `docs/diagrams/.gitkeep`
3. `docs/proposal/.gitkeep`
4. `docs/srs/.gitkeep`
5. `docs/testing/.gitkeep`
6. `docs/ui-prototype/screens/.gitkeep`

### و) ملفات عرضية / غير صالحة
- `witch -c develop` (8,647 بايت، untracked) — يبدو أنه ناتج عن خطأ طباعة أمر `git switch -c develop` وحُفظ كمخرج لقائمة الملفات المُدرجة (166 سطراً مطابقة لحالة `git status`). **لا يُحذف الآن التزاماً بالقيود، ويوصى بأخذ موافقة Project Manager لإزالته أو تجاهله قبل الـ commit.**
- `.github/CODEOWNERS` (18 بايت) — المحتوى الحالي `.@faroukalnamerdev` غير صالح في GitHub.

---

## 4. التكرار والتعارض بين Root وFrontend

| البند | Root (`/`) | Frontend (`/frontend`) | نوع التعارض / الأثر |
| :--- | :--- | :--- | :--- |
| نقطة الدخول `main.tsx` | `src/main.tsx` (يحمّل `src/App.tsx` + `src/index.css`) | `frontend/src/main.tsx` (يحمّل `app/App.tsx` بـ `BrowserRouter`) | **تكرار ومساران متوازيان** لتطبيق React في المستودع |
| مكون `App` | `src/App.tsx` (واجهة عربية كاملة ثابتة) | `frontend/src/app/App.tsx` (هيكل التوجيه) | **تعارض وظيفي ونطاق عمل** |
| ملف `index.html` | موجود (`index.html`) لكنه **فارغ داخل `<body>`** | **غير موجود أصلاً** | لا يعمل أي من التطبيقين حالياً |
| ملف `package.json` | **غير موجود** | موجود (`@aqari-ai/frontend`) | كود الجذر لا يملك اعتماديات أو سكربتات تشغيل |
| إعدادات TypeScript / Vite | **غير موجودة** | `tsconfig.json` موجود، `vite.config.ts` و`vite-env.d.ts` غير موجودة | بناء Frontend سيفشل بدونها |
| أصول ثابتة وCSS | `public/*`, `src/assets/*`, `src/App.css`, `src/index.css` | لا يوجد أي CSS أو أصول | فصل غير واضح بين النموذج البصري والمشروع الفعلي |
| متغيرات البيئة `.env.example` | `POSTGRES_*`, `BACKEND_PORT`, `FRONTEND_PORT` | `VITE_API_BASE_URL` | الجذر يفترض Docker/DB Compose غير موجود؛ Backend يستخدم `DATABASE_URL` و`PORT` بدلاً من متغيرات الجذر |
| **نطاق العمل (Domain)** | **إدارة أملاك:** مستأجرون، عقود، صيانة، إيرادات، مدفوعات، "مديرة العقارات" | **منصة عقارية AI:** عقارات، وسطاء، مفضلة ومقارنة، استفسارات، تقييم AI، لوحات مالك/وسيط/أدمن | **تعارض جوهري** يجب حسمه مع أصحاب المصلحة قبل كتابة Schema أو APIs |

---

## 5. حالة Git والبيئة المحلية

- **الفروع الموجودة:**
  - `develop` (الفرع الحالي، `6d3d0e3`)
  - `main` (`6d3d0e3`)
  - `backup-before-merge` (`bcd0b5f`)
- **التغييرات الحالية:**
  - **166 ملفاً جديداً** في منطقة Staging (`Changes to be committed`) تشمل كامل `backend/` و`frontend/` و`docs/` و`.env.example` و`.github/workflows/ci.yml`.
  - **1 ملف غير متتبع:** `witch -c develop`.
- **حزم الاعتماديات وملفات القفل:**
  - لا توجد مجلدات `node_modules/` في الجذر أو `backend/` أو `frontend/`.
  - لا يوجد `package-lock.json` أو `pnpm-lock.yaml` أو `yarn.lock` — **مدير الحزم غير موحد/غير مقفول** بعد.
- **ملاحظة أمنية حول `.gitignore`:**
  - لا يحتوي `.gitignore` على `.env` أو `.env.*` أو `!.env.example` أو `*.tsbuildinfo` أو `coverage/`. هناك خطر حقيقي من قيام أحد أعضاء الفريق بعمل commit لأسرار محلية عند بدء التطوير.

---

## 6. أسئلة مفتوحة تتطلب قرار Project Manager قبل التطوير

1. هل تمثل واجهة الجذر `src/App.tsx` (إدارة أملاك/إيجارات/صيانة/مدفوعات) نموذجاً أولياً **ملغى/قديماً** لصالح نطاق `backend/` و`frontend/` (إدراج عقارات/وساطة/تقييم AI)، أم أن وحدات العقود والمستأجرين والصيانة والمدفوعات مطلوبة ضمن نطاق المشروع؟
2. أين تقع وثيقة `SRS` وقواعد الأعمال `001-BR` إلى `008-BR` المذكورة في التعليقات البرمجية؟
3. هل سيُحتفظ بكود الجذر (`src/`, `public/`, `index.html`) كأرشيف مرجعي أم يُنقل إلى `docs/ui-prototype/` بعد الموافقة؟
4. ما مدير الحزم المعتمد رسمياً للفريق (`npm` أم `pnpm` أم `yarn`)؟ وهل يُعتمد `docker-compose.yml` لقاعدة PostgreSQL أم إعداد محلي فقط؟
5. هل يُلتزم (commit) بالـ 166 ملفاً المُدرجة في `develop` الآن قبل فتح فروع العمل، أم بعد معالجة الملفات العرضية والنواقص التكوينية؟
