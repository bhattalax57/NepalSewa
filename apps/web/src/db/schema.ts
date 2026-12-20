/**
 * Nepal Online Sewa — D1 (SQLite) schema.
 *
 * Conventions
 * - Bilingual text uses paired `*_en` / `*_ne` columns. Nepali may be empty; the UI
 *   falls back to English and never machine-translates legal or government text.
 * - Money is stored as integer paisa (NPR × 100) to avoid floating point errors.
 *   Government / third-party fees are kept separate from Nepal Online Sewa's service
 *   charge so they are never presented as company revenue.
 * - Prices are nullable. `null` means "not configured" and the site shows
 *   "Price on request" — prices are never invented.
 * - Timestamps are unix epoch seconds (integer).
 */
import { sql } from "drizzle-orm";
import {
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import { ORDER_STATUS } from "../lib/orders";

const now = sql`(unixepoch())`;
const timestamps = {
  createdAt: integer("created_at").notNull().default(now),
  updatedAt: integer("updated_at").notNull().default(now),
};

export const ROLES = [
  "super_admin",
  "admin",
  "content_editor",
  "service_manager",
  "support",
  "customer",
] as const;
export type Role = (typeof ROLES)[number];

export const PUBLISH_STATUS = ["draft", "scheduled", "published", "archived"] as const;

export const REQUEST_STATUS = [
  "submitted",
  "under_review",
  "pending_documents",
  "processing",
  "completed",
  "rejected",
  "cancelled",
] as const;
export type RequestStatus = (typeof REQUEST_STATUS)[number];

// ---------------------------------------------------------------- identity
export const users = sqliteTable(
  "users",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    email: text("email").notNull(),
    phone: text("phone"),
    fullName: text("full_name").notNull(),
    /** PBKDF2-SHA256: "pbkdf2$<iterations>$<saltB64>$<hashB64>" */
    passwordHash: text("password_hash").notNull(),
    role: text("role", { enum: ROLES }).notNull().default("customer"),
    emailVerifiedAt: integer("email_verified_at"),
    disabledAt: integer("disabled_at"),
    lastLoginAt: integer("last_login_at"),
    preferredLocale: text("preferred_locale", { enum: ["en", "ne"] }).notNull().default("en"),
    ...timestamps,
  },
  (t) => [uniqueIndex("users_email_uq").on(t.email)],
);

export const sessions = sqliteTable(
  "sessions",
  {
    /** SHA-256 of the random session token; the raw token only lives in the cookie. */
    idHash: text("id_hash").primaryKey(),
    userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    expiresAt: integer("expires_at").notNull(),
    ipHash: text("ip_hash"),
    userAgent: text("user_agent"),
    createdAt: integer("created_at").notNull().default(now),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

export const passwordResets = sqliteTable("password_resets", {
  tokenHash: text("token_hash").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: integer("expires_at").notNull(),
  usedAt: integer("used_at"),
});

// ---------------------------------------------------------------- catalogue
export const serviceCategories = sqliteTable("service_categories", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  slug: text("slug").notNull().unique(),
  nameEn: text("name_en").notNull(),
  nameNe: text("name_ne"),
  descriptionEn: text("description_en"),
  descriptionNe: text("description_ne"),
  icon: text("icon"),
  sortOrder: integer("sort_order").notNull().default(0),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  ...timestamps,
});

export const services = sqliteTable(
  "services",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    slug: text("slug").notNull().unique(),
    categoryId: integer("category_id").notNull().references(() => serviceCategories.id),
    nameEn: text("name_en").notNull(),
    nameNe: text("name_ne"),
    summaryEn: text("summary_en").notNull(),
    summaryNe: text("summary_ne"),
    descriptionEn: text("description_en"),
    descriptionNe: text("description_ne"),
    benefitsEn: text("benefits_en", { mode: "json" }).$type<string[]>(),
    benefitsNe: text("benefits_ne", { mode: "json" }).$type<string[]>(),
    eligibilityEn: text("eligibility_en"),
    eligibilityNe: text("eligibility_ne"),
    /** Only filled in when verified by the owner. */
    processingTimeEn: text("processing_time_en"),
    processingTimeNe: text("processing_time_ne"),
    featuredImageId: integer("featured_image_id"),
    whatsappTextEn: text("whatsapp_text_en"),
    isFeatured: integer("is_featured", { mode: "boolean" }).notNull().default(false),
    isPopular: integer("is_popular", { mode: "boolean" }).notNull().default(false),
    acceptsOnlineRequests: integer("accepts_online_requests", { mode: "boolean" }).notNull().default(true),
    status: text("status", { enum: PUBLISH_STATUS }).notNull().default("draft"),
    sortOrder: integer("sort_order").notNull().default(0),
    seoTitle: text("seo_title"),
    seoDescription: text("seo_description"),
    ...timestamps,
  },
  (t) => [index("services_category_idx").on(t.categoryId), index("services_status_idx").on(t.status)],
);

