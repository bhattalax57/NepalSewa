/**
 * Order tracking constants shared by server code, public pages and the admin panel.
 * Safe to import in client components (no secrets, no database access).
 */
export const ORDER_STATUS = [
  "received",
  "pending_verification",
  "documents_required",
  "verified",
  "processing",
  "on_hold",
  "completed",
  "rejected",
  "cancelled",
] as const;
export type OrderStatus = (typeof ORDER_STATUS)[number];

export const STATUS_LABELS: Record<OrderStatus, { en: string; ne: string }> = {
  received: { en: "Order Received", ne: "अर्डर प्राप्त भयो" },
  pending_verification: { en: "Pending Verification", ne: "प्रमाणीकरण बाँकी" },
  documents_required: { en: "Documents Required", ne: "कागजात आवश्यक" },
  verified: { en: "Verified", ne: "प्रमाणित भयो" },
  processing: { en: "Processing", ne: "प्रक्रियामा" },
  on_hold: { en: "On Hold", ne: "रोकिएको" },
  completed: { en: "Completed", ne: "सम्पन्न" },
  rejected: { en: "Rejected", ne: "अस्वीकृत" },
  cancelled: { en: "Cancelled", ne: "रद्द" },
};

/** The normal path an order takes. Other statuses are shown beside the step they pause. */
export const MAIN_FLOW: OrderStatus[] = ["received", "pending_verification", "verified", "processing", "completed"];

/** Statuses that pause the flow, and the step of the main flow they belong to. */
const PAUSE_STEP: Partial<Record<OrderStatus, OrderStatus>> = {
  documents_required: "pending_verification",
  on_hold: "processing",
};

export const isFinal = (s: OrderStatus) => s === "completed" || s === "rejected" || s === "cancelled";
export const isStopped = (s: OrderStatus) => s === "rejected" || s === "cancelled";

/**
 * Step states for the public progress timeline. A paused status (documents required,
 * on hold) marks the step it belongs to as paused. For rejected or cancelled orders the
 * steps reached before stopping (from the history) stay done; the page shows the outcome.
 */
export function timeline(status: OrderStatus, history: OrderStatus[]) {
  if (status === "completed") return MAIN_FLOW.map((step) => ({ step, state: "done" as const }));
  let at = MAIN_FLOW.indexOf(PAUSE_STEP[status] ?? status);
  const stopped = at === -1;
  if (stopped) at = Math.max(-1, ...history.map((h) => MAIN_FLOW.indexOf(PAUSE_STEP[h] ?? h))) + 1;
  return MAIN_FLOW.map((step, i) => ({
    step,
    state: i < at ? ("done" as const) : i === at && !stopped ? (PAUSE_STEP[status] ? ("paused" as const) : ("current" as const)) : ("todo" as const),
  }));
}

export const TRACKING_CODE_RE = /^NOS-\d{4}-[0-9A-HJKMNP-TV-Z]{8}$/;

/** Upper-cases, trims and maps look-alike letters (O→0, I/L→1) so typed codes still match. */
export function normaliseTrackingCode(raw: string) {
  const s = raw.trim().toUpperCase().replace(/\s+/g, "");
  const m = /^NOS-?(\d{4})-?([0-9A-Z]{8})$/.exec(s);
  if (!m) return s;
  return `NOS-${m[1]}-${m[2].replace(/O/g, "0").replace(/[IL]/g, "1")}`;
}

/** Digits only with Nepal's country code added to 10-digit mobile numbers. */
export function normalisePhone(raw: string) {
  const d = raw.replace(/\D/g, "");
  return d.length === 10 && d.startsWith("9") ? `977${d}` : d;
}
