generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum SystemRole {
  CUSTOMER
  STAFF
  ADMIN
}

enum MembershipRole {
  OWNER
  ADMIN
  MANAGER
  MEMBER
  BILLING
}

enum CatalogServiceType {
  ORGANIC_GROWTH
  PAID_ADVERTISING
  CONTENT_PRODUCTION
  ANALYTICS
  CONSULTING
  OTHER
}

enum ComplianceStatus {
  PENDING
  APPROVED
  REJECTED
}

enum CatalogServiceStatus {
  DRAFT
  ACTIVE
  PAUSED
  ARCHIVED
}

enum FulfillmentMode {
  MANUAL
  API
}

enum OrderStatus {
  PENDING_REVIEW
  AWAITING_PAYMENT
  PAID
  QUEUED
  IN_PROGRESS
  COMPLETED
  PARTIALLY_COMPLETED
  FAILED
  CANCELLED
  REFUNDED
}

enum OrderEventActor {
  CUSTOMER
  STAFF
  SYSTEM
  PROVIDER
}

enum ContentPlatform {
  FACEBOOK
  INSTAGRAM
  TIKTOK
  LINKEDIN
  YOUTUBE
  X
  MULTI_CHANNEL
}

enum ContentStatus {
  DRAFT
  PLANNED
  CANCELLED
}

model User {
  id                 String       @id @default(cuid())
  email              String       @unique
  name               String
  passwordHash       String
  systemRole         SystemRole   @default(CUSTOMER)
  emailVerified      DateTime?
  createdAt          DateTime     @default(now())
  updatedAt          DateTime     @updatedAt
  memberships        Membership[]
  sessions           Session[]
  createdOrders      Order[] @relation("OrderCreator")
  catalogAdminAudits CatalogAdminAudit[] @relation("CatalogAuditActor")
  adminActions       UserAdminAudit[]    @relation("UserAdminActor")
  adminChanges       UserAdminAudit[]    @relation("UserAdminTarget")
  createdOrganizationInvites OrganizationInvite[] @relation("OrganizationInviteCreator")
  createdContentPosts ContentPost[] @relation("ContentPostCreator")
}

model Organization {
  id          String       @id @default(cuid())
  name        String
  slug        String       @unique
  createdAt   DateTime     @default(now())
  updatedAt   DateTime     @updatedAt
  memberships Membership[]
  orders      Order[]
  invites     OrganizationInvite[]
  contentPosts ContentPost[]
}

model Membership {
  id             String         @id @default(cuid())
  userId         String
  organizationId String
  role           MembershipRole @default(MEMBER)
  createdAt      DateTime       @default(now())
  user           User           @relation(fields: [userId], references: [id], onDelete: Cascade)
  organization   Organization   @relation(fields: [organizationId], references: [id], onDelete: Cascade)

  @@unique([userId, organizationId])
  @@index([organizationId, role])
}

model Session {
  id        String   @id @default(cuid())
  userId    String
  expiresAt DateTime
  createdAt DateTime @default(now())
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@index([expiresAt])
}

model Platform {
  id          String           @id @default(cuid())
  name        String
  slug        String           @unique
  policyUrl   String?
  isActive    Boolean          @default(true)
  createdAt   DateTime         @default(now())
  updatedAt   DateTime         @updatedAt
  services    CatalogService[]

  @@index([isActive, name])
}

model ServiceCategory {
  id          String           @id @default(cuid())
  name        String
  slug        String           @unique
  description String?
  sortOrder   Int              @default(0)
  isActive    Boolean          @default(true)
  createdAt   DateTime         @default(now())
  updatedAt   DateTime         @updatedAt
  services    CatalogService[]

  @@index([isActive, sortOrder])
}

model CatalogService {
  id              String               @id @default(cuid())
  name            String
  slug            String               @unique
  description     String
  platformId      String
  categoryId      String
  serviceType     CatalogServiceType
  status          CatalogServiceStatus @default(DRAFT)
  fulfillmentMode FulfillmentMode      @default(MANUAL)
  currency        String               @default("USD") @db.VarChar(3)
  basePrice       Decimal?             @db.Decimal(12, 4)
  minQuantity     Int?
  maxQuantity     Int?
  requiresUrl     Boolean              @default(false)
  terms           String?
  complianceStatus ComplianceStatus @default(PENDING)
  complianceNotes String?
  complianceReviewedAt DateTime?
  complianceReviewedById String?
  sortOrder       Int                  @default(0)
  createdAt       DateTime             @default(now())
  updatedAt       DateTime             @updatedAt
  platform        Platform             @relation(fields: [platformId], references: [id], onDelete: Restrict)
  category        ServiceCategory      @relation(fields: [categoryId], references: [id], onDelete: Restrict)
  orderItems      OrderItem[]

  @@index([status, platformId, categoryId])
  @@index([status, sortOrder, name])
}

