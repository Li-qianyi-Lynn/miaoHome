# miaoHome System Design Document

> **Date:** 2026-12-24  
> **Author:** Lynn  
> **Status:** Draft  

---

## 1. Overview

miaoHome 是一个西雅图地区的猫咪寄养服务平台。当前版本是纯静态 React 站点（Vite + Tailwind CSS），猫咪数据硬编码在 JS 文件中，用户通过 Formspree 表单联系。

**本次改造目标：** 将 miaoHome 从信息展示站升级为可交易的服务预约平台，参考 Rover.com / Airbnb 的预约流程模型。

### 1.1 核心需求

1. **用户认证** — 注册、登录、OAuth、个人资料管理
2. **预约系统** — 用户在线提交寄养申请，状态机驱动流转
3. **管理后台** — Lynn（管理员）收到通知、审核预约、更新状态
4. **数据持久化** — 用户、猫咪、订单等数据入库
5. **支付预留** — 架构上预留 Stripe 集成点，本期不实现

### 1.2 非功能需求

- 保持现有双语（中/英）体验
- 移动端优先的响应式设计不变
- 部署在 GCP（Cloud Run），数据库用 Cloud SQL
- 单管理员模式（Lynn），未来可扩展为多 sitter

---

## 2. Architecture Overview

### 2.1 技术选型

| Layer | Current | Target | Why |
|-------|---------|--------|-----|
| **Framework** | React + Vite | **Next.js 14 (App Router)** | SSR/SSG、API Routes、Server Actions，全栈一体 |
| **Language** | JavaScript | **TypeScript** | 类型安全，减少运行时错误 |
| **Styling** | Tailwind CSS | **Tailwind CSS** (保持) | 无需变更 |
| **ORM** | 无 | **Prisma** | 类型安全的数据库访问，migration 管理 |
| **Database** | 无 | **PostgreSQL (Cloud SQL)** | 关系型，适合订单/用户/猫咪关联查询，GCP 托管 |
| **Auth** | 无 | **NextAuth.js (Auth.js v5)** | 支持 OAuth + Credentials，Session 管理 |
| **Email** | Formspree | **Resend** | 程序化发送，React Email 模板支持 |
| **File Storage** | `/public` 静态目录 | **Cloud Storage (GCS)** | 用户上传猫咪照片，GCP 原生 |
| **Payment** | 无 | **Stripe (预留)** | 本期不实现，架构预留 |
| **Deploy** | Vercel | **Cloud Run (GCP)** | 容器化部署，自动扩缩，按请求计费 |
| **CI/CD** | 无 | **Cloud Build + Artifact Registry** | 自动构建 Docker 镜像，推送到 Cloud Run |
| **CDN** | 无 | **Cloud CDN (via Load Balancer)** | 静态资源加速，全球边缘缓存 |
| **DNS** | 无 | **Cloud DNS** (可选) | 域名管理，或继续用第三方 DNS |

### 2.2 整体架构图

```
┌──────────────────────────────────────────────────────────────────┐
│                        Client (Browser)                           │
│  Next.js App Router (React Server Components + Client Components) │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────────┐     │
│  │  Pages    │ │  Auth UI │ │ Booking  │ │  Admin Dashboard │     │
│  │ (公开页面) │ │ (登录注册) │ │  (预约)   │ │  (管理后台)       │     │
│  └──────────┘ └──────────┘ └──────────┘ └──────────────────┘     │
└──────────────────────────┬───────────────────────────────────────┘
                           │ HTTPS
┌──────────────────────────▼───────────────────────────────────────┐
│                   GCP Cloud Run                                   │
│          (Docker Container, auto-scaling 0→N)                     │
│  ┌──────────────────────────────────────────────────────────┐     │
│  │                 Next.js Server                            │     │
│  │  ┌──────────────────┐  ┌──────────────────┐              │     │
│  │  │  Server Actions   │  │  API Routes      │              │     │
│  │  │  (Mutations)      │  │  (/api/webhooks) │              │     │
│  │  └────────┬─────────┘  └────────┬─────────┘              │     │
│  │           │                      │                        │     │
│  │  ┌────────▼──────────────────────▼─────────┐             │     │
│  │  │           Service Layer                  │             │     │
│  │  │  ┌────────┐ ┌─────────┐ ┌────────────┐  │             │     │
│  │  │  │ Auth   │ │ Booking │ │ Notification│  │             │     │
│  │  │  │Service │ │ Service │ │ Service     │  │             │     │
│  │  │  └────┬───┘ └────┬────┘ └─────┬──────┘  │             │     │
│  │  │       │          │            │          │             │     │
│  │  │  ┌────▼──────────▼────────────▼──────┐  │             │     │
│  │  │  │         Prisma ORM                │  │             │     │
│  │  │  └────────────────┬──────────────────┘  │             │     │
│  │  └───────────────────┼─────────────────────┘             │     │
│  └──────────────────────┼───────────────────────────────────┘     │
└─────────────────────────┼────────────────────────────────────────┘
                          │ Private IP (VPC Connector)
┌─────────────────────────▼──────────────────────────────────────┐
│                     GCP Managed Services                        │
│                                                                 │
│  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────┐  │
│  │  Cloud SQL        │  │  Cloud Storage   │  │  Cloud CDN   │  │
│  │  (PostgreSQL 15)  │  │  (GCS Bucket)    │  │  (静态资源)   │  │
│  │  ┌──────┐┌──────┐ │  │  - 猫咪照片       │  │              │  │
│  │  │Users ││Books │ │  │  - 用户头像       │  │              │  │
│  │  └──────┘└──────┘ │  │                  │  │              │  │
│  │  ┌──────┐         │  │                  │  │              │  │
│  │  │ Cats │         │  │                  │  │              │  │
│  │  └──────┘         │  │                  │  │              │  │
│  └──────────────────┘  └──────────────────┘  └──────────────┘  │
└────────────────────────────────────────────────────────────────┘

External Services:
  ┌──────────┐  ┌──────────────┐  ┌────────────────┐  ┌──────────────┐
  │  Resend  │  │ Google OAuth  │  │ Stripe (Future)│  │ Cloud Build  │
  │  (Email) │  │ (SSO Login)   │  │ (Payments)     │  │ (CI/CD)      │
  └──────────┘  └──────────────┘  └────────────────┘  └──────────────┘
```

### 2.3 为什么选 Next.js 而不是保持 Vite + 加后端？

1. **全栈一体** — API Routes + Server Actions 避免维护独立后端服务
2. **SSR/SSG** — 猫咪展示页可以 SSG 预渲染，SEO 更好
3. **Server Components** — 减少客户端 JS bundle，首屏更快
4. **生态成熟** — NextAuth、Prisma、Stripe 都有 Next.js 一等公民支持
5. **迁移成本可控** — 现有组件（React + Tailwind）可以几乎原样复用
6. **Cloud Run 友好** — Next.js standalone output 模式生成精简 Docker 镜像

### 2.4 为什么选 GCP 而不是 Vercel？

