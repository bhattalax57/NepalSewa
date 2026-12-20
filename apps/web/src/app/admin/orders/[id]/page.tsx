import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { OrderDetail } from "@/components/admin/OrderDetail";
import { requireAdminPage } from "@/server/admin-page";
import { allServiceOptions, getOrderDetail, OrderError } from "@/server/orders";

export const metadata: Metadata = { title: "Order" };

export default async function OrderPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  const { db, admin } = await requireAdminPage();
  const { id } = await params;
  if (!/^\d{1,10}$/.test(id)) notFound();
  const detail = await getOrderDetail(db, admin, Number(id)).catch((e) => {
    if (e instanceof OrderError) notFound();
    throw e;
  });
  return (
    <AdminShell name={admin.fullName} role={admin.role}>
      <Link href="/admin" className="text-sm font-semibold text-purple-600">← All orders</Link>
      <OrderDetail initial={detail} justCreated={(await searchParams).created === "1"} services={allServiceOptions().map((s) => ({ slug: s.slug, name: s.name.en, published: s.published }))} />
    </AdminShell>
  );
}