export const serviceDocuments = sqliteTable("service_documents", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  serviceId: integer("service_id").notNull().references(() => services.id, { onDelete: "cascade" }),
  labelEn: text("label_en").notNull(),
  labelNe: text("label_ne"),
  isRequired: integer("is_required", { mode: "boolean" }).notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const serviceSteps = sqliteTable("service_steps", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  serviceId: integer("service_id").notNull().references(() => services.id, { onDelete: "cascade" }),
  titleEn: text("title_en").notNull(),
  titleNe: text("title_ne"),
  bodyEn: text("body_en"),
  bodyNe: text("body_ne"),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const relatedServices = sqliteTable(
  "related_services",
  {
    serviceId: integer("service_id").notNull().references(() => services.id, { onDelete: "cascade" }),
    relatedId: integer("related_id").notNull().references(() => services.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.serviceId, t.relatedId] })],
);

// ---------------------------------------------------------------- pricing
export const servicePrices = sqliteTable("service_prices", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  serviceId: integer("service_id").notNull().references(() => services.id, { onDelete: "cascade" }),
  labelEn: text("label_en"),
  labelNe: text("label_ne"),
  /** Paid to government / embassy / third party. Not company revenue. */
  governmentFeePaisa: integer("government_fee_paisa"),
  thirdPartyFeePaisa: integer("third_party_fee_paisa"),
  /** Nepal Online Sewa service charge. */
  serviceChargePaisa: integer("service_charge_paisa"),
  priceOnRequest: integer("price_on_request", { mode: "boolean" }).notNull().default(true),
  validFrom: integer("valid_from"),
  validTo: integer("valid_to"),
  termsEn: text("terms_en"),
  termsNe: text("terms_ne"),
  ...timestamps,
});

export const packages = sqliteTable("packages", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  slug: text("slug").notNull().unique(),
  nameEn: text("name_en").notNull(),
  nameNe: text("name_ne"),
  descriptionEn: text("description_en"),
  descriptionNe: text("description_ne"),
  governmentFeePaisa: integer("government_fee_paisa"),
  serviceChargePaisa: integer("service_charge_paisa"),
  priceOnRequest: integer("price_on_request", { mode: "boolean" }).notNull().default(true),
  status: text("status", { enum: PUBLISH_STATUS }).notNull().default("draft"),
  validFrom: integer("valid_from"),
  validTo: integer("valid_to"),
  ...timestamps,
});

export const packageItems = sqliteTable(
  "package_items",
  {
    packageId: integer("package_id").notNull().references(() => packages.id, { onDelete: "cascade" }),
    serviceId: integer("service_id").notNull().references(() => services.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.packageId, t.serviceId] })],
);

// ---------------------------------------------------------------- promotions
export const promotions = sqliteTable("promotions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  slug: text("slug").notNull().unique(),
  titleEn: text("title_en").notNull(),
  titleNe: text("title_ne"),
  descriptionEn: text("description_en"),
  descriptionNe: text("description_ne"),
  bannerMediaId: integer("banner_media_id"),
  serviceId: integer("service_id").references(() => services.id),
  packageId: integer("package_id").references(() => packages.id),
  originalPricePaisa: integer("original_price_paisa"),
  discountedPricePaisa: integer("discounted_price_paisa"),
  startsAt: integer("starts_at").notNull(),
  endsAt: integer("ends_at").notNull(),
  isEnabled: integer("is_enabled", { mode: "boolean" }).notNull().default(false),
  isFeatured: integer("is_featured", { mode: "boolean" }).notNull().default(false),
  maxUses: integer("max_uses"),
  ...timestamps,
});

export const promoCodes = sqliteTable("promo_codes", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  promotionId: integer("promotion_id").notNull().references(() => promotions.id, { onDelete: "cascade" }),
  code: text("code").notNull().unique(),
  maxUses: integer("max_uses"),
  usedCount: integer("used_count").notNull().default(0),
});