1. **完整云平台** — 数据库、存储、CDN、CI/CD 全在一个平台管理，不用拼凑多个 SaaS
2. **Cloud SQL** — 托管 PostgreSQL，自动备份、高可用、私有网络连接，比外部数据库延迟更低
3. **Cloud Run** — 容器化部署，支持 scale-to-zero（无流量时不收费），按请求计费，对小流量站点非常划算
4. **成本可控** — GCP Free Tier 包含 Cloud Run（200 万次请求/月）、Cloud SQL（db-f1-micro 免费）、Cloud Storage（5GB）
5. **未来扩展** — 如果业务增长，可以无缝接入 Cloud Tasks（异步任务）、Cloud Scheduler（定时任务）、Pub/Sub（事件驱动）

### 2.5 GCP 部署架构

```
GitHub Repository
       │
       │  push to main
       ▼
┌──────────────┐     ┌──────────────────┐     ┌─────────────────┐
│  Cloud Build │────►│ Artifact Registry│────►│   Cloud Run     │
│  (CI/CD)     │     │ (Docker images)  │     │  (Production)   │
└──────────────┘     └──────────────────┘     └────────┬────────┘
                                                       │
                                              ┌────────▼────────┐
                                              │  Cloud SQL      │
                                              │  (PostgreSQL)   │
                                              │  Private IP     │
                                              └─────────────────┘
```

**Cloud Run 配置要点：**

```yaml
# cloudbuild.yaml
steps:
  # Build Docker image
  - name: 'gcr.io/cloud-builders/docker'
    args: ['build', '-t', '${_REGION}-docker.pkg.dev/${PROJECT_ID}/miaohome/web:${SHORT_SHA}', '.']

  # Push to Artifact Registry
  - name: 'gcr.io/cloud-builders/docker'
    args: ['push', '${_REGION}-docker.pkg.dev/${PROJECT_ID}/miaohome/web:${SHORT_SHA}']

  # Deploy to Cloud Run
  - name: 'gcr.io/google.com/cloudsdktool/cloud-sdk'
    args:
      - 'run'
      - 'deploy'
      - 'miaohome-web'
      - '--image=${_REGION}-docker.pkg.dev/${PROJECT_ID}/miaohome/web:${SHORT_SHA}'
      - '--region=${_REGION}'
      - '--platform=managed'
      - '--allow-unauthenticated'
      - '--add-cloudsql-instances=${_CLOUD_SQL_INSTANCE}'
      - '--set-env-vars=DATABASE_URL=${_DATABASE_URL}'
      - '--min-instances=0'
      - '--max-instances=3'
      - '--memory=512Mi'
      - '--cpu=1'
    entrypoint: gcloud

substitutions:
  _REGION: us-west1          # 西雅图最近的 region
  _CLOUD_SQL_INSTANCE: ''    # project:region:instance
  _DATABASE_URL: ''          # 通过 Secret Manager 注入
```

**Dockerfile（Next.js standalone）：**

```dockerfile
FROM node:20-alpine AS base

# Install dependencies
FROM base AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# Build
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npx prisma generate
RUN npm run build

# Production
FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=8080

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 8080
CMD ["node", "server.js"]
```

**Next.js standalone output 配置：**

```javascript
// next.config.ts
const nextConfig = {
  output: 'standalone',  // 生成独立运行的 server.js，适合 Docker
}
```

### 2.6 GCP 环境变量管理

使用 **Secret Manager** 存储敏感信息，Cloud Run 自动挂载：

```env
# Secret Manager 中存储的 secrets
DATABASE_URL=postgresql://user:pass@/miaohome?host=/cloudsql/project:region:instance
NEXTAUTH_SECRET=...
NEXTAUTH_URL=https://miaohome.com
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
RESEND_API_KEY=...

# Future
STRIPE_SECRET_KEY=...
STRIPE_WEBHOOK_SECRET=...
```

### 2.7 GCP 预估成本（小流量阶段）

| 服务 | 规格 | 月费（估） |
|------|------|-----------|
| Cloud Run | 0-3 instances, 512MB, scale-to-zero | **$0 ~ $5** (Free Tier 覆盖大部分) |
| Cloud SQL | db-f1-micro, 10GB SSD | **$7 ~ $10** (最小实例) |
| Cloud Storage | < 5GB 照片 | **$0** (Free Tier) |
| Cloud Build | < 120 min/day | **$0** (Free Tier) |
| Artifact Registry | < 500MB images | **$0** (Free Tier) |
| **Total** | | **~$10/月** |

> **省钱 Tip：** Cloud SQL 是最大开销。开发阶段可以用 Neon（免费 PostgreSQL）代替，生产再切换到 Cloud SQL。或者使用 AlloyDB Omni / Cloud SQL Auth Proxy 的 development 模式。

---

## 3. Data Model (数据库 ER 设计)

### 3.1 设计原则

| 原则 | 做法 |
|------|------|
| **3NF 规范化** | 消除 JSON 存储，客户宠物独立建表，通过关联表连接 Booking |
| **引用完整性** | 所有 FK 显式声明，ON DELETE 行为按业务语义配置 |
| **关注点分离** | 支付独立于订单（1:N），价格规则独立于预约，审计独立于业务表 |
| **时态数据** | 价格规则带生效/失效日期；订单快照创建时刻的价格，不受后续调价影响 |
| **金额精度** | 所有金额用 `Decimal(10,2)`，不用 Float |
| **软删除** | 有业务引用的实体用 `deletedAt` 而非物理删除 |
| **审计追踪** | 状态变更记入 `BookingStatusHistory`；关键实体带 `createdAt` / `updatedAt` |
| **索引策略** | 按实际查询路径建索引：复合索引优先，覆盖分页/筛选/排序的高频场景 |
| **CHECK 约束** | 在数据库层面强制业务规则（日期先后、金额非负、数量 ≥ 1） |

### 3.2 ER Diagram

