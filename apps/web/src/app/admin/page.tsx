import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/AdminShell";
import { OrdersTable } from "@/components/admin/OrdersTable";
import { requireAdminPage } from "@/server/admin-page";
import { listOrders, orderedServices, orderStats } from "@/server/orders";

export const metadata: Metadata = { title: "Orders" };

export default async function AdminDashboard() {
  const { db, admin } = await requireAdminPage();
  const [stats, list, services] = await Promise.all([orderStats(db, admin), listOrders(db, admin, { q: "", status: "", service: "", page: 1 }), orderedServices(db, admin)]);
  const cards = [
    { label: "Total orders", value: stats.total, tone: "bg-navy-900 text-white" },
    { label: "Pending", value: stats.pending, tone: "bg-cyan-400 text-navy-900" },
    { label: "Processing", value: stats.processing, tone: "bg-purple-600 text-white" },
    { label: "Completed", value: stats.completed, tone: "bg-emerald-600 text-white" },
  ];
  return (
    <AdminShell name={admin.fullName} role={admin.role}>
      <h1 className="font-display text-3xl font-bold text-navy-800">Order management</h1>
      {admin.role === "staff" && <p className="mt-1 text-muted">Showing orders assigned to you.</p>}
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className={`rounded-2xl p-5 ${c.tone}`}>
            <p className="text-sm opacity-90">{c.label}</p>
            <p className="mt-1 font-display text-4xl font-bold">{c.value}</p>
          </div>
        ))}
      </div>
      <OrdersTable initial={list} services={services} />
    </AdminShell>
  );
}
