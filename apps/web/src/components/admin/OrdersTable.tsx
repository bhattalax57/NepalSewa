"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ORDER_STATUS, STATUS_LABELS, type OrderStatus } from "@/lib/orders";
import { CopyCode } from "./CopyCode";
import { StatusBadge } from "./StatusBadge";

type Row = { id: number; trackingCode: string; serviceNameEn: string; status: OrderStatus; customerName: string; customerPhone: string; createdAt: number; updatedAt: number };
type List = { rows: Row[]; total: number; page: number; pageSize: number };

const fmt = (s: number) => new Date(s * 1000).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kathmandu" });

export function OrdersTable({ initial, services }: { initial: List; services: { slug: string; name: string }[] }) {
  const [q, setQ] = useState({ q: "", status: "", service: "", page: 1 });
  const [data, setData] = useState(initial);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const first = useRef(true);
  const router = useRouter();

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const ctl = new AbortController();
    const t = setTimeout(async () => {
      setLoading(true);
      setErr("");
      try {
        const res = await fetch(`/api/admin/orders?${new URLSearchParams({ ...q, page: String(q.page) })}`, { signal: ctl.signal, cache: "no-store" });
        if (res.status === 401) router.replace("/admin/login");
        else if (res.ok) setData(await res.json());
        else setErr("Could not load orders.");
      } catch (e) {
        if ((e as Error).name !== "AbortError") setErr("Could not load orders.");
      }
      setLoading(false);
    }, 250);
    return () => {
      clearTimeout(t);
      ctl.abort();
    };
  }, [q, router]);

  const pages = Math.max(1, Math.ceil(data.total / data.pageSize));
  const field = "min-h-11 rounded-xl border-2 border-slate-300 bg-white px-3 text-base text-navy-800 outline-none focus:border-purple-600";
  return (
    <section className="mt-8">
      <div className="flex flex-wrap gap-3">
        <input type="search" aria-label="Search orders" placeholder="Search tracking code, name or phone" value={q.q} onChange={(e) => setQ({ ...q, q: e.target.value, page: 1 })} className={`${field} min-w-0 flex-[1_1_280px]`} />
        <select aria-label="Filter by status" value={q.status} onChange={(e) => setQ({ ...q, status: e.target.value, page: 1 })} className={field}>
          <option value="">All statuses</option>
          {ORDER_STATUS.map((s) => <option key={s} value={s}>{STATUS_LABELS[s].en}</option>)}
        </select>
        <select aria-label="Filter by service" value={q.service} onChange={(e) => setQ({ ...q, service: e.target.value, page: 1 })} className={field}>
          <option value="">All services</option>
          {services.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}
        </select>
      </div>
      <p className="mt-3 text-sm text-muted" aria-live="polite">{loading ? "Loading…" : err || `${data.total} order${data.total === 1 ? "" : "s"}`}</p>

      <div className="mt-3 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-slate-50 text-navy-800">
            <tr>{["Tracking code", "Customer", "Service", "Status", "Received", "Updated"].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr>
          </thead>
          <tbody>
            {data.rows.map((r) => (
              <tr key={r.id} className="border-t border-slate-100 hover:bg-purple-100/40">
                <td className="px-4 py-3"><span className="flex items-center gap-2"><Link href={`/admin/orders/${r.id}`} className="font-mono font-semibold text-purple-600 hover:underline">{r.trackingCode}</Link><CopyCode code={r.trackingCode} /></span></td>
                <td className="px-4 py-3"><span className="block font-medium text-navy-800">{r.customerName}</span><span className="text-muted">+{r.customerPhone}</span></td>
                <td className="px-4 py-3 text-navy-800">{r.serviceNameEn}</td>
                <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                <td className="px-4 py-3 text-muted">{fmt(r.createdAt)}</td>
                <td className="px-4 py-3 text-muted">{fmt(r.updatedAt)}</td>
              </tr>
            ))}
            {!data.rows.length && <tr><td colSpan={6} className="px-4 py-10 text-center text-muted">No orders match.</td></tr>}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <div className="mt-4 flex items-center gap-3">
          <button disabled={q.page <= 1} onClick={() => setQ({ ...q, page: q.page - 1 })} className="min-h-10 rounded-lg border border-slate-300 bg-white px-4 disabled:opacity-40">Previous</button>
          <span className="text-sm text-muted">Page {q.page} of {pages}</span>
          <button disabled={q.page >= pages} onClick={() => setQ({ ...q, page: q.page + 1 })} className="min-h-10 rounded-lg border border-slate-300 bg-white px-4 disabled:opacity-40">Next</button>
        </div>
      )}
    </section>
  );
}