```
                              ┌──────────────────┐
                              │  VerificationToken│ (NextAuth)
                              └──────────────────┘

┌──────────────┐    1:N    ┌──────────────┐
│   Account    │◄──────────│     User     │
│  (NextAuth)  │           ├──────────────┤
└──────────────┘           │ id (PK)      │
                           │ email (UQ)   │──────────────────────────┐
┌──────────────┐    1:N    │ role         │                          │
│   Session    │◄──────────│ passwordHash │                          │
│  (NextAuth)  │           │ emailVerified│                          │
└──────────────┘           │ deletedAt    │                          │
                           └──────┬───────┘                          │
                                  │ 1:N                              │
                                  ▼                                  │
                           ┌──────────────┐                          │
                           │     Pet      │  (客户的猫)               │
                           ├──────────────┤                          │
                           │ id (PK)      │                          │
                           │ ownerId (FK) │                          │
                           │ name         │                          │
                           │ breed        │                          │
                           │ birthDate    │                          │
                           │ weightKg     │                          │
                           │ medicalNotes │                          │
                           │ deletedAt    │                          │
                           └──────┬───────┘                          │
                                  │                                  │
                                  │ M:N                              │
                                  │                                  │
┌──────────────┐           ┌──────┴───────┐    N:1              ┌────┴──────────┐
│   Cat        │           │ BookingPet   │◄──────────────┐     │   Booking     │
│  (Lynn 的猫)  │           ├──────────────┤               │     ├───────────────┤
├──────────────┤           │ bookingId(FK)│               ├─────│ id (PK)       │
│ id (PK)      │           │ petId (FK)   │               │     │ userId (FK)   │
│ slug (UQ)    │           │ petSnapshot  │               │     │ status        │
│ name/nameEn  │           └──────────────┘               │     │ serviceType   │
│ breed/breedZh│                                          │     │ startDate     │
│ gender       │                                          │     │ endDate       │
│ birthday     │           ┌──────────────┐    N:1        │     │ nightCount    │
│ personality[]│           │BookingStatus │◄──────────────┤     │ pricingRuleId │
│ description  │           │   History    │               │     │ unitPrice     │
│ photo        │           ├──────────────┤               │     │ totalPrice    │
│ accent       │           │ id (PK)      │               │     │ specialNeeds  │
│ tags[]       │           │ bookingId(FK)│               │     │ adminNotes    │
│ isDeceased   │           │ fromStatus   │               │     │ deletedAt     │
│ displayOrder │           │ toStatus     │               │     └───────┬───────┘
└──────────────┘           │ actorId (FK) │               │             │ 1:N
                           │ actorType    │               │             ▼
                           │ note         │               │     ┌───────────────┐
                           └──────────────┘               │     │   Payment     │
                                                          │     ├───────────────┤
┌──────────────┐                                          │     │ id (PK)       │
│ PricingRule  │──────────────────────────────────────────┘     │ bookingId(FK) │
├──────────────┤                                                │ amount        │
│ id (PK)      │                                                │ currency      │
│ serviceType  │                                                │ method        │
│ name/nameEn  │                                                │ status        │
│ minNights    │                                                │ stripePayment │
│ maxNights    │                                                │   IntentId    │
│ pricePerNight│                                                │ paidAt        │
│ currency     │                                                │ refundedAt    │
│ effectiveFrom│                                                └───────────────┘
│ effectiveTo  │
│ isActive     │
└──────────────┘
```

### 3.3 Prisma Schema