// ---------------------------------------------------------------- requests
export const serviceRequests = sqliteTable(
  "service_requests",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    /** Public reference, e.g. NOS-2026-000123 */
    reference: text("reference").notNull().unique(),
    serviceId: integer("service_id").notNull().references(() => services.id),
    /** Null for guest requests. */
    customerId: integer("customer_id").references(() => users.id),
    contactName: text("contact_name").notNull(),
    contactPhone: text("contact_phone").notNull(),
    contactEmail: text("contact_email"),
    message: text("message"),
    status: text("status", { enum: REQUEST_STATUS }).notNull().default("submitted"),
    assignedTo: integer("assigned_to").references(() => users.id),
    promoCodeId: integer("promo_code_id").references(() => promoCodes.id),
    /** Hash of a secret given to guests so they can track without an account. */
    guestAccessHash: text("guest_access_hash"),
    closedAt: integer("closed_at"),
    ...timestamps,
  },
  (t) => [index("requests_customer_idx").on(t.customerId), index("requests_status_idx").on(t.status)],
);

export const requestStatusHistory = sqliteTable("request_status_history", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  requestId: integer("request_id").notNull().references(() => serviceRequests.id, { onDelete: "cascade" }),
  fromStatus: text("from_status", { enum: REQUEST_STATUS }),
  toStatus: text("to_status", { enum: REQUEST_STATUS }).notNull(),
  noteForCustomer: text("note_for_customer"),
  changedBy: integer("changed_by").references(() => users.id),
  createdAt: integer("created_at").notNull().default(now),
});

export const requestDocuments = sqliteTable("request_documents", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  requestId: integer("request_id").notNull().references(() => serviceRequests.id, { onDelete: "cascade" }),
  /** Key in the private DOCUMENTS R2 bucket. Never publicly addressable. */
  r2Key: text("r2_key").notNull(),
  originalName: text("original_name").notNull(),
  mimeType: text("mime_type").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  uploadedBy: integer("uploaded_by").references(() => users.id),
  deleteAfter: integer("delete_after"),
  createdAt: integer("created_at").notNull().default(now),
});

export const requestNotes = sqliteTable("request_notes", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  requestId: integer("request_id").notNull().references(() => serviceRequests.id, { onDelete: "cascade" }),
  authorId: integer("author_id").notNull().references(() => users.id),
  body: text("body").notNull(),
  isInternal: integer("is_internal", { mode: "boolean" }).notNull().default(true),
  createdAt: integer("created_at").notNull().default(now),
});

// ---------------------------------------------------------------- content
export const media = sqliteTable("media", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  r2Key: text("r2_key").notNull().unique(),
  mimeType: text("mime_type").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  width: integer("width"),
  height: integer("height"),
  altEn: text("alt_en"),
  altNe: text("alt_ne"),
  uploadedBy: integer("uploaded_by").references(() => users.id),
  createdAt: integer("created_at").notNull().default(now),
});

export const authors = sqliteTable("authors", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").references(() => users.id),
  name: text("name").notNull(),
  bioEn: text("bio_en"),
  bioNe: text("bio_ne"),
  avatarMediaId: integer("avatar_media_id"),
});

export const postCategories = sqliteTable("post_categories", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  slug: text("slug").notNull().unique(),
  nameEn: text("name_en").notNull(),
  nameNe: text("name_ne"),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const posts = sqliteTable(
  "posts",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    slug: text("slug").notNull().unique(),
    locale: text("locale", { enum: ["en", "ne"] }).notNull().default("en"),
    title: text("title").notNull(),
    excerpt: text("excerpt"),
    /** Sanitised HTML from the rich text editor. */
    bodyHtml: text("body_html").notNull(),
    categoryId: integer("category_id").references(() => postCategories.id),
    authorId: integer("author_id").references(() => authors.id),
    featuredImageId: integer("featured_image_id"),
    /** Required for news: where the facts come from. */
    sourceAttribution: text("source_attribution", { mode: "json" }).$type<{ name: string; url: string }[]>(),
    aiAssisted: integer("ai_assisted", { mode: "boolean" }).notNull().default(false),
    /** A person must approve before an AI-assisted post can be published. */
    reviewedBy: integer("reviewed_by").references(() => users.id),
    status: text("status", { enum: PUBLISH_STATUS }).notNull().default("draft"),
    publishAt: integer("publish_at"),
    readingMinutes: integer("reading_minutes"),
    seoTitle: text("seo_title"),
    seoDescription: text("seo_description"),
    ...timestamps,
  },
  (t) => [index("posts_status_idx").on(t.status, t.publishAt)],
);

export const tags = sqliteTable("tags", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
});

export const postTags = sqliteTable(
  "post_tags",
  {
    postId: integer("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
    tagId: integer("tag_id").notNull().references(() => tags.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.postId, t.tagId] })],
);