model CatalogAdminAudit {
  id         String   @id @default(cuid())
  actorId    String
  action     String
  entityType String
  entityId   String
  details    Json?
  createdAt  DateTime @default(now())
  actor      User     @relation("CatalogAuditActor", fields: [actorId], references: [id], onDelete: Restrict)

  @@index([entityType, entityId, createdAt])
  @@index([actorId, createdAt])
}

model Order {
  id                 String       @id @default(cuid())
  organizationId     String
  createdById        String
  idempotencyKey     String
  requestFingerprint String       @db.VarChar(64)
  status             OrderStatus  @default(PENDING_REVIEW)
  currency           String       @db.VarChar(3)
  totalAmount        Decimal?     @db.Decimal(14, 4)
  customerNote       String?
  createdAt          DateTime     @default(now())
  updatedAt          DateTime     @updatedAt
  organization       Organization @relation(fields: [organizationId], references: [id], onDelete: Restrict)
  createdBy          User         @relation("OrderCreator", fields: [createdById], references: [id], onDelete: Restrict)
  items              OrderItem[]
  events             OrderEvent[]

  @@unique([organizationId, idempotencyKey])
  @@index([organizationId, createdAt])
  @@index([organizationId, status, createdAt])
}

model OrderItem {
  id              String          @id @default(cuid())
  orderId         String
  serviceId       String
  serviceName     String
  serviceSlug     String
  platformName    String
  categoryName    String
  fulfillmentMode FulfillmentMode
  quantity        Int
  unitPrice       Decimal?        @db.Decimal(12, 4)
  currency        String          @db.VarChar(3)
  targetUrl       String?
  createdAt       DateTime        @default(now())
  order           Order           @relation(fields: [orderId], references: [id], onDelete: Cascade)
  service         CatalogService  @relation(fields: [serviceId], references: [id], onDelete: Restrict)

  @@index([orderId])
  @@index([serviceId])
}

model OrderEvent {
  id        String          @id @default(cuid())
  orderId   String
  status    OrderStatus
  actorType OrderEventActor @default(SYSTEM)
  message   String?
  createdAt DateTime        @default(now())
  order     Order           @relation(fields: [orderId], references: [id], onDelete: Cascade)

  @@index([orderId, createdAt])
}

model UserAdminAudit {
  id           String   @id @default(cuid())
  actorId      String
  targetUserId String
  action       String
  details      Json?
  createdAt    DateTime @default(now())
  actor        User     @relation("UserAdminActor", fields: [actorId], references: [id], onDelete: Restrict)
  targetUser   User     @relation("UserAdminTarget", fields: [targetUserId], references: [id], onDelete: Restrict)

  @@index([actorId, createdAt])
  @@index([targetUserId, createdAt])
}


model OrganizationInvite {
  id             String         @id @default(cuid())
  organizationId String
  email          String
  role           MembershipRole @default(MEMBER)
  tokenHash      String         @unique @db.VarChar(64)
  expiresAt      DateTime
  acceptedAt     DateTime?
  revokedAt      DateTime?
  createdById    String
  createdAt      DateTime       @default(now())
  updatedAt      DateTime       @updatedAt
  organization   Organization   @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  createdBy      User           @relation("OrganizationInviteCreator", fields: [createdById], references: [id], onDelete: Restrict)

  @@index([organizationId, createdAt])
  @@index([organizationId, email, expiresAt])
  @@index([expiresAt])
}


model ContentPost {
  id             String          @id @default(cuid())
  organizationId String
  createdById    String
  title          String
  body           String
  platform       ContentPlatform
  status         ContentStatus   @default(DRAFT)
  scheduledAt    DateTime?
  createdAt      DateTime        @default(now())
  updatedAt      DateTime        @updatedAt
  organization   Organization    @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  createdBy      User            @relation("ContentPostCreator", fields: [createdById], references: [id], onDelete: Restrict)

  @@index([organizationId, scheduledAt])
  @@index([organizationId, status, updatedAt])
}