```prisma
// ─────────────────────────────────────────────────────
// schema.prisma
// ─────────────────────────────────────────────────────

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider        = "prisma-client-js"
  previewFeatures = ["postgresqlExtensions"]
}

// ═══════════════════════════════════════════════════════
//  ENUMS
// ═══════════════════════════════════════════════════════

enum UserRole {
  CUSTOMER
  ADMIN
}

enum ServiceType {
  HOME_BOARDING   // 寄养 — 猫住在 Lynn 家
  HOME_SITTING    // 上门陪住 — Lynn 住在客户家
  DROP_IN_VISIT   // 上门喂养 — Lynn 定时上门
}

enum BookingStatus {
  PENDING_REVIEW  // 待审核
  CONFIRMED       // 已确认
  PAYMENT_PENDING // 待支付 (Future)
  PAID            // 已支付 (Future)
  IN_PROGRESS     // 服务中
  COMPLETED       // 已完成
  CANCELLED       // 已取消
  REJECTED        // 已拒绝
}

enum PaymentStatus {
  PENDING         // 等待支付
  SUCCEEDED       // 支付成功
  FAILED          // 支付失败
  REFUNDED        // 已退款
  PARTIALLY_REFUNDED // 部分退款
}

enum PaymentMethod {
  STRIPE          // Stripe Checkout
  MANUAL          // 线下支付（Zelle、现金等）
}

enum ActorType {
  USER            // 客户操作
  ADMIN           // 管理员操作
  SYSTEM          // 系统自动（超时取消、Webhook 等）
}

// ═══════════════════════════════════════════════════════
//  AUTH — NextAuth.js required models
//  这些表结构由 NextAuth Prisma Adapter 规定，不可修改字段名
// ═══════════════════════════════════════════════════════

model Account {
  id                String  @id @default(cuid())
  userId            String
  type              String
  provider          String
  providerAccountId String
  refresh_token     String?
  access_token      String?
  expires_at        Int?
  token_type        String?
  scope             String?
  id_token          String?

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([provider, providerAccountId])
  @@index([userId])
}

model Session {
  id           String   @id @default(cuid())
  sessionToken String   @unique
  userId       String
  expires      DateTime

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
}

model VerificationToken {
  identifier String
  token      String   @unique
  expires    DateTime

  @@unique([identifier, token])
}

// ═══════════════════════════════════════════════════════
//  USER — 用户
// ═══════════════════════════════════════════════════════

model User {
  id            String    @id @default(cuid())
  email         String    @unique
  name          String?
  phone         String?
  wechatId      String?
  avatarUrl     String?
  role          UserRole  @default(CUSTOMER)
  passwordHash  String?   // null = OAuth-only 用户
  emailVerified DateTime?

  // ── Relations ──
  accounts      Account[]
  sessions      Session[]
  pets          Pet[]
  bookings      Booking[]
  statusActions BookingStatusHistory[] @relation("StatusActor")

  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
  deletedAt     DateTime? // 软删除：用户注销后保留数据用于订单审计

  @@index([email])
  @@index([role])
}

// ═══════════════════════════════════════════════════════
//  PET — 客户的猫（规范化，取代 JSON catDetails）
// ═══════════════════════════════════════════════════════

model Pet {
  id            String    @id @default(cuid())
  ownerId       String
  name          String
  breed         String?
  gender        String?
  birthDate     DateTime? // 精确到日，可算年龄
  weightKg      Decimal?  @db.Decimal(4, 1) // 如 5.2 kg
  photoUrl      String?
  medicalNotes  String?   // 病史、用药、过敏
  feedingNotes  String?   // 喂食习惯、品牌、频率
  temperament   String?   // 性格描述（胆小、亲人、攻击性等）
  isNeutered    Boolean?  // 是否绝育

  // ── Relations ──
  owner         User      @relation(fields: [ownerId], references: [id], onDelete: Cascade)
  bookingPets   BookingPet[]

  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
  deletedAt     DateTime? // 软删除：猫去世/送人后保留历史订单关联

  @@index([ownerId])
}

// ═══════════════════════════════════════════════════════
//  CAT — Lynn 的常住猫（展示用，与业务流程无关）
// ═══════════════════════════════════════════════════════

model Cat {
  id            String    @id @default(cuid())
  slug          String    @unique // URL 路径：/cats/didi
  name          String
  nameEn        String
  breed         String
  breedZh       String
  gender        String
  genderZh      String
  birthday      DateTime?
  age           String?   // 无 birthday 时的静态 fallback
  ageZh         String?
  personality   String[]  // PostgreSQL 原生数组
  personalityEn String[]
  description   String    @db.Text
  descriptionEn String    @db.Text
  story         String?   @db.Text
  storyEn       String?   @db.Text
  photo         String?
  accent        String    @default("#9B6B7A")
  tags          String[]
  isDeceased    Boolean   @default(false)
  displayOrder  Int       @default(0) // 展示排序

  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt

  @@index([displayOrder])
  @@index([isDeceased])
}

// ═══════════════════════════════════════════════════════
//  PRICING RULE — 价格规则（时态表，支持调价不影响历史订单）
// ═══════════════════════════════════════════════════════

model PricingRule {
  id            String      @id @default(cuid())
  serviceType   ServiceType
  name          String      // "Short Stay"
  nameZh        String      // "短期寄养"
  minNights     Int         // 下限（含）
  maxNights     Int?        // 上限（含），null = 无上限
  pricePerNight Decimal     @db.Decimal(10, 2)
  currency      String      @default("USD")
  badge         String?     // "Best Value" 等标签
  features      String[]    // 包含的服务项
  isActive      Boolean     @default(true)
  effectiveFrom DateTime    @default(now()) // 生效时间
  effectiveTo   DateTime?   // 失效时间，null = 永久生效

  // ── Relations ──
  bookings      Booking[]

  createdAt     DateTime    @default(now())
  updatedAt     DateTime    @updatedAt

  // 同一 serviceType + 夜数区间 + 有效期内不能重叠
  @@index([serviceType, isActive])
  @@index([effectiveFrom, effectiveTo])
}

// ═══════════════════════════════════════════════════════
//  BOOKING — 预约订单
// ═══════════════════════════════════════════════════════

model Booking {
  id              String        @id @default(cuid())

  // ── 关联 ──
  userId          String
  user            User          @relation(fields: [userId], references: [id], onDelete: Restrict)
  pricingRuleId   String
  pricingRule     PricingRule   @relation(fields: [pricingRuleId], references: [id], onDelete: Restrict)

  // ── 状态 ──
  status          BookingStatus @default(PENDING_REVIEW)
  serviceType     ServiceType

  // ── 时间 ──
  startDate       DateTime      @db.Date
  endDate         DateTime      @db.Date
  nightCount      Int           // 冗余计算字段，建表时由 endDate - startDate 得出

  // ── 价格快照（创建时从 PricingRule 冻结，后续调价不影响） ──
  unitPriceCents  Int           // 单价，分为单位（$15.00 = 1500）
  totalPriceCents Int           // 总价，分为单位
  currency        String        @default("USD")

  // ── 备注 ──
  specialNeeds    String?       @db.Text // 客户特殊需求
  adminNotes      String?       @db.Text // 管理员内部备注（客户不可见）

  // ── 取消 ──
  cancelledAt     DateTime?
  cancelReason    String?

  // ── Relations ──
  bookingPets     BookingPet[]
  statusHistory   BookingStatusHistory[]
  payments        Payment[]

  createdAt       DateTime      @default(now())
  updatedAt       DateTime      @updatedAt
  deletedAt       DateTime?     // 软删除

  // ── Indexes ──
  @@index([userId, status])               // "我的预约" 列表按状态筛选
  @@index([status, createdAt])            // Admin 按状态 + 时间排序
  @@index([startDate, endDate])           // 日历可用性查询
  @@index([serviceType, status])          // 按服务类型筛选
}

// ═══════════════════════════════════════════════════════
//  BOOKING_PET — 预约 ↔ 宠物 关联表（M:N + 快照）
// ═══════════════════════════════════════════════════════

model BookingPet {
  id          String  @id @default(cuid())
  bookingId   String
  petId       String

  // 创建预约时冻结的宠物信息快照
  // 目的：即使客户后来修改了宠物资料，订单中保留的是下单时的状态
  petSnapshot Json    // { name, breed, weightKg, medicalNotes, ... }

  booking     Booking @relation(fields: [bookingId], references: [id], onDelete: Cascade)
  pet         Pet     @relation(fields: [petId], references: [id], onDelete: Restrict)

  @@unique([bookingId, petId])  // 同一订单不能重复添加同一只猫
  @@index([petId])
}

// ═══════════════════════════════════════════════════════
//  BOOKING_STATUS_HISTORY — 状态变更审计日志
// ═══════════════════════════════════════════════════════

model BookingStatusHistory {
  id          String        @id @default(cuid())
  bookingId   String
  fromStatus  BookingStatus
  toStatus    BookingStatus
  actorId     String?       // null when actorType = SYSTEM
  actorType   ActorType
  note        String?       // 操作备注（拒绝原因、取消原因等）

  booking     Booking       @relation(fields: [bookingId], references: [id], onDelete: Cascade)
  actor       User?         @relation("StatusActor", fields: [actorId], references: [id], onDelete: SetNull)

  createdAt   DateTime      @default(now())

  @@index([bookingId, createdAt])  // 按时间顺序查看状态历史
  @@index([actorId])
}

// ═══════════════════════════════════════════════════════
//  PAYMENT — 支付记录（独立于 Booking，支持多次支付尝试和退款）
// ═══════════════════════════════════════════════════════

model Payment {
  id                    String        @id @default(cuid())
  bookingId             String
  amountCents           Int           // 支付金额，分为单位
  currency              String        @default("USD")
  method                PaymentMethod
  status                PaymentStatus @default(PENDING)

  // ── Stripe fields (Future) ──
  stripePaymentIntentId String?       @unique
  stripeCheckoutSessionId String?
  stripeReceiptUrl      String?

  // ── 退款 ──
  refundAmountCents     Int?          // 退款金额
  refundReason          String?

  // ── Timestamps ──
  paidAt                DateTime?
  refundedAt            DateTime?

  booking               Booking       @relation(fields: [bookingId], references: [id], onDelete: Restrict)

  createdAt             DateTime      @default(now())
  updatedAt             DateTime      @updatedAt

  @@index([bookingId])
  @@index([status])
  @@index([stripePaymentIntentId])
}
```

### 3.4 数据库约束（Raw SQL Migration 补充）

Prisma 不支持 CHECK 约束，需要在 migration 中手动添加：

```sql
-- 确保 endDate > startDate
ALTER TABLE "Booking"
  ADD CONSTRAINT chk_booking_dates
  CHECK ("endDate" > "startDate");

-- 确保 nightCount ≥ 1
ALTER TABLE "Booking"
  ADD CONSTRAINT chk_booking_night_count
  CHECK ("nightCount" >= 1);

-- 确保金额非负
ALTER TABLE "Booking"
  ADD CONSTRAINT chk_booking_unit_price
  CHECK ("unitPriceCents" >= 0);

ALTER TABLE "Booking"
  ADD CONSTRAINT chk_booking_total_price
  CHECK ("totalPriceCents" >= 0);

ALTER TABLE "Payment"
  ADD CONSTRAINT chk_payment_amount
  CHECK ("amountCents" > 0);

-- 确保 PricingRule 夜数区间合法
ALTER TABLE "PricingRule"
  ADD CONSTRAINT chk_pricing_min_nights
  CHECK ("minNights" >= 1);

ALTER TABLE "PricingRule"
  ADD CONSTRAINT chk_pricing_night_range
  CHECK ("maxNights" IS NULL OR "maxNights" >= "minNights");

ALTER TABLE "PricingRule"
  ADD CONSTRAINT chk_pricing_price
  CHECK ("pricePerNight" > 0);

-- 确保 Pet 体重合理
ALTER TABLE "Pet"
  ADD CONSTRAINT chk_pet_weight
  CHECK ("weightKg" IS NULL OR "weightKg" > 0);

-- 确保软删除的用户不能创建新预约（通过应用层检查，这里做 partial unique index）
-- 活跃用户的 email 唯一性（已 deleted 的允许重复）
CREATE UNIQUE INDEX uq_user_email_active
  ON "User" (email) WHERE "deletedAt" IS NULL;
```