export const promptCategories = sqliteTable("prompt_categories", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  slug: text("slug").notNull().unique(),
  nameEn: text("name_en").notNull(),
  nameNe: text("name_ne"),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const prompts = sqliteTable("prompts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  description: text("description"),
  categoryId: integer("category_id").references(() => promptCategories.id),
  /** Stored separately from the reference image, as required. */
  promptText: text("prompt_text").notNull(),
  referenceImageId: integer("reference_image_id"),
  exampleOutputImageId: integer("example_output_image_id"),
  platforms: text("platforms", { mode: "json" }).$type<string[]>(),
  authorId: integer("author_id").references(() => authors.id),
  isPremium: integer("is_premium", { mode: "boolean" }).notNull().default(false),
  copyCount: integer("copy_count").notNull().default(0),
  status: text("status", { enum: PUBLISH_STATUS }).notNull().default("draft"),
  publishedAt: integer("published_at"),
  seoTitle: text("seo_title"),
  seoDescription: text("seo_description"),
  ...timestamps,
});

export const faqs = sqliteTable("faqs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  category: text("category").notNull().default("general"),
  serviceId: integer("service_id").references(() => services.id, { onDelete: "set null" }),
  questionEn: text("question_en").notNull(),
  questionNe: text("question_ne"),
  answerEn: text("answer_en").notNull(),
  answerNe: text("answer_ne"),
  sortOrder: integer("sort_order").notNull().default(0),
  isPublished: integer("is_published", { mode: "boolean" }).notNull().default(false),
});

export const testimonials = sqliteTable("testimonials", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  customerName: text("customer_name").notNull(),
  serviceId: integer("service_id").references(() => services.id, { onDelete: "set null" }),
  quoteEn: text("quote_en").notNull(),
  quoteNe: text("quote_ne"),
  rating: integer("rating"),
  /** Must be set by an admin who confirmed the customer and their consent. */
  verifiedAt: integer("verified_at"),
  consentNote: text("consent_note"),
  isPublished: integer("is_published", { mode: "boolean" }).notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: integer("created_at").notNull().default(now),
});

export const homepageSections = sqliteTable("homepage_sections", {
  key: text("key").primaryKey(),
  isVisible: integer("is_visible", { mode: "boolean" }).notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  content: text("content", { mode: "json" }).$type<Record<string, unknown>>(),
  updatedAt: integer("updated_at").notNull().default(now),
});

export const navItems = sqliteTable("nav_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  menu: text("menu", { enum: ["header", "footer"] }).notNull(),
  labelEn: text("label_en").notNull(),
  labelNe: text("label_ne"),
  href: text("href").notNull(),
  parentId: integer("parent_id"),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value", { mode: "json" }).notNull(),
  updatedAt: integer("updated_at").notNull().default(now),
});

export const toolSettings = sqliteTable("tool_settings", {
  tool: text("tool").primaryKey(),
  isEnabled: integer("is_enabled", { mode: "boolean" }).notNull().default(true),
  config: text("config", { mode: "json" }).$type<Record<string, unknown>>(),
});

// ---------------------------------------------------------------- operations
export const contactMessages = sqliteTable("contact_messages", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  email: text("email"),
  phone: text("phone"),
  serviceSlug: text("service_slug"),
  message: text("message").notNull(),
  handledAt: integer("handled_at"),
  createdAt: integer("created_at").notNull().default(now),
});

export const auditLogs = sqliteTable(
  "audit_logs",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    actorId: integer("actor_id").references(() => users.id),
    action: text("action").notNull(),
    entity: text("entity").notNull(),
    entityId: text("entity_id"),
    details: text("details", { mode: "json" }).$type<Record<string, unknown>>(),
    ipHash: text("ip_hash"),
    createdAt: integer("created_at").notNull().default(now),
  },
  (t) => [index("audit_entity_idx").on(t.entity, t.entityId), index("audit_created_idx").on(t.createdAt)],
);

/** Aggregated daily counters only — no per-visitor tracking. */
export const analyticsDaily = sqliteTable(
  "analytics_daily",
  {
    day: text("day").notNull(),
    metric: text("metric").notNull(),
    dimension: text("dimension").notNull().default(""),
    count: integer("count").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.day, t.metric, t.dimension] })],
);

// ---------------------------------------------------------------- order tracking
// Service orders created by customers (public form) or by staff (admin panel).
// Customers follow progress with an unguessable tracking code; personal details
// never leave the admin API.

