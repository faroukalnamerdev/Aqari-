# فجوات قاعدة البيانات — `DATABASE_GAPS.md`

> **المرجع الفعلي المفحوص:** `backend/prisma/schema.prisma`, `backend/prisma/seed.ts`, `backend/prisma/migrations/.gitkeep`, `backend/src/infrastructure/prisma/prisma.service.ts`.  
> **ملاحظة منهجية هامة:** لا يحتوي هذا المستند على افتراضات تُقدَّم كمتطلبات مؤكدة. جميع العناصر غير الموجودة فعلياً في المستودع مصنّفة بوضوح إما كـ **مذكورة في تعليقات TODO بالمشروع** أو **أسئلة مفتوحة تحتاج تأكيد SRS وقواعد الأعمال `001-BR..008-BR`**.

---

## 1. الوضع الحالي الفعلي

| الملف | الحجم | الحالة | المحتوى الفعلي |
| :--- | :---: | :--- | :--- |
| `backend/prisma/schema.prisma` | 565 بايت | هيكلي | `generator client` (`prisma-client-js`)، `datasource db` (`postgresql` عبر `DATABASE_URL`)، و`enum Role { USER, OWNER, BROKER, ADMIN }` فقط |
| `backend/prisma/seed.ts` | 544 بايت | هيكلي | دالة `main()` تطبع `Seed skeleton executed. No records created.` |
| `backend/prisma/migrations/.gitkeep` | 0 بايت | فارغ | **لا توجد أي Migrations** |
| `backend/src/infrastructure/prisma/prisma.service.ts` | 305 بايت | هيكلي | كلاس فارغ لا يرث `PrismaClient` |

**عدد الـ `model` المعرّفة حالياً في Prisma Schema:** **`0`**  
**عدد الـ `enum` المعرّفة حالياً في Prisma Schema:** **`1`** (`Role`)

---

## 2. مراجعة النماذج المذكورة في `TODO` داخل `schema.prisma`

يذكر `backend/prisma/schema.prisma` (الأسطر 20–29) **9 أسماء نماذج فقط كتعليقات TODO** بدون حقول أو علاقات أو فهارس:

| # | النموذج المذكور في TODO | الوحدة الخلفية المقابلة | ما هو ناقص قبل إنشائه (أسئلة يجب حسمها عبر SRS) |
| :---: | :--- | :--- | :--- |
| 1 | `User` | `auth`, `users` | الحقول الأساسية (email فريد؟ phone؟ passwordHash؟ isActive؟ emailVerified؟)، نوع المفتاح الأساسي (`UUID` أم `CUID` أم `Int`)، العلاقة مع `Role` (دور واحد أم متعدد؟)، الحذف المنطقي (`deletedAt`) أم الفعلي |
| 2 | `BrokerProfile` | `brokers` | نوع العلاقة مع `User` (هل هي 1:1؟)، بيانات الترخيص/الشركة/نبذة/المناطق، حالة التوثيق/الاعتماد من الأدمن (هل يحتاج Enum؟)، حقول المراجعة (مَن اعتمد ومتى؟) |
| 3 | `Property` | `properties` | مَن المالك الفعلي (`ownerId`) وهل يوجد `brokerId` اختياري؟ حقول الموقع (مدينة/حي/إحداثيات؟)، المساحة/الغرف/العملة/السعر (نوع عددي `Decimal` لتفادي أخطاء `Float` المالية)، نوع العقار والغرض (بيع/إيجار)، حالة الإعلان/المراجعة، الفهارس للبحث والتصفية |
| 4 | `PropertyImage` | `properties` + `StorageModule` | العلاقة `Property` 1:N `PropertyImage`، تخزين `url` أم `storageKey` (للتكامل مع `StorageService` وتوليد Signed URLs)، الترتيب `sortOrder`، الصورة الرئيسية `isPrimary`، سياسة `onDelete` |
| 5 | `Favorite` | `favorites` | العلاقة مع `User` و`Property`، ضرورة قيد تفرد مركب `@@unique([userId, propertyId])` لمنع التكرار، هل يتطلب `id` مستقل أم مفتاح مركب |
| 6 | `Inquiry` | `inquiries` | العلاقة بين المرسل (`senderId`/`userId`) و`Property` والمستلم (`owner`/`broker`)، نص الرسالة/وسيلة التواصل، حالة الاستفسار والردود (هل الاستفسار رسالة واحدة أم محادثة؟) |
| 7 | `AiValuation` | `ai-valuation` + `AiAdapterModule` | هل يرتبط بـ `Property` موجود دائماً أم يمكن تقييم عقار غير مدرج (مدخلات حرة `inputJson`)؟ ربطه بالـ `userId` طالب التقييم، نطاق التقدير/الثقة/نسخة النموذج (`modelVersion`)، تخزين مخرجات المزود الخارجي (`rawResponse` أو حقول مهيكلة) |
| 8 | `Report` | `reports` | هل يقصد به **بلاغ مخالفة/شكوى** (Moderation Report) على عقار/مستخدم أم **تقرير تحليلي/تصدير**؟ (الفرق يغير النموذج بالكامل!) علاقته بـ `reporterId`/`propertyId`/الأدمن المراجع وحالة المعالجة |
| 9 | `AuditLog` | `audit-logs` | تصميم جدول السجلات: `actorId` (اختياري لدعم أحداث النظام أو حذف المستخدم)، `action`، `entityType`، `entityId`، `metadata` (`Json`)، `ipAddress`/`userAgent` (وفق سياسة الخصوصية)، فهارس زمنية وبالـ entity، وسياسة عدم قابلية التعديل/الحذف (append-only) |

---

## 3. فجوات مرصودة من الملفات الأخرى (تحتاج تأكيد، وليست متطلبات مؤكدة)

