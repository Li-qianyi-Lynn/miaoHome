# miaoHome 迁移进度报告

> **Date:** 2026-12-24  
> **Branch:** `nextjs-migration`  
> **Status:** Phase 3 完成，Phase 4 待开始

---

## 已完成

### Phase 0: 项目脚手架 ✅

- Vite 卸载，Next.js 14 + TypeScript 5.5 安装
- `next.config.mjs` — standalone output（适配 Docker/Cloud Run）
- `tsconfig.json` — `@/*` 路径别名
- `tailwind.config.js` — content 路径更新 + CSS variable 字体
- `postcss.config.mjs` — 重命名
- `package.json` — scripts 更新（next dev/build/start + prisma 命令）
- `.gitignore` — 加入 `.next/`, `out/`, `next-env.d.ts`, `.neon`
- `src/app/layout.tsx` — Root layout（next/font 加载 Playfair Display + Inter）
- `src/app/globals.css` — 从 `src/index.css` 复制
- `src/app/not-found.tsx` — 404 页面

### Phase 1: 静态页面迁移 ✅

**组件迁移（.jsx → .tsx）：**

| 组件 | 类型 | 关键变更 |
|------|------|---------|
| `SpaceNeedle.tsx` | Server | 加 prop 类型 |
| `CatSvg.tsx` | Server | 加 prop 类型 |
| `Navbar.tsx` | Client | `react-router-dom` → `next/link` + `usePathname()`, 加 auth 状态 |
| `Hero.tsx` | Client | Link `to=` → `href=`, 保持 framer-motion hooks |
| `Footer.tsx` | Client | Link 替换 |
| `CatCard.tsx` | Client | Link 替换, 支持 `slug` prop |
| `CalendarWidget.tsx` | Client | `import.meta.env.VITE_*` → `process.env.NEXT_PUBLIC_*` |
| `PageTransition.tsx` | Client | 新建，替代 AnimatePresence 页面过渡 |
| `Providers.tsx` | Client | 新建，SessionProvider wrapper |

**页面迁移：**

| 旧路径 | 新路径 | 说明 |
|--------|--------|------|
| `pages/Home.jsx` | `src/app/page.tsx` + `HomeContent.tsx` | Server wrapper + Client content |
| `pages/Cats.jsx` | `src/app/cats/page.tsx` + `CatsPageContent.tsx` | 从 DB 读数据 |
| `pages/CatDetail.jsx` | `src/app/cats/[slug]/page.tsx` + `CatDetailContent.tsx` | 从 DB 读数据，`generateStaticParams` |
| `pages/Services.jsx` | `src/app/services/page.tsx` | Client Component |
| `pages/About.jsx` | `src/app/about/page.tsx` | Client Component |
| `pages/Contact.jsx` | `src/app/contact/page.tsx` | Client Component，保留 Formspree |

**工具文件：**
- `src/lib/utils/catAge.ts` — 加 TypeScript 类型
- `src/lib/data/cats.ts` — 数据文件（Phase 2 后部分页面改为从 DB 读取）

### Phase 2: 数据库 + 认证 ✅

**数据库：**
- Prisma 5.22 + Neon PostgreSQL（US West Oregon）
- 完整 schema 包含 14 个 model + 7 个 enum（见 `prisma/schema.prisma`）
  - Auth: Account, Session, VerificationToken
  - 业务: User, Pet, Cat, PricingRule, Booking, BookingPet, BookingStatusHistory, Payment
- `prisma/seed.ts` — 11 只猫 + 3 个价格规则 + Admin 用户（已执行）
- `src/lib/db.ts` — Prisma client singleton

**认证：**
- NextAuth v5 (beta.25) + PrismaAdapter + JWT session
- Providers: Google OAuth（需配置 credentials）+ Email/Password（bcryptjs）
- `src/auth.ts` — 核心配置，JWT callback 注入 role + id
- `src/app/api/auth/[...nextauth]/route.ts` — handler
- `src/middleware.ts` — 保护 `/dashboard`, `/admin`, `/booking`
- `src/app/auth/signin/page.tsx` — 登录页（Google 按钮 + 表单）
- `src/app/auth/signup/page.tsx` — 注册页
- `src/lib/actions/auth.ts` — signUp Server Action