export { ORDER_STATUS, type OrderStatus } from "../lib/orders";

export const ADMIN_ROLES = ["super_admin", "admin", "staff"] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];

export const adminUsers = sqliteTable(
  "admin_users",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    email: text("email").notNull(),
    fullName: text("full_name").notNull(),
    /** "pbkdf2-sha256$<iterations>$<saltB64>$<hashB64>" */
    passwordHash: text("password_hash").notNull(),
    role: text("role", { enum: ADMIN_ROLES }).notNull().default("staff"),
    failedLogins: integer("failed_logins").notNull().default(0),
    lockedUntil: integer("locked_until"),
    lastLoginAt: integer("last_login_at"),
    disabledAt: integer("disabled_at"),
    ...timestamps,
  },
  (t) => [uniqueIndex("admin_users_email_uq").on(t.email)],
);

export const adminSessions = sqliteTable(
  "admin_sessions",
  {
    /** SHA-256 of the session token; the raw token only lives in the HttpOnly cookie. */
    idHash: text("id_hash").primaryKey(),
    adminId: integer("admin_id").notNull().references(() => adminUsers.id, { onDelete: "cascade" }),
    expiresAt: integer("expires_at").notNull(),
    ipHash: text("ip_hash"),
    userAgent: text("user_agent"),
    createdAt: integer("created_at").notNull().default(now),
  },
  (t) => [index("admin_sessions_admin_idx").on(t.adminId), index("admin_sessions_expires_idx").on(t.expiresAt)],
);

export const customers = sqliteTable(
  "customers",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    fullName: text("full_name").notNull(),
    /** Digits only, with country code, e.g. 9779812345678. */
    phone: text("phone").notNull(),
    email: text("email"),
    address: text("address"),
    ...timestamps,
  },
  (t) => [index("customers_phone_idx").on(t.phone), index("customers_name_idx").on(t.fullName)],
);

export const serviceOrders = sqliteTable(
  "service_orders",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    /** Public tracking code, NOS-YYYY-XXXXXXXX (Crockford base32, 40 random bits). */
    trackingCode: text("tracking_code").notNull(),
    customerId: integer("customer_id").notNull().references(() => customers.id, { onDelete: "restrict" }),
    /** Catalogue slug (or "other"); name snapshots keep history readable if the catalogue changes. */
    serviceSlug: text("service_slug").notNull(),
    serviceNameEn: text("service_name_en").notNull(),
    serviceNameNe: text("service_name_ne"),
    status: text("status", { enum: ORDER_STATUS }).notNull().default("received"),
    /** Shown to the customer on /track-order. */
    publicRemark: text("public_remark"),
    /** Staff only. Never returned by public APIs. */
    internalNotes: text("internal_notes"),
    /** What the customer wrote when ordering. Staff only. */
    customerMessage: text("customer_message"),
    /** Unix seconds; shown to the customer only when set. */
    estimatedCompletionAt: integer("estimated_completion_at"),
    source: text("source", { enum: ["website", "admin"] }).notNull().default("website"),
    assignedTo: integer("assigned_to").references(() => adminUsers.id, { onDelete: "set null" }),
    createdBy: integer("created_by").references(() => adminUsers.id, { onDelete: "set null" }),
    completedAt: integer("completed_at"),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("service_orders_tracking_code_uq").on(t.trackingCode),
    index("service_orders_customer_idx").on(t.customerId),
    index("service_orders_status_idx").on(t.status),
    index("service_orders_service_idx").on(t.serviceSlug),
    index("service_orders_created_idx").on(t.createdAt),
    index("service_orders_assigned_idx").on(t.assignedTo),
  ],
);

export const orderStatusHistory = sqliteTable(
  "order_status_history",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    orderId: integer("order_id").notNull().references(() => serviceOrders.id, { onDelete: "cascade" }),
    fromStatus: text("from_status", { enum: ORDER_STATUS }),
    toStatus: text("to_status", { enum: ORDER_STATUS }).notNull(),
    publicRemark: text("public_remark"),
    changedBy: integer("changed_by").references(() => adminUsers.id, { onDelete: "set null" }),
    createdAt: integer("created_at").notNull().default(now),
  },
  (t) => [index("order_status_history_order_idx").on(t.orderId, t.createdAt)],
);

/** Fixed-window counters for rate limiting (public tracking, order form, admin login). */
export const rateLimits = sqliteTable(
  "rate_limits",
  {
    key: text("key").notNull(),
    windowStart: integer("window_start").notNull(),
    count: integer("count").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.key, t.windowStart] })],
);