### 3.5 设计决策说明

| 决策 | 原设计 | 新设计 | 理由 |
|------|--------|--------|------|
| **客户猫信息** | `catDetails Json` 塞在 Booking | 独立 `Pet` 表 + `BookingPet` 关联 | **3NF 规范化**：Pet 可复用（下次预约不用重填），可独立查询/修改，可建索引 |
| **Pet 快照** | 无 | `BookingPet.petSnapshot Json` | **时态一致性**：客户修改宠物资料后，历史订单保留下单时的信息（同 Airbnb 房源快照策略） |
| **金额存储** | `Decimal(10,2)` | `Int` 以分为单位（cents） | **避免浮点陷阱**：`$15.00 = 1500`，所有运算用整数，显示时 `/100`。Stripe、Shopify、Square 均用此做法 |
| **价格规则** | 写死在代码或 Booking 中 | 独立 `PricingRule` 表 + 时态字段 | **调价不影响历史**：规则带 `effectiveFrom/To`，新价格发布新规则，旧规则标记失效，历史订单通过 `pricingRuleId` FK 保持原价 |
| **支付记录** | Stripe 字段混在 Booking 中 | 独立 `Payment` 表 (1:N) | **关注点分离**：一个 Booking 可能有多次支付尝试（失败重试）、部分退款等。Payment 有自己的状态机 |
| **状态审计** | `BookingEvent` | `BookingStatusHistory` + `actorId FK` + `actorType enum` | **完整审计**：Actor 是 FK 而非裸字符串，可查"某管理员处理过的所有订单"；区分 USER/ADMIN/SYSTEM 三种触发源 |
| **软删除** | 无 | `deletedAt` on User/Pet/Booking | **数据保全**：有 FK 引用的实体不能物理删除（违反引用完整性），软删除 + 应用层过滤。审计、财务对账需要历史数据 |
| **Cat vs Pet** | 混在一起 | 完全分离 | **领域边界清晰**：`Cat` 是 Lynn 的常住猫（展示用，管理员 CRUD），`Pet` 是客户的猫（客户 CRUD，关联预约）。两者字段差异大，不适合用 STI |
| **Cat.slug** | 无，从 nameEn 动态生成 | `slug` 字段 + unique 约束 | **URL 稳定性**：改名后 URL 不变，避免 404。slug 在创建时生成一次 |
| **ON DELETE 策略** | 未指定 | 按关系语义配置 | `Cascade`：Account/Session 随 User 删；`Restrict`：有 Booking 的 User/Pet 不能物理删除；`SetNull`：审计日志的 actorId 允许 null |
| **索引策略** | 单列索引 | 复合索引对齐查询路径 | `[userId, status]` 覆盖"我的预约按状态筛选"；`[status, createdAt]` 覆盖 Admin 看板排序；`[bookingId, createdAt]` 覆盖审计日志时间线 |
| **CHECK 约束** | 无 | `endDate > startDate`、金额 ≥ 0 等 | **数据库层面兜底**：即使应用层有 bug，不合法数据也写不进去。防御性编程最佳实践 |
| **长文本** | `String` | `String @db.Text` | **PostgreSQL 类型匹配**：description/story 等长文本用 `TEXT` 类型，无 255 字符限制 |

---

## 4. Auth System (认证与授权)

### 4.1 认证方案：NextAuth.js (Auth.js v5)

```
┌─────────────────────────────────────────────┐
│              Authentication Flow             │
│                                             │
│  ┌─────────┐   ┌──────────┐  ┌───────────┐ │
│  │  Email   │   │  Google  │  │  WeChat   │ │
│  │ /Password│   │  OAuth   │  │  (Future) │ │
│  └────┬─────┘   └────┬─────┘  └─────┬─────┘ │
│       │              │              │        │
│       └──────────────▼──────────────┘        │
│              NextAuth.js                     │
│       ┌──────────────┐                       │
│       │  JWT Session │                       │
│       │  (stateless) │                       │
│       └──────┬───────┘                       │
│              │                               │
│       ┌──────▼───────┐                       │
│       │ Prisma       │                       │
│       │ Adapter      │                       │
│       └──────────────┘                       │
└─────────────────────────────────────────────┘
```

### 4.2 认证策略

**Phase 1（本期）：**
- Email + Password（Credentials Provider）
- Google OAuth（覆盖大部分海外用户）

**Phase 2（未来）：**
- WeChat OAuth（国内用户）
- Apple Sign-In

### 4.3 授权模型

简单的 Role-Based Access Control (RBAC)：

| Role | 权限 |
|------|------|
| `CUSTOMER` | 查看猫咪、创建预约、查看自己的预约、编辑个人资料 |
| `ADMIN` | 以上全部 + 查看所有预约、变更预约状态、管理猫咪资料、查看所有用户 |

**路由保护方案：**

```typescript
// middleware.ts — Next.js Middleware
export { auth as middleware } from "@/auth"

export const config = {
  matcher: [
    "/dashboard/:path*",   // 用户面板
    "/admin/:path*",       // 管理后台
    "/api/bookings/:path*" // 预约 API
  ]
}
```

### 4.4 Session 策略

使用 JWT strategy（非 database session）：
- 无需每次请求查库验证 session
- Token 中嵌入 `userId` 和 `role`
- 适合 Vercel serverless 环境（无长连接）

---

## 5. Booking State Machine (预约状态流转)

### 5.1 状态流转图

```
                        用户提交预约
                            │
                            ▼
                    ┌───────────────┐
                    │ PENDING_REVIEW│ ◄─── 初始状态
                    │   (待审核)     │
                    └───────┬───────┘
                            │
                 ┌──────────┼──────────┐
                 │          │          │
                 ▼          ▼          ▼
         ┌──────────┐ ┌──────────┐ ┌──────────┐
         │ CONFIRMED│ │ REJECTED │ │CANCELLED │
         │  (已确认) │ │  (已拒绝) │ │ (已取消)  │
         └────┬─────┘ └──────────┘ └──────────┘
              │                         ▲
              │ ┌───────────────────────┘
              │ │ (用户可取消)
              ▼ │
      ┌────────────────┐
      │PAYMENT_PENDING │ ◄─── Future: Stripe
      │   (待支付)      │
      └───────┬────────┘
              │                    ┌──────────┐
              ▼                    │CANCELLED │
        ┌──────────┐    超时未付 ──►│ (已取消)  │
        │   PAID   │               └──────────┘
        │  (已支付) │
        └────┬─────┘
             │
             ▼
      ┌─────────────┐
      │ IN_PROGRESS  │
      │   (服务中)    │
      └──────┬──────┘
             │
             ▼
      ┌─────────────┐
      │  COMPLETED   │
      │   (已完成)    │
      └─────────────┘
```

### 5.2 状态转换规则

