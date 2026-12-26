# miaoHome 迁移进度报告

> **Date:** 2026-12-25  
> **Branch:** `nextjs-migration`  
> **Status:** Phase 0-4 全部完成 ✅ 已部署到 GCP Cloud Run，Google OAuth 已配置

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
| `CatCard.tsx` | Client | Link 替换, `next/image`, 支持 `slug` prop |
| `CalendarWidget.tsx` | Client | `import.meta.env.VITE_*` → `process.env.NEXT_PUBLIC_*` |
| `PageTransition.tsx` | Client | 新建，替代 AnimatePresence 页面过渡 |
| `Providers.tsx` | Client | 新建，SessionProvider wrapper |

**页面迁移：**

| 旧路径 | 新路径 | 说明 |
|--------|--------|------|
| `pages/Home.jsx` | `src/app/page.tsx` + `HomeContent.tsx` | Server wrapper + Client content |
| `pages/Cats.jsx` | `src/app/cats/page.tsx` + `CatsPageContent.tsx` | 从 DB 读数据 |
| `pages/CatDetail.jsx` | `src/app/cats/[slug]/page.tsx` + `CatDetailContent.tsx` | 从 DB 读数据，`generateStaticParams` |
| `pages/Services.jsx` | `src/app/services/page.tsx` + `ServicesContent.tsx` | Server wrapper + Client content |
| `pages/About.jsx` | `src/app/about/page.tsx` + `AboutContent.tsx` | Server wrapper + Client content |
| `pages/Contact.jsx` | `src/app/contact/page.tsx` + `ContactContent.tsx` | Server wrapper + Client content |

### Phase 2: 数据库 + 认证 ✅

**数据库：**
- Prisma 5.22
- **开发环境：** Neon PostgreSQL（US West Oregon）
- **生产环境：** Cloud SQL PostgreSQL 15（us-west1）
- 完整 schema 包含 14 个 model + 7 个 enum（见 `prisma/schema.prisma`）
- `prisma/seed.ts` — 11 只猫 + 3 个价格规则 + Admin 用户（含 passwordHash）
- `src/lib/db.ts` — Prisma client singleton

**认证：**
- NextAuth v5 (beta.25) + PrismaAdapter + JWT session + `trustHost: true`
- Providers: Google OAuth（需配置 credentials）+ Email/Password（bcryptjs）
- `src/auth.ts` — 核心配置，JWT callback 注入 role + id
- `src/middleware.ts` — 保护 `/dashboard`, `/admin`, `/booking`

**Admin 账号：**
- Email: `lynnliqianyi1215@gmail.com`
- Password: `miaohome123`
- Role: ADMIN

### Phase 3: 预约系统 + Dashboard ✅

**核心业务逻辑：**
- `src/lib/booking/state-machine.ts` — 10 种状态转换 + 角色权限 + 状态标签
- `src/lib/booking/transition.ts` — Prisma 事务化转换 + 审计日志 + 邮件通知
- `src/lib/booking/pricing.ts` — 价格规则匹配 + 计算

**Server Actions：**
- `src/lib/actions/pet.ts` — CRUD（创建/更新/软删除/查询）
- `src/lib/actions/booking.ts` — 创建预约/取消/查询/详情 + 新预约通知 Admin
- `src/lib/actions/admin.ts` — 全部预约/状态变更/备注/统计

**用户页面：**
- `/dashboard` — 预约列表
- `/dashboard/pets` — 猫咪管理（CRUD 表单）
- `/dashboard/profile` — 个人资料编辑
- `/booking/new` — 4 步预约表单（选服务 → 日期 → 猫咪 → 确认）
- `/booking/[id]` — 预约详情 + 状态时间线 + 操作按钮

**管理后台：**
- `/admin` — 概览看板（待审核/服务中/总预约/用户数）
- `/admin/bookings` — 全部预约 + 状态筛选 tab + 分页
- `/admin/cats` — Lynn 的猫展示
- `/admin/users` — 用户列表 + 统计表格

### Phase 4: 部署 + 打磨 ✅

#### 4.1 清理 ✅
- [x] 删除旧 Vite 文件（App.jsx, main.jsx, index.html, src/data/cats.js）
- [x] 删除旧 JSX 组件和页面
- [x] 移除 `react-router-dom` 依赖
- [x] 修复 TypeScript 编译错误（Decimal type rendering）

#### 4.2 SEO + 性能 ✅
- [x] Root layout: `title.template`, `metadataBase`, OpenGraph
- [x] 所有 13 个页面添加 metadata / generateMetadata
- [x] Client Component 页面拆分为 Server wrapper + Client content
- [x] `<img>` → Next.js `<Image>`（CatCard, CatDetail, About, Admin Cats）
- [x] `loading.tsx` — 根路由 + cats + dashboard + admin
- [x] `error.tsx` — 全局错误边界

#### 4.3 Docker + CI/CD ✅
- [x] `Dockerfile` — multi-stage build, openssl, prisma schema copy, dummy DATABASE_URL for build
- [x] `.dockerignore`
- [x] `cloudbuild.yaml` — Cloud Build pipeline

#### 4.4 通知系统 ✅
- [x] `src/lib/notifications/email.ts` — Resend（lazy init，build-safe）
- [x] 6 种邮件模板：new booking, confirmed, rejected, cancelled, service started, completed
- [x] 集成到状态转换 + 预约创建