**Admin 账号：**
- Email: `lynnliqianyi1215@gmail.com`
- Password: `miaohome123`
- Role: ADMIN

### Phase 3: 预约系统 + Dashboard ✅

**核心业务逻辑：**
- `src/lib/booking/state-machine.ts` — 10 种状态转换 + 角色权限 + 状态标签
- `src/lib/booking/transition.ts` — Prisma 事务化转换 + 审计日志
- `src/lib/booking/pricing.ts` — 价格规则匹配 + 计算

**Server Actions：**
- `src/lib/actions/pet.ts` — CRUD（创建/更新/软删除/查询）
- `src/lib/actions/booking.ts` — 创建预约/取消/查询/详情
- `src/lib/actions/admin.ts` — 全部预约/状态变更/备注/统计

**用户页面：**
- `/dashboard` — 预约列表（Server Component，从 DB 读取）
- `/dashboard/pets` — 猫咪管理（Client Component，CRUD 表单）
- `/dashboard/profile` — 个人资料编辑（API Route `/api/profile`）
- `/booking/new` — 4 步预约表单（选服务 → 日期 → 猫咪 → 确认）
- `/booking/[id]` — 预约详情 + 状态时间线 + 操作按钮

**管理后台：**
- `/admin` — 概览看板（待审核/服务中/总预约/用户数）
- `/admin/bookings` — 全部预约 + 状态筛选 tab + 分页
- `/admin/cats` — Lynn 的猫展示
- `/admin/users` — 用户列表 + 统计表格

**路由保护：**
- 未登录 → 307 redirect 到 `/auth/signin`
- 非 ADMIN → redirect 到 `/dashboard`

---

## 待完成

### Phase 4: 部署 + 打磨

#### 4.1 Docker + CI/CD
- [ ] `Dockerfile` — multi-stage build（见 SYSTEM_DESIGN.md 2.5）
- [ ] `.dockerignore`
- [ ] `cloudbuild.yaml` — Cloud Build CI/CD pipeline

#### 4.2 SEO + 性能
- [ ] 各页面 `metadata` export / `generateMetadata()`
- [ ] `<img>` → Next.js `<Image>` 组件
- [ ] `loading.tsx` — Suspense boundaries
- [ ] `error.tsx` — Error boundaries

#### 4.3 通知系统
- [ ] `src/lib/notifications/email.ts` — Resend 集成
- [ ] Email 模板（booking confirmed/rejected/cancelled 等）
- [ ] Contact 页面 Formspree → Server Action + Resend

#### 4.4 Google OAuth 配置
- [ ] 在 Google Cloud Console 创建 OAuth 2.0 credentials
- [ ] 填入 `GOOGLE_CLIENT_ID` 和 `GOOGLE_CLIENT_SECRET`
- [ ] 配置 Authorized redirect URI: `http://localhost:3000/api/auth/callback/google`

#### 4.5 清理
- [ ] 删除旧文件：`src/App.jsx`, `src/main.jsx`, `src/data/cats.js`, `index.html`
- [ ] 移除 `react-router-dom` 依赖
- [ ] 确认 `npm run build` 无错误

#### 4.6 GCP 基础设施
- [ ] Cloud SQL (PostgreSQL 15, us-west1)
- [ ] VPC Connector
- [ ] Secret Manager
- [ ] Cloud Build trigger
- [ ] 自定义域名 + SSL

#### 4.7 未来增强
- [ ] Admin 猫咪 CRUD 完整功能（目前只有展示）
- [ ] Admin 价格规则管理页面
- [ ] 站内通知（Notification 表 + 铃铛）
- [ ] Stripe 支付集成
- [ ] 数据库 CHECK 约束（见 SYSTEM_DESIGN.md 3.4）
- [ ] Pet 编辑页面（`/dashboard/pets/[id]`）