```typescript
// src/lib/booking/state-machine.ts

type StatusTransition = {
  from: BookingStatus
  to: BookingStatus
  allowedRoles: UserRole[]
  sideEffects: string[]  // 触发的副作用
}

const TRANSITIONS: StatusTransition[] = [
  // ── 管理员审核 ──
  {
    from: 'PENDING_REVIEW',
    to: 'CONFIRMED',
    allowedRoles: ['ADMIN'],
    sideEffects: ['email:booking_confirmed', 'audit_log']
  },
  {
    from: 'PENDING_REVIEW',
    to: 'REJECTED',
    allowedRoles: ['ADMIN'],
    sideEffects: ['email:booking_rejected', 'audit_log']
  },

  // ── 用户取消 ──
  {
    from: 'PENDING_REVIEW',
    to: 'CANCELLED',
    allowedRoles: ['CUSTOMER', 'ADMIN'],
    sideEffects: ['email:booking_cancelled', 'audit_log']
  },
  {
    from: 'CONFIRMED',
    to: 'CANCELLED',
    allowedRoles: ['CUSTOMER', 'ADMIN'],
    sideEffects: ['email:booking_cancelled', 'audit_log']
  },

  // ── Future: 支付流程 ──
  {
    from: 'CONFIRMED',
    to: 'PAYMENT_PENDING',
    allowedRoles: ['ADMIN'],     // 管理员触发收款
    sideEffects: ['stripe:create_checkout', 'email:payment_request']
  },
  {
    from: 'PAYMENT_PENDING',
    to: 'PAID',
    allowedRoles: ['ADMIN'],     // Stripe webhook 触发
    sideEffects: ['email:payment_received', 'audit_log']
  },
  {
    from: 'PAYMENT_PENDING',
    to: 'CANCELLED',
    allowedRoles: ['ADMIN'],     // 超时系统取消
    sideEffects: ['email:payment_timeout', 'audit_log']
  },

  // ── 服务执行 ──
  {
    from: 'CONFIRMED',           // 本期：确认后直接开始
    to: 'IN_PROGRESS',
    allowedRoles: ['ADMIN'],
    sideEffects: ['email:service_started', 'audit_log']
  },
  {
    from: 'PAID',                // Future: 付款后开始
    to: 'IN_PROGRESS',
    allowedRoles: ['ADMIN'],
    sideEffects: ['email:service_started', 'audit_log']
  },
  {
    from: 'IN_PROGRESS',
    to: 'COMPLETED',
    allowedRoles: ['ADMIN'],
    sideEffects: ['email:service_completed', 'audit_log']
  },
]
```

### 5.3 本期简化流程（无支付）

```
PENDING_REVIEW → CONFIRMED → IN_PROGRESS → COMPLETED
     │               │
     ▼               ▼
  CANCELLED       CANCELLED
     │
     ▼
  REJECTED
```

管理员确认后直接跳过 `PAYMENT_PENDING` 和 `PAID`，进入 `IN_PROGRESS`。未来接入 Stripe 后，`CONFIRMED → PAYMENT_PENDING → PAID → IN_PROGRESS` 路径自动启用。

### 5.4 状态机实现

```typescript
// src/lib/booking/transition.ts

export async function transitionBooking(
  bookingId: string,
  toStatus: BookingStatus,
  actor: { userId: string; role: UserRole },
  note?: string
): Promise<Booking> {
  return await prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findUniqueOrThrow({
      where: { id: bookingId }
    })

    const transition = TRANSITIONS.find(
      t => t.from === booking.status && t.to === toStatus
    )

    if (!transition) {
      throw new Error(
        `Invalid transition: ${booking.status} → ${toStatus}`
      )
    }

    if (!transition.allowedRoles.includes(actor.role)) {
      throw new Error('Unauthorized status change')
    }

    // Update booking
    const updated = await tx.booking.update({
      where: { id: bookingId },
      data: {
        status: toStatus,
        ...(toStatus === 'CANCELLED' && {
          cancelledAt: new Date(),
          cancelReason: note
        })
      }
    })

    // Create audit event
    await tx.bookingEvent.create({
      data: {
        bookingId,
        fromStatus: booking.status,
        toStatus,
        triggeredBy: actor.userId,
        note
      }
    })

    // Fire side effects (non-blocking)
    await fireSideEffects(transition.sideEffects, updated)

    return updated
  })
}
```

---

## 6. API Design (核心接口设计)

### 6.1 使用 Server Actions（推荐）+ API Routes（Webhooks）

Next.js App Router 推荐用 Server Actions 处理表单提交和数据变更，API Routes 只用于外部 Webhook。

### 6.2 Server Actions

```typescript
// ─── Auth ────────────────────────────────────
"use server"

signUp(email, password, name)         // 注册
signIn(email, password)               // 登录 (NextAuth handles)
updateProfile(data: ProfileUpdate)    // 更新个人资料

// ─── Pets (Customer) ─────────────────────────
createPet(data: CreatePetInput)           // 添加我的猫
updatePet(petId: string, data)            // 修改猫咪信息
deletePet(petId: string)                  // 软删除猫咪
getMyPets()                               // 我的猫咪列表

// ─── Bookings (Customer) ─────────────────────
createBooking(data: CreateBookingInput)   // 提交预约申请
cancelBooking(bookingId: string, reason?: string) // 取消预约
getMyBookings(filters?)                   // 查看我的预约列表
getBookingDetail(bookingId: string)       // 查看预约详情（含 petSnapshot + statusHistory）

// ─── Bookings (Admin) ────────────────────────
getAllBookings(filters?: BookingFilters)   // 查看所有预约
updateBookingStatus(                      // 变更预约状态（走状态机校验）
  bookingId: string,
  status: BookingStatus,
  note?: string
)
addAdminNote(bookingId: string, note: string)

// ─── Cats (Admin) ────────────────────────────
createCat(data: CreateCatInput)           // 添加 Lynn 的猫
updateCat(catId: string, data: UpdateCatInput)
deleteCat(catId: string)

// ─── Pricing (Admin) ─────────────────────────
createPricingRule(data: CreatePricingRuleInput)  // 新增价格规则
deactivatePricingRule(ruleId: string)            // 停用旧规则（不删除）
```

### 6.3 API Routes（仅 Webhooks）

```
POST /api/webhooks/stripe    →  Stripe 支付回调 (Future)
```

### 6.4 核心数据结构

```typescript
// ─── 创建预约的输入 ──────────────────────────
interface CreateBookingInput {
  serviceType: 'HOME_BOARDING' | 'HOME_SITTING' | 'DROP_IN_VISIT'
  startDate: string        // ISO date (YYYY-MM-DD)
  endDate: string          // ISO date (YYYY-MM-DD)
  petIds: string[]         // 已注册宠物的 ID 列表
  specialNeeds?: string
}
// 服务端校验：petIds 属于当前用户、日期合法、自动匹配 PricingRule、冻结快照

// ─── 宠物注册（预约前或预约时） ────────────────
interface CreatePetInput {
  name: string
  breed?: string
  gender?: string
  birthDate?: string       // ISO date
  weightKg?: number
  medicalNotes?: string
  feedingNotes?: string
  temperament?: string
  isNeutered?: boolean
}

// ─── 预约详情响应 ────────────────────────────
interface BookingDetail {
  id: string
  status: BookingStatus
  serviceType: ServiceType
  startDate: string
  endDate: string
  nightCount: number
  pets: {                  // 从 BookingPet.petSnapshot 读取
    petId: string
    name: string
    breed?: string
    weightKg?: number
    medicalNotes?: string
  }[]
  specialNeeds?: string
  unitPriceCents: number
  totalPriceCents: number
  currency: string
  pricingRule: {           // 价格规则摘要
    name: string
    nameZh: string
  }
  adminNotes?: string      // only visible to admin
  statusHistory: BookingStatusHistoryItem[]
  payments: PaymentSummary[]  // Future
  createdAt: string
  updatedAt: string
}

// ─── 预约筛选 (Admin) ────────────────────────
interface BookingFilters {
  status?: BookingStatus[]
  serviceType?: ServiceType
  dateFrom?: string
  dateTo?: string
  userId?: string
  page?: number
  pageSize?: number        // default 20
  sortBy?: 'createdAt' | 'startDate'  // 对应复合索引
  sortOrder?: 'asc' | 'desc'
}
```

