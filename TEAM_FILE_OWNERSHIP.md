# ملكية الملفات وحوكمة الفريق — `TEAM_FILE_OWNERSHIP.md`

> **الهدف:** منع تعارضات الدمج (Merge Conflicts) وحماية العقود المشتركة وأساسات الأمان قبل بدء التطوير الجماعي في مشروع Aqari AI.

---

## 1. مشكلة حرجة مكتشفة في `.github/CODEOWNERS`

المحتوى الحالي لملف `.github/CODEOWNERS` (18 بايت):
```text
.@faroukalnamerdev
```
**الخلل:** لا يحتوي على نمط مسار صحيح (النقطة ملتصقة باسم المستخدم). GitHub **يتجاهل هذا السطر تماماً** ولا يفرض مراجعة المالك عند فتح Pull Requests.

**مقترح للتصحيح (بعد موافقة Project Manager — لم يُعدَّل الملف بعد):**
- استخدام نمط مثل `* @faroukalnamerdev` كافتراضي، وإضافة مسارات صريحة للملفات المحمية أدناه مع أسماء حسابات GitHub الفعلية للفريق.

---

## 2. الملفات المشتركة والمحمية (ممنوع تعديلها دون موافقة Project Manager / Tech Lead)

| الفئة | المسارات المحمية | سبب الحماية | الخطر عند التعديل العشوائي |
| :--- | :--- | :--- | :--- |
| **حوكمة وCI** | `.github/CODEOWNERS`, `.github/workflows/ci.yml`, `.gitignore`, `README.md` | تتحكم في حماية الفروع والاختبارات الآلية ومنع تسريب الأسرار | كسر CI، تسريب `.env`، تعطيل مراجعات PR |
| **قوالب البيئة** | `.env.example`, `backend/.env.example`, `frontend/.env.example` | عقد المتغيرات البيئية لجميع المطورين وبيئات التشغيل | فشل تشغيل محلي/سحابي لباقي الفريق |
| **إدارة الحزم والبناء** | `backend/package.json`, `backend/tsconfig.json`, `frontend/package.json`, `frontend/tsconfig.json` (وملفات القفل و`vite.config.ts` و`nest-cli.json` و`frontend/index.html` عند إنشائها) | تغيير الاعتماديات أو إعدادات المترجم يؤثر على كل الوحدات | تعارضات Lockfile ضخمة وكسر البناء للجميع |
| **قاعدة البيانات والهجرة** | `backend/prisma/schema.prisma`, `backend/prisma/migrations/**`, `backend/prisma/seed.ts` | المصدر الواحد للحقيقة (Single Source of Truth) لنماذج البيانات والـ `Role` enum | تعارض Migrations، تلف مخطط DB، اختلاف الأنواع |
| **نواة Backend** | `backend/src/main.ts`, `backend/src/app.module.ts` | الإعدادات العالمية (CORS, Prefix, Pipes, Filters) وتسجيل الوحدات | كسر جميع الـ Endpoints أو فتح ثغرات CORS/Validation |
| **الأمان والعناصر المشتركة** | `backend/src/common/**` (`roles.decorator.ts`, `http-exception.filter.ts`, `jwt-auth.guard.ts`, `roles.guard.ts`) | قلب المصادقة (JWT) والتفويض (RBAC) وتنسيق الأخطاء | ثغرات أمنية حرجة أو تغيير شكل الأخطاء على الواجهة |
| **البنية التحتية المشتركة** | `backend/src/infrastructure/prisma/**`, `storage/**`, `ai-adapter/**` | محولات `@Global()` مشتركة بين عدة وحدات | كسر الاتصال بقاعدة البيانات أو التخزين أو AI |
| **نواة وتوجيه Frontend** | `frontend/src/main.tsx`, `frontend/src/app/App.tsx`, `frontend/src/app/routes/AppRoutes.tsx`, `frontend/src/app/routes/ProtectedRoute.tsx` | سجل المسارات المركزي وحماية صفحات الأدوار | تعارضات توجيه أو كشف مسارات محمية |
| **طبقة Shared Frontend** | `frontend/src/shared/services/apiClient.ts`, `frontend/src/shared/types/index.ts`, `frontend/src/shared/{components,hooks,utils}/index.ts` | عميل HTTP الموحد والأنواع المشتركة (مثل `Role` وأغلفة الاستجابة/الخطأ) | كسر جميع طلبات API بين الميزات |
| **عقود التوثيق** | `docs/api/endpoints.md`, `docs/srs/**` | العقد الرسمي بين Backend وFrontend وQA | انحراف التنفيذ (Contract Drift) بين الفرق |
| **الجذر القديم** | `src/**`, `index.html`, `public/**` | بانتظار قرار PM بشأن الأرشفة/الإزالة | ضياع عمل المطورين داخل التطبيق الخطأ |

