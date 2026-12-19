/**
 * User-facing role names. The database flags keep their original names
 * (`isClerk`, `isReader`) — only the labels changed — so every guard and query
 * is untouched. `visitor` has no flag: it is any account with no staff role
 * (a regular storefront customer).
 */
export const ROLE_LABELS = {
  admin: "Admin",
  shopManager: "Shop Manager", // isClerk → Sales Desk
  accounts: "Accounts", // isReader → Business Dashboard (read-only)
  visitor: "Visitor",
} as const;

export const ROLE_HINTS = {
  admin: "Everything",
  shopManager: "Sales Desk",
  accounts: "Business Dashboard (read-only)",
  visitor: "Storefront customer — no staff access",
} as const;

type RoleFlags = { isAdmin?: boolean; isClerk?: boolean; isReader?: boolean };

export const isStaffUser = (u: RoleFlags) => !!(u.isAdmin || u.isClerk || u.isReader);
export const isVisitor = (u: RoleFlags) => !isStaffUser(u);