---

## 7. Notification System (通知机制)

### 7.1 通知触发点

| 事件 | 通知对象 | 通知方式 |
|------|---------|---------|
| 新预约提交 | Admin (Lynn) | Email + 站内 |
| 预约被确认 | Customer | Email |
| 预约被拒绝 | Customer | Email（含拒绝原因） |
| 预约被取消 | 双方 | Email |
| 服务开始 | Customer | Email |
| 服务完成 | Customer | Email（含评价邀请，Future） |
| 付款请求 | Customer | Email（含支付链接，Future） |
| 付款成功 | 双方 | Email |

### 7.2 技术实现

```typescript
// src/lib/notifications/email.ts
import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

// 使用 React Email 模板
export async function sendBookingConfirmedEmail(
  booking: Booking,
  user: User
) {
  await resend.emails.send({
    from: 'miaoHome <noreply@miaohome.com>',
    to: user.email,
    subject: `Your booking #${booking.id.slice(-6)} is confirmed! 🐱`,
    react: BookingConfirmedTemplate({ booking, user })
  })
}
```

### 7.3 站内通知（Phase 2）

后续可以加一个 `Notification` 表，配合 polling 或 SSE 实现站内通知铃铛：

```prisma
model Notification {
  id        String   @id @default(cuid())
  userId    String
  type      String   // 'booking_confirmed', 'new_booking', etc.
  title     String
  message   String
  read      Boolean  @default(false)
  linkTo    String?  // 点击跳转的路径
  createdAt DateTime @default(now())

  @@index([userId, read])
}
```

---

## 8. Page Structure & Routes (页面结构)

### 8.1 路由规划

```
/ (公开)
├── /                        # 首页（保持现有 Hero + 猫咪预览）
├── /cats                    # 猫咪列表
├── /cats/[slug]             # 猫咪详情
├── /services                # 服务介绍 + 价格 + 日历
├── /about                   # 关于 Lynn
├── /contact                 # 联系方式
│
├── /auth
│   ├── /auth/signin         # 登录页
│   ├── /auth/signup         # 注册页
│   └── /auth/verify         # 邮箱验证
│
├── /booking
│   ├── /booking/new         # 创建预约（需登录）
│   └── /booking/[id]        # 预约详情（需登录）
│
├── /dashboard               # 用户面板（需登录）
│   ├── /dashboard           # 我的预约列表
│   ├── /dashboard/profile   # 个人资料编辑
│   └── /dashboard/pets      # 我的猫咪管理（添加/编辑/删除）
│
├── /admin                   # 管理后台（需 ADMIN 角色）
│   ├── /admin               # 预约管理看板
│   ├── /admin/bookings      # 全部预约列表
│   ├── /admin/bookings/[id] # 预约详情 + 状态操作
│   ├── /admin/cats          # Lynn 的猫管理（CRUD）
│   ├── /admin/pricing       # 价格规则管理
│   └── /admin/users         # 用户列表
│
└── /api
    └── /api/webhooks/stripe # Stripe 回调 (Future)
```

### 8.2 核心页面交互流

**用户预约流程：**

```
浏览首页/服务页 → 点击「立即预约」
         │
         ▼
     已登录？ ──否──► 登录/注册页 ──► 返回预约
         │是
         ▼
   填写预约表单
   (服务类型、日期、猫咪信息、特殊需求)
         │
         ▼
   确认预约摘要（价格计算）
         │
         ▼
   提交成功 → 跳转到预约详情页
   (状态: PENDING_REVIEW)
         │
         ▼
   等待 Lynn 审核 → Email 通知
```

---

## 9. Migration Plan (从静态站迁移的路径)

### 9.1 分阶段迁移

#### Phase 0: 项目初始化（1 周）

- [ ] 用 `create-next-app` 创建 Next.js 项目，配置 TypeScript
- [ ] 迁移 Tailwind 配置（自定义 token、字体、动画）
- [ ] 迁移全局样式 (`index.css`)
- [ ] 配置 Prisma + PostgreSQL 连接（开发阶段用本地 PG 或 Neon）
- [ ] 配置 NextAuth + Google OAuth
- [ ] 设置环境变量 (.env)
- [ ] 编写 Dockerfile + `next.config.ts` standalone output
- [ ] 创建 GCP 项目，启用 Cloud Run / Cloud SQL / Cloud Build API

#### Phase 1: 静态页面迁移（1-2 周）

- [ ] 迁移现有组件到 Next.js App Router
  - `Navbar`, `Footer`, `Hero`, `CatCard`, `SpaceNeedle`, `CatSvg`
  - Pages: `Home`, `Cats`, `CatDetail`, `Services`, `About`, `Contact`
- [ ] 将猫咪数据从 `cats.js` 导入数据库，页面改为从 DB 读取
- [ ] `CalendarWidget` 保持 Client Component
- [ ] 验证所有现有功能正常（双语、动画、响应式）

#### Phase 2: Auth + 用户系统（1 周）

- [ ] 实现登录/注册页面
- [ ] NextAuth 配置（Google OAuth + Credentials）
- [ ] 用户 Dashboard 页面
- [ ] Profile 编辑页面
- [ ] 路由保护 Middleware

#### Phase 3: 预约系统（2 周）

- [ ] 预约表单页面（多步表单）
- [ ] 价格计算逻辑
- [ ] 预约状态机 + Server Actions
- [ ] 用户预约列表 + 详情页
- [ ] Admin 预约管理后台
- [ ] Email 通知集成 (Resend)

#### Phase 4: GCP 部署 + 打磨 + 上线（1-2 周）

- [ ] 创建 Cloud SQL 实例 (PostgreSQL 15, us-west1)
- [ ] 配置 VPC Connector（Cloud Run ↔ Cloud SQL 私有网络）
- [ ] 配置 Secret Manager 存储环境变量
- [ ] 配置 Cloud Build trigger（push to main → auto deploy）
- [ ] 配置 Cloud Storage bucket（猫咪照片）
- [ ] 配置自定义域名 + SSL 证书（Cloud Run 自动管理）
- [ ] 配置 Cloud CDN（可选，通过 Load Balancer）
- [ ] Error handling + loading states
- [ ] 移动端测试
- [ ] SEO 优化 (metadata, sitemap, Open Graph)
- [ ] 性能优化 (ISR for cat pages, image optimization)
- [ ] 运行 Prisma migration 到生产数据库
- [ ] 生产环境部署验证

### 9.2 迁移风险与缓解

| 风险 | 缓解措施 |
|------|---------|
| 现有页面在迁移过程中不可用 | 旧站保持运行，新站独立开发，切换 DNS 一次性上线 |
| Framer Motion 在 Server Components 中不可用 | 需要动画的组件标记 `"use client"` |
| Google Calendar API 迁移 | 保持为 Client Component，环境变量改为 `NEXT_PUBLIC_` 前缀 |
| 数据库迁移猫咪数据出错 | 写 seed 脚本，可重复执行 |
| Cloud Run 冷启动延迟 | 设置 `min-instances=1`（生产）避免冷启动；或接受首次 1-2s 延迟 |
| Cloud SQL 连接池 | 使用 Prisma connection pooling + Cloud SQL Auth Proxy |

---

## 10. Future: Stripe 支付集成预留

### 10.1 架构预留点

当前数据模型已预留以下 Stripe 字段：

```prisma
// Booking model 中已有
stripePaymentIntentId    String?
stripeCheckoutSessionId  String?
paidAt                   DateTime?
```

状态机已定义 `PAYMENT_PENDING` 和 `PAID` 状态及其转换规则。

### 10.2 Future 实现方案

```
用户视角：
  预约确认 → 收到付款邮件 → 点击链接 → Stripe Checkout → 付款成功 → 自动更新状态