---

## 3. مصفوفة ملكية مقترحة للميزات (بعد إقرار التقسيم مع PM)

> جميع أسماء الفرق/الأدوار أدناه مقترحات **تنظيمية** تُملأ بأسماء الأعضاء الفعلية عند بدء المرحلة 2.

| مسار Backend | مسار Frontend | المالك المقترح | ملفات مشتركة قد يتقاطع معها (يتطلب تنسيق PR) |
| :--- | :--- | :--- | :--- |
| `backend/src/modules/auth/` | `frontend/src/features/auth/` | فريق Core / Auth | `schema.prisma`, `common/guards/*`, `apiClient.ts`, `ProtectedRoute.tsx` |
| `backend/src/modules/users/` | (تحت `auth` و`admin-dashboard`) | فريق Core / Auth | `schema.prisma`, `common/decorators/roles.decorator.ts` |
| `backend/src/modules/properties/` | `frontend/src/features/properties/` | فريق Properties | `schema.prisma`, `infrastructure/storage/`, `AppRoutes.tsx` |
| `backend/src/modules/brokers/` | (تحت `broker-dashboard` أو ميزة `brokers` جديدة بعد الموافقة) | فريق Properties / Marketplace | `schema.prisma`, `docs/api/endpoints.md` |
| `backend/src/modules/favorites/` | `frontend/src/features/favorites-compare/` | فريق Buyer Experience | `schema.prisma`, `properties` (قراءة فقط عبر Service) |
| `backend/src/modules/inquiries/` | `frontend/src/features/inquiries/` | فريق Buyer Experience | `schema.prisma`, `properties` (تحقق وجود/ملكية) |
| `backend/src/modules/ai-valuation/` | `frontend/src/features/ai-valuation/` | فريق AI / Integration | `infrastructure/ai-adapter/`, `schema.prisma` |
| `backend/src/modules/dashboard/` | `frontend/src/features/{owner,broker,admin}-dashboard/` | فريق Dashboards | عقود قراءة من الوحدات الأخرى (لا يعدّل جداولها) |
| `backend/src/modules/reports/` | (ضمن `admin-dashboard` بعد تأكيد SRS) | فريق Admin / Governance | `schema.prisma`, `audit-logs` |
| `backend/src/modules/audit-logs/` | (ضمن `admin-dashboard`) | فريق Admin / Governance | `common/` (عند ربط التسجيل التلقائي) |

### قواعد العمل الجماعي داخل كل Module
1. لا يستورد Backend Module مباشرة من `infrastructure/repositories/` لوحدة أخرى؛ التواصل بين الوحدات يكون عبر الـ exported Service / Interface فقط.
2. لا يغيّر أي مطور `backend/prisma/schema.prisma` داخل PR ميزة عادية بدون تنسيق مسبق؛ تُعزل تعديلات Schema وMigrations في PR مخصص يراجعه Tech Lead/PM.
3. أي تغيير في مسار API أو DTO يُحدَّث بالتزامن في `docs/api/endpoints.md`.
4. لا يبدأ تطوير ميزات جديدة على الجذر (`src/`) مطلقاً؛ العمل الفعلي يكون في `frontend/` و`backend/` فقط (بعد حسم قرار الجذر).

---

## 4. ملاحظات حوكمة الفروع وCI
- **الوضع الحالي:** `main` و`develop` متطابقان (`6d3d0e3`)، و166 ملفاً جديداً مُدرجة (staged) لم تُلتزم بعد، وملف `.github/workflows/ci.yml` يعمل على `main` فقط (`branches: [main]`).
- **التوصية:**
  - تفعيل CI أيضاً على `develop` (دفع وPull Request).
  - منع الدفع المباشر (Direct Push) على `main` و`develop` عبر Branch Protection Rules على GitHub، وإلزام PR مع مراجعة CODEOWNERS ونجاح CI.
  - العمل عبر فروع قصيرة العمر مثل `feat/<module>-<task>` و`fix/<area>-<issue>`.
  - معالجة ملف `witch -c develop` غير المتتبع قبل أول commit.