### أ) فجوة جلسات المصادقة / Refresh Token
- يحدد `docs/api/endpoints.md` نقطتي `POST /auth/refresh` و`POST /auth/logout`، ويحدد `backend/.env.example` متغيرات `JWT_REFRESH_SECRET` و`JWT_REFRESH_EXPIRES_IN`.
- **ومع ذلك لا يوجد أي نموذج في قائمة TODO داخل `schema.prisma`** لتخزين Refresh Tokens أو الجلسات (مثل `RefreshToken` أو `Session`).
- **السؤال المفتوح للمعمارية/SRS:** هل يُعتمد إبطال الجلسات في PostgreSQL (جدول جلسات/Refresh Tokens مخزّن كـ hash) لدعم `logout` الحقيقي وتدوير الرموز (Token Rotation)، أم يُكتفى بآلية أخرى؟

### ب) غموض كلمة `Report`
- في `schema.prisma` و`endpoints.md` (`GET /reports` للأدمن فقط) لا يوجد أي وصف يوضح إن كان المقصود:
  1. **بلاغات إساءة/محتوى مخالف** من المستخدمين على العقارات/الوسطاء، أم
  2. **تقارير إحصائية/مالية** يصدرها الأدمن.
- **يجب حسم هذا المفهوم من الـ SRS قبل تصميم النموذج.**

### ج) تعارض نطاق العمل مع نموذج الجذر (`src/App.tsx`)
يحتوي نموذج الواجهة القديم `src/App.tsx` على مفاهيم **غير موجودة إطلاقاً** في `backend/prisma/schema.prisma` أو في وحدات الخلفية:
- **المستأجرون** (Tenants)
- **العقود** (Contracts / Leases)
- **الوحدات** الفرعية داخل العقار (Units)
- **طلبات الصيانة** (Maintenance Requests)
- **الإيرادات والمدفوعات** (Payments / Revenue)
- **الإشعارات** (Notifications — أيقونة الجرس)

> [!IMPORTANT]
> وفق قيود هذه المراجعة، **لا تُعد هذه الكيانات متطلبات مؤكدة** ما لم يُنص عليها صراحةً في SRS المعتمد. يُطلب تأكيد استبعادها أو إدراجها قبل تجميد المخطط.

### د) قرارات V1 Schema العامة الغائبة حالياً
1. **المفاتيح الأساسية:** UUID أم CUID أم BigInt؟
2. **التدقيق الزمني:** سياسة `createdAt` و`updatedAt` و`deletedAt` (Soft Delete) لكل نموذج.
3. **الـ Enums الناقصة:** لا يوجد أي `enum` غير `Role`؛ الحالات والأنواع المحتملة لكل من (`Property`, `BrokerProfile`, `Inquiry`, `Report`) يجب استخراجها من قواعد الأعمال `001-BR..008-BR`.
4. **الدقة المالية:** أي حقول أسعار أو تقديرات مالية يجب تأكيد استخدام `Decimal` مع العملة (`currency`) وليس `Float`.
5. **العلاقات وسياسات الحذف (`onDelete`):** يجب توثيق `Cascade` مقابل `Restrict` مقابل `SetNull` (خصوصاً لـ `AuditLog` و`Property` المرتبط بـ `Inquiry`/`AiValuation`).
6. **الفهارس والقيود الفريدة:** لا توجد قرارات مسجّلة حول فهارس البحث العقاري (المدينة/الحي/السعر/الحالة) أو فهارس التاريخ في `AuditLog` و`Inquiry`.
7. **إدارة متغيرات DB:** `backend/.env.example` يستخدم `DATABASE_URL` بينما `.env.example` في الجذر يستخدم `POSTGRES_HOST`/`POSTGRES_PORT`/`POSTGRES_DB`/`POSTGRES_USER`/`POSTGRES_PASSWORD` دون توضيح كيفية ربطهما أو وجود `docker-compose.yml`.

---

## 4. فجوات `seed.ts` والـ Migrations
- `backend/prisma/seed.ts` يتبع توجيهاً سليماً بعدم تثبيت بيانات تجريبية دائمة، لكنه لا يقرأ أي متغيرات بيئة لحساب Admin أولي (Bootstrap Admin) عند الحاجة.
- يجب التأكد من فصل `prisma/seed.ts` عن ناتج بناء التطبيق (`backend/tsconfig.json`) حتى لا يكسر مسار `dist/main.js`.
- يجب الاتفاق على سياسة **ملفات الهجرة (`prisma/migrations/`)**: من يملك صلاحية توليد وتعديل Migrations، وكيف تُحل تعارضات الدمج (انظر `TEAM_FILE_OWNERSHIP.md`).

---

## 5. قائمة التحقق قبل أول `prisma migrate dev`
- [ ] استلام واعتماد وثيقة SRS وقواعد الأعمال `001-BR..008-BR`.
- [ ] حسم تعارض النطاق مع `src/App.tsx` (هل النظام منصة عقارية/AI فقط أم يشمل إدارة إيجارات وصيانة؟).
- [ ] حسم مفهوم `Report` (بلاغات مخالفة أم تقارير تحليلية؟).
- [ ] حسم استراتيجية `RefreshToken`/`Session` لـ `logout` و`refresh`.
- [ ] الاتفاق على نوع المعرفات (`UUID`/`CUID`) والعملة والحذف المنطقي وسياسات `onDelete`.
- [ ] مراجعة العلاقات والقيود الفريدة (`@@unique`) والفهارس (`@@index`) واعتماد ERD داخل `docs/diagrams/`.
- [ ] تجهيز بيئة PostgreSQL محلية أو `docker-compose.yml` وتوحيد متغيرات `.env.example`.