技术实现：
  1. Admin 确认预约 → 触发 Stripe Checkout Session 创建
  2. 发送含 checkout URL 的邮件给用户
  3. 用户完成支付 → Stripe Webhook 回调 /api/webhooks/stripe
  4. Webhook handler 验证签名 → 调用 transitionBooking('PAID')
  5. 超时未付 → Cron job 或 Stripe 自动取消
```

### 10.3 Stripe 集成所需配置

```env
# Future .env additions
STRIPE_SECRET_KEY=sk_live_...
STRIPE_PUBLISHABLE_KEY=pk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

### 10.4 价格策略

当前已定义的价格体系可直接映射到 Stripe：

| Plan | Price | Stripe Product |
|------|-------|---------------|
| Short Stay (1-6 nights) | $15/night | `price_short_stay` |
| Extended Stay (7+ nights) | $10/night | `price_extended_stay` |
| Monthly (30+ nights) | TBD | `price_monthly` |

建议使用 Stripe Checkout（hosted payment page）而非 Stripe Elements，原因：
- 开发成本低，Stripe 托管支付页面
- 自动处理 PCI 合规
- 支持 Apple Pay / Google Pay
- 自动适配移动端

---

## Appendix A: 目录结构（Next.js）

```
miaoHome/
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts                  # 猫咪数据 seed
├── src/
│   ├── app/
│   │   ├── layout.tsx           # Root layout
│   │   ├── page.tsx             # Home
│   │   ├── cats/
│   │   │   ├── page.tsx         # Cat list
│   │   │   └── [slug]/page.tsx  # Cat detail
│   │   ├── services/page.tsx
│   │   ├── about/page.tsx
│   │   ├── contact/page.tsx
│   │   ├── auth/
│   │   │   ├── signin/page.tsx
│   │   │   └── signup/page.tsx
│   │   ├── booking/
│   │   │   ├── new/page.tsx
│   │   │   └── [id]/page.tsx
│   │   ├── dashboard/
│   │   │   ├── page.tsx             # 我的预约列表
│   │   │   ├── profile/page.tsx
│   │   │   └── pets/
│   │   │       ├── page.tsx         # 我的猫咪列表 + 添加
│   │   │       └── [id]/page.tsx    # 编辑猫咪
│   │   ├── admin/
│   │   │   ├── page.tsx
│   │   │   ├── bookings/
│   │   │   ├── cats/
│   │   │   ├── pricing/            # 价格规则管理
│   │   │   └── users/
│   │   └── api/
│   │       └── webhooks/
│   │           └── stripe/route.ts
│   ├── components/
│   │   ├── ui/                  # 通用 UI 组件
│   │   ├── booking/             # 预约相关组件
│   │   ├── admin/               # 管理后台组件
│   │   └── ...                  # 迁移现有组件
│   ├── lib/
│   │   ├── prisma.ts            # Prisma client singleton
│   │   ├── auth.ts              # NextAuth config
│   │   ├── booking/
│   │   │   ├── state-machine.ts # 状态机定义
│   │   │   ├── transition.ts    # 状态转换执行
│   │   │   └── pricing.ts      # 价格计算
│   │   ├── notifications/
│   │   │   └── email.ts        # Resend 邮件发送
│   │   └── utils/
│   │       └── catAge.ts       # 迁移现有工具函数
│   ├── actions/                 # Server Actions
│   │   ├── auth.ts
│   │   ├── pet.ts               # 宠物 CRUD
│   │   ├── booking.ts           # 预约创建/取消
│   │   ├── pricing.ts           # 价格计算 + 规则管理
│   │   └── admin.ts             # 管理员操作
│   └── types/                   # TypeScript 类型定义
│       └── index.ts
├── public/
│   ├── cats/                    # 猫咪照片
│   └── about/                   # 关于页照片
├── emails/                      # React Email 模板
│   ├── booking-confirmed.tsx
│   ├── booking-rejected.tsx
│   └── ...
├── middleware.ts                # Auth middleware
├── Dockerfile                   # Multi-stage Docker build
├── .dockerignore
├── cloudbuild.yaml              # Cloud Build CI/CD pipeline
├── next.config.ts               # output: 'standalone'
├── tailwind.config.ts
├── tsconfig.json
└── package.json
```

---

## Appendix B: 关键技术决策对比

| 决策点 | 选项 A | 选项 B | **选择** | 理由 |
|--------|--------|--------|----------|------|
| 全栈方案 | Vite + 独立 API | Next.js App Router | **Next.js** | 一体化，部署简单，SSR/SSG 支持 |
| 部署平台 | Vercel | GCP Cloud Run | **GCP** | 全平台一体（DB+存储+CDN），成本可控，未来扩展空间大 |
| 数据库 | MongoDB | PostgreSQL (Cloud SQL) | **Cloud SQL** | 关系型适合订单系统，GCP 托管，私有网络低延迟 |
| Auth | Supabase Auth | NextAuth.js | **NextAuth.js** | 更灵活，不绑定特定平台 |
| ORM | Drizzle | Prisma | **Prisma** | 社区更大，migration 更成熟，类型生成 |
| Email | SendGrid | Resend | **Resend** | 更现代，React Email 模板支持 |
| 状态机 | XState | 自定义 enum | **自定义** | 状态不多，XState 过度设计 |
| 支付 | 自建 | Stripe Checkout | **Stripe** | 合规，省开发量，业界标准 |
| 文件存储 | S3 | Cloud Storage (GCS) | **GCS** | GCP 原生，统一计费，CDN 集成方便 |
| CI/CD | GitHub Actions | Cloud Build | **Cloud Build** | GCP 原生集成，免费额度足够 |
