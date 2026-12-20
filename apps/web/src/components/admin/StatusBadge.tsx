import { STATUS_LABELS, type OrderStatus } from "@/lib/orders";

const TONE: Record<OrderStatus, string> = {
  received: "bg-cyan-100 text-navy-900",
  pending_verification: "bg-cyan-100 text-navy-900",
  documents_required: "bg-magenta-100 text-magenta-600",
  verified: "bg-purple-100 text-purple-700",
  processing: "bg-purple-600 text-white",
  on_hold: "bg-amber-100 text-amber-900",
  completed: "bg-emerald-600 text-white",
  rejected: "bg-red-700 text-white",
  cancelled: "bg-slate-300 text-slate-800",
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`inline-block whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${TONE[status]}`}>{STATUS_LABELS[status].en}</span>;
}
