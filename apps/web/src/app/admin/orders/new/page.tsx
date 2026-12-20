import type { Metadata } from "next";
import Link from "next/link";
import { AdminShell } from "@/components/admin/AdminShell";
import { NewOrderForm } from "@/components/admin/NewOrderForm";
import { requireAdminPage } from "@/server/admin-page";
import { allServiceOptions } from "@/server/orders";

export const metadata: Metadata = { title: "New order" };

export default async function NewOrderPage() {
  const { admin } = await requireAdminPage();
  return (
    <AdminShell name={admin.fullName} role={admin.role}>
      <Link href="/admin" className="text-sm font-semibold text-purple-600">← All orders</Link>
      <h1 className="mt-2 font-display text-3xl font-bold text-navy-800">New service order</h1>
      <p className="mt-1 text-muted">A tracking code is generated automatically when you save.</p>
      <NewOrderForm services={allServiceOptions().map((s) => ({ slug: s.slug, name: s.name.en, published: s.published }))} />
    </AdminShell>
  );
}