#### 4.5 GCP 基础设施 ✅
- [x] Cloud SQL PostgreSQL 15 (us-west1, db-f1-micro)
- [x] VPC Connector (`miaohome-connector`)
- [x] Artifact Registry (`miaohome`)
- [x] Secret Manager（DATABASE_URL, NEXTAUTH_SECRET, NEXTAUTH_URL, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, RESEND_API_KEY）
- [x] Cloud Run 部署（`miaohome-web`, scale 0-3, 512Mi）
- [x] 数据库 schema push + seed（11 猫 + 3 价格规则 + Admin）
- [x] NextAuth `trustHost: true` 修复
- [x] 查库页面 `force-dynamic` 适配 Docker build

#### 4.6 Google OAuth ✅
- [x] 配置 Google OAuth credentials（复用 miaostory 项目已有的 OAuth client）
- [x] 更新 Secret Manager 中的 `GOOGLE_CLIENT_ID` 和 `GOOGLE_CLIENT_SECRET`
- [x] 添加生产环境 redirect URI
- [x] User model 添加 `image` 字段（NextAuth Prisma Adapter 要求）
- [x] Google 登录验证通过

#### 4.7 部署修复记录
- Dockerfile: 需要在 deps 阶段 COPY prisma schema（npm postinstall 触发 prisma generate）
- Dockerfile: 需要 `apk add openssl`（Alpine 上 Prisma 需要）
- Dockerfile: build 阶段需要 dummy `DATABASE_URL` 避免预渲染失败
- 查库页面（home, cats, admin/cats, admin/users）需要 `export const dynamic = 'force-dynamic'`
- `generateStaticParams` 需要 try/catch 降级
- Cloud SQL Auth Proxy: 需要 `gcloud auth application-default set-quota-project miaostory`
- DATABASE_URL: 密码中的 `!` 需 URL 编码为 `%21`，格式需含 `@localhost`
- seed.ts: Admin 用户需要 `passwordHash` 才能密码登录
- User model 需要 `image String?` 字段，否则 Google OAuth 创建用户时报 `Unknown argument 'image'`

---

## 生产环境信息

| 项目 | 值 |
|------|-----|
| GCP Project | `miaostory` (ID: 258237776184) |
| Cloud Run URL | https://miaohome-web-258237776184.us-west1.run.app |
| Cloud SQL Instance | `miaostory:us-west1:miaohome-db` (db-f1-micro) |
| Database | `miaohome` (user: `miaohome_user`) |
| Region | us-west1 (Oregon) |
| Docker Image | `us-west1-docker.pkg.dev/miaostory/miaohome/web:v3` |

**部署命令：**
```bash
# 构建 + 推送
gcloud builds submit --tag us-west1-docker.pkg.dev/miaostory/miaohome/web:v3

# 部署
gcloud run deploy miaohome-web \
  --image=us-west1-docker.pkg.dev/miaostory/miaohome/web:v3 \
  --region=us-west1

# 数据库操作（通过 proxy）
cloud-sql-proxy miaostory:us-west1:miaohome-db --port=5433
DATABASE_URL="postgresql://miaohome_user:MiaoApp2026Secure%21@localhost:5433/miaohome" npx prisma db push
```

---

## 下一步 TODO

### 近期（优先级高）
- [x] **Resend API Key** — 注册 resend.com，获取 API key，更新 Secret Manager：`echo -n "re_xxxx" | gcloud secrets versions add RESEND_API_KEY --data-file=-`
- [ ] **Cloud Build CI/CD trigger** — 连接 GitHub 仓库，push to main 自动部署
- [ ] **自定义域名 + SSL** — `gcloud run domain-mappings create`，配置 DNS CNAME

### 中期（功能完善）
- [ ] Admin 猫咪 CRUD 完整功能（目前只有展示，需要添加/编辑/删除表单）
- [ ] Admin 价格规则管理页面（目前只能通过 Prisma Studio 管理）
- [ ] Pet 编辑页面（`/dashboard/pets/[id]`）
- [ ] Contact 页面 Formspree → Server Action + Resend
- [ ] 数据库 CHECK 约束（见 SYSTEM_DESIGN.md 3.4）

### 远期（未来增强）
- [ ] Stripe 支付集成（架构已预留 PAYMENT_PENDING/PAID 状态 + Payment 表）
- [ ] 站内通知（Notification 表 + 铃铛 UI）
- [ ] WeChat OAuth
- [ ] Cloud CDN 配置
- [ ] 评价系统

---

## 技术栈

| 层 | 技术 |
|----|------|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript 5.5 |
| Styling | Tailwind CSS 3.4 |
| Animation | Framer Motion 11.3 |
| ORM | Prisma 5.22 |
| Database (Dev) | PostgreSQL (Neon, US West Oregon) |
| Database (Prod) | PostgreSQL 15 (Cloud SQL, us-west1) |
| Auth | NextAuth v5 beta.25 (JWT + PrismaAdapter) |
| Email | Resend |
| Icons | Lucide React |
| Container | Docker (node:20-alpine, standalone) |
| CI/CD | Cloud Build → Artifact Registry → Cloud Run |
| Infra | GCP (Cloud Run, Cloud SQL, VPC, Secret Manager) |

## 如何运行

```bash
# 安装依赖
npm install

# 本地开发（使用 Neon 数据库）
npm run dev

# 数据库操作
npm run db:push     # 推送 schema
npm run db:seed     # 运行种子
npm run db:studio   # Prisma Studio GUI

# Docker 本地测试
docker build -t miaohome .
docker run -p 8080:8080 --env-file .env miaohome
```

**Admin 登录：**
- Email: `lynnliqianyi1215@gmail.com`
- Password: `miaohome123`
