import type { Role } from "@/db/schema";

/**
 * Every admin action is guarded by one of these permissions on the server.
 * Hiding a button in the UI is never the only protection.
 */
export const PERMISSIONS = {
  "dashboard.view": "View dashboard",
  "services.manage": "Manage services and categories",
  "prices.manage": "Change service prices",
  "offers.manage": "Manage offers and coupons",
  "popups.manage": "Manage popups and banners",
  "homepage.manage": "Manage homepage sections",
  "blog.manage": "Manage blog posts",
  "news.manage": "Manage news and notices",
  "products.manage": "Manage products",
  "prompts.manage": "Manage prompt gallery",
  "media.manage": "Manage media library",
  "enquiries.view": "View enquiries",
  "enquiries.manage": "Update and assign enquiries",
  "enquiries.export": "Export enquiries",
  "applications.view": "View service applications",
  "applications.manage": "Update service applications",
  "documents.view": "Open customer documents",
  "settings.manage": "Manage website settings",
  "users.manage": "Manage staff accounts and roles",
  "audit.view": "View audit log",
} as const;
export type Permission = keyof typeof PERMISSIONS;
export const ALL_PERMISSIONS = Object.keys(PERMISSIONS) as Permission[];

/** Defaults used until the Super Admin changes them in Staff → Roles. */
export const DEFAULT_ROLE_PERMISSIONS: Record<Exclude<Role, "super_admin" | "customer">, Permission[]> = {
  admin: ALL_PERMISSIONS.filter((p) => p !== "users.manage" && p !== "settings.manage"),
  content_manager: [
    "dashboard.view",
    "services.manage",
    "offers.manage",
    "popups.manage",
    "homepage.manage",
    "blog.manage",
    "news.manage",
    "products.manage",
    "prompts.manage",
    "media.manage",
  ],
  staff: ["dashboard.view", "enquiries.view", "enquiries.manage", "applications.view", "applications.manage", "documents.view"],
};

/** Permissions only the Super Admin can ever hold, whatever the role table says. */
export const SUPER_ADMIN_ONLY: Permission[] = ["users.manage", "settings.manage"];

export const STAFF_ROLES = ["super_admin", "admin", "content_manager", "staff"] as const satisfies readonly Role[];
export type StaffRole = (typeof STAFF_ROLES)[number];
export const isStaffRole = (r: string): r is StaffRole => (STAFF_ROLES as readonly string[]).includes(r);

export const ROLE_LABELS: Record<StaffRole, string> = {
  super_admin: "Super Admin",
  admin: "Admin",
  content_manager: "Content Manager",
  staff: "Staff",
};

/**
 * Resolve a role's effective permissions.
 * `overrides` is the role's rows from role_permissions; when the table has no rows
 * for the role, the defaults apply.
 */
export function effectivePermissions(role: Role, overrides?: string[] | null): Set<Permission> {
  if (role === "super_admin") return new Set(ALL_PERMISSIONS);
  if (role === "customer") return new Set();
  const base = overrides && overrides.length ? overrides : DEFAULT_ROLE_PERMISSIONS[role];
  return new Set(
    base.filter((p): p is Permission => p in PERMISSIONS && !SUPER_ADMIN_ONLY.includes(p as Permission)),
  );
}
