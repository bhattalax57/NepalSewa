"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ORDER_STATUS, STATUS_LABELS, type OrderStatus } from "@/lib/orders";
import { CopyCode } from "./CopyCode";
import { Field, ServiceSelect, apiErrors, fieldCls, toDateInput, type ServiceOption } from "./fields";
import { StatusBadge } from "./StatusBadge";

export type Detail = {
  order: { id: number; trackingCode: string; serviceSlug: string; serviceNameEn: string; status: OrderStatus; publicRemark: string | null; internalNotes: string | null; customerMessage: string | null; estimatedCompletionAt: number | null; source: string; createdAt: number; updatedAt: number; completedAt: number | null };
  customer: { fullName: string; phone: string; email: string | null; address: string | null };
  history: { id: number; fromStatus: OrderStatus | null; toStatus: OrderStatus; publicRemark: string | null; changedBy: string | null; createdAt: number }[];
};

const fmt = (s: number) => new Date(s * 1000).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kathmandu" });
const card = "rounded-3xl border border-slate-200 bg-white p-6";

export function OrderDetail({ initial, services, justCreated }: { initial: Detail; services: ServiceOption[]; justCreated: boolean }) {
  const [d, setD] = useState(initial);
  const o = d.order;
  return (
    <div className="mt-4 space-y-6">
      {justCreated && <p role="status" className="rounded-2xl bg-emerald-50 p-4 font-medium text-emerald-900">Order created. Give the customer this tracking code.</p>}
      <div className="flex flex-wrap items-center gap-4 rounded-3xl bg-navy-900 p-6 text-white">
        <div>
          <p className="text-sm text-cyan-100">Tracking code</p>
          <p className="font-mono text-3xl font-bold tracking-wider">{o.trackingCode}</p>
        </div>
        <CopyCode code={o.trackingCode} className="border-white/40 bg-white text-navy-900" />
        <div className="ml-auto text-right">
          <StatusBadge status={o.status} />
          <p className="mt-1 text-sm text-cyan-100">Updated {fmt(o.updatedAt)}</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-3">
          <StatusForm d={d} onSaved={setD} />
          <EditForm d={d} services={services} onSaved={setD} />
        </div>
        <div className="space-y-6 lg:col-span-2">
          <section className={card}>
            <h2 className="font-display text-lg font-semibold text-navy-800">Order</h2>
            <dl className="mt-3 space-y-2 text-sm">
              {[
                ["Service", o.serviceNameEn],
                ["Received", fmt(o.createdAt)],
                ["Source", o.source === "website" ? "Website form" : "Created by staff"],
                ...(o.completedAt ? [["Completed", fmt(o.completedAt)]] : []),
              ].map(([k, v]) => <div key={k} className="flex justify-between gap-4"><dt className="text-muted">{k}</dt><dd className="text-right font-medium text-navy-800">{v}</dd></div>)}
            </dl>
            {o.customerMessage && <><h3 className="mt-4 text-sm font-semibold text-navy-800">Customer request</h3><p className="mt-1 whitespace-pre-line text-sm text-navy-800">{o.customerMessage}</p></>}
          </section>
          <section className={card}>
            <h2 className="font-display text-lg font-semibold text-navy-800">Status history</h2>
            <ol className="mt-4 border-l-2 border-purple-100 pl-5">
              {d.history.map((h) => (
                <li key={h.id} className="relative pb-5 last:pb-0">
                  <span className="absolute -left-[27px] top-1.5 h-3 w-3 rounded-full bg-purple-600" aria-hidden="true" />
                  <p className="text-sm font-semibold text-navy-800">{h.fromStatus ? `${STATUS_LABELS[h.fromStatus].en} → ` : ""}{STATUS_LABELS[h.toStatus].en}</p>
                  <p className="text-xs text-muted">{fmt(h.createdAt)} · {h.changedBy ?? "Website"}</p>
                  {h.publicRemark && <p className="mt-1 whitespace-pre-line text-sm text-navy-800">“{h.publicRemark}”</p>}
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </div>
  );
}

function useSend() {
  const router = useRouter();
  return async (url: string, method: string, body: unknown) => {
    const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    if (res?.status === 401) router.replace("/admin/login");
    return res;
  };
}

function StatusForm({ d, onSaved }: { d: Detail; onSaved: (d: Detail) => void }) {
  const send = useSend();
  const [status, setStatus] = useState<OrderStatus>(d.order.status);
  const [remark, setRemark] = useState(d.order.publicRemark ?? "");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  return (
    <form
      className={card}
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setMsg("");
        const res = await send(`/api/admin/orders/${d.order.id}/status`, "POST", { status, publicRemark: remark });
        if (res?.ok) {
          onSaved(await res.json());
          setMsg("Status updated. The customer sees it on the tracking page now.");
        } else setMsg(res ? (await apiErrors(res)).detail || "Could not update the status." : "Could not update the status.");
        setBusy(false);
      }}
    >
      <h2 className="font-display text-lg font-semibold text-navy-800">Update status</h2>
      <div className="mt-4 grid gap-4">
        <Field label="Status">
          <select value={status} onChange={(e) => setStatus(e.target.value as OrderStatus)} className={fieldCls}>
            {ORDER_STATUS.map((s) => <option key={s} value={s}>{STATUS_LABELS[s].en}</option>)}
          </select>
        </Field>
        <Field label="Remark for the customer" hint="Shown on the public tracking page. Leave empty to show none. Do not include document numbers.">
          <textarea value={remark} onChange={(e) => setRemark(e.target.value)} rows={3} maxLength={1000} className={`${fieldCls} py-2`} />
        </Field>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button disabled={busy} className="min-h-11 rounded-xl bg-purple-600 px-5 font-semibold text-white hover:bg-purple-700 disabled:opacity-60">{busy ? "Saving…" : "Save status"}</button>
        {msg && <p role="status" className="text-sm text-navy-800">{msg}</p>}
      </div>
    </form>
  );
}

function EditForm({ d, services, onSaved }: { d: Detail; services: ServiceOption[]; onSaved: (d: Detail) => void }) {
  const send = useSend();
  const [busy, setBusy] = useState(false);
  const [bad, setBad] = useState<Set<string>>(new Set());
  const [msg, setMsg] = useState("");
  const c = d.customer;
  return (
    <form
      key={d.order.updatedAt}
      noValidate
      className={card}
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setMsg("");
        const res = await send(`/api/admin/orders/${d.order.id}`, "PATCH", Object.fromEntries(new FormData(e.currentTarget)));
        if (res?.ok) {
          setBad(new Set());
          onSaved(await res.json());
          setMsg("Saved.");
        } else {
          const er = res ? await apiErrors(res) : null;
          setBad(er?.fields ?? new Set());
          setMsg(er?.detail || "Could not save.");
        }
        setBusy(false);
      }}
    >
      <h2 className="font-display text-lg font-semibold text-navy-800">Customer and service</h2>
      <p className="text-xs text-muted">Customer details are private and never shown on the tracking page. Changing them updates this customer on all their orders.</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field label="Name"><input name="name" defaultValue={c.fullName} className={fieldCls} aria-invalid={bad.has("name")} /></Field>
        <Field label="Phone"><input name="phone" type="tel" defaultValue={`+${c.phone}`} className={fieldCls} aria-invalid={bad.has("phone")} /></Field>
        <Field label="Email"><input name="email" type="email" defaultValue={c.email ?? ""} className={fieldCls} aria-invalid={bad.has("email")} /></Field>
        <Field label="Address"><input name="address" defaultValue={c.address ?? ""} className={fieldCls} /></Field>
        <Field label="Service"><ServiceSelect name="service" defaultValue={d.order.serviceSlug} services={services} aria-invalid={bad.has("service")} /></Field>
        <Field label="Estimated completion" hint="Shown to the customer while the order is open."><input name="estimatedCompletion" type="date" defaultValue={toDateInput(d.order.estimatedCompletionAt)} className={fieldCls} /></Field>
        <div className="sm:col-span-2"><Field label="Internal notes" hint="Staff only."><textarea name="internalNotes" rows={4} defaultValue={d.order.internalNotes ?? ""} className={`${fieldCls} py-2`} /></Field></div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button disabled={busy} className="min-h-11 rounded-xl border-2 border-navy-800 px-5 font-semibold text-navy-800 disabled:opacity-60">{busy ? "Saving…" : "Save details"}</button>
        {msg && <p role="status" className="text-sm text-navy-800">{msg}</p>}
      </div>
    </form>
  );
}