---

## 项目结构（当前）

```
miaoHome/
├── prisma/
│   ├── schema.prisma          # 完整数据库 schema (14 models)
│   └── seed.ts                # 种子数据（11 猫 + 3 价格 + Admin）
├── src/
│   ├── app/
│   │   ├── layout.tsx         # Root layout (fonts + Navbar + Footer + Providers)
│   │   ├── page.tsx           # Home (Server → HomeContent client)
│   │   ├── HomeContent.tsx    # Home 页面内容
│   │   ├── globals.css
│   │   ├── not-found.tsx
│   │   ├── cats/
│   │   │   ├── page.tsx       # 猫咪列表 (Server → DB)
│   │   │   ├── CatsPageContent.tsx
│   │   │   └── [slug]/
│   │   │       ├── page.tsx   # 猫咪详情 (Server → DB)
│   │   │       └── CatDetailContent.tsx
│   │   ├── services/page.tsx
│   │   ├── about/page.tsx
│   │   ├── contact/page.tsx
│   │   ├── auth/
│   │   │   ├── signin/page.tsx
│   │   │   └── signup/page.tsx
│   │   ├── booking/
│   │   │   ├── new/page.tsx   # 4 步预约表单
│   │   │   └── [id]/
│   │   │       ├── page.tsx
│   │   │       └── BookingDetailContent.tsx
│   │   ├── dashboard/
│   │   │   ├── layout.tsx     # Dashboard 侧栏
│   │   │   ├── page.tsx       # 预约列表
│   │   │   ├── pets/page.tsx  # 猫咪 CRUD
│   │   │   └── profile/page.tsx
│   │   ├── admin/
│   │   │   ├── layout.tsx     # Admin 侧栏 (ADMIN only)
│   │   │   ├── page.tsx       # 概览看板
│   │   │   ├── bookings/page.tsx
│   │   │   ├── cats/page.tsx
│   │   │   └── users/page.tsx
│   │   └── api/
│   │       ├── auth/[...nextauth]/route.ts
│   │       └── profile/route.ts
│   ├── components/
│   │   ├── Navbar.tsx         # + auth 状态
│   │   ├── Footer.tsx
│   │   ├── Hero.tsx
│   │   ├── CatCard.tsx
│   │   ├── CalendarWidget.tsx
│   │   ├── SpaceNeedle.tsx
│   │   ├── CatSvg.tsx
│   │   ├── PageTransition.tsx
│   │   └── Providers.tsx      # SessionProvider
│   ├── lib/
│   │   ├── db.ts              # Prisma singleton
│   │   ├── booking/
│   │   │   ├── state-machine.ts
│   │   │   ├── transition.ts
│   │   │   └── pricing.ts
│   │   ├── actions/
│   │   │   ├── auth.ts
│   │   │   ├── pet.ts
│   │   │   ├── booking.ts
│   │   │   └── admin.ts
│   │   ├── data/cats.ts       # 静态数据（仍被 Home/Services 页引用）
│   │   └── utils/catAge.ts
│   ├── auth.ts                # NextAuth 配置
│   └── middleware.ts          # 路由保护
├── next.config.mjs
├── tsconfig.json
├── tailwind.config.js
├── postcss.config.mjs
├── SYSTEM_DESIGN.md           # 系统设计文档
└── PROGRESS.md                # 本文件
```

## 技术栈

| 层 | 技术 |
|----|------|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript 5.5 |
| Styling | Tailwind CSS 3.4 |
| Animation | Framer Motion 11.3 |
| ORM | Prisma 5.22 |
| Database | PostgreSQL (Neon, US West Oregon) |
| Auth | NextAuth v5 beta.25 (JWT + PrismaAdapter) |
| Icons | Lucide React |

## 如何运行

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 数据库操作
npm run db:push     # 推送 schema
npm run db:seed     # 运行种子
npm run db:studio   # Prisma Studio GUI
```

**Admin 登录：**
- Email: `lynnliqianyi1215@gmail.com`
- Password: `miaohome123`
