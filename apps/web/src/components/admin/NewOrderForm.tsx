"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Field, ServiceSelect, apiErrors, fieldCls, type ServiceOption } from "./fields";

export function NewOrderForm({ services }: { services: ServiceOption[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [bad, setBad] = useState<Set<string>>(new Set());
  const [msg, setMsg] = useState("");
  return (
    <form
      noValidate
      className="mt-6 grid gap-5 rounded-3xl border border-slate-200 bg-white p-6 sm:grid-cols-2"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setMsg("");
        const body = Object.fromEntries(new FormData(e.currentTarget));
        const res = await fetch("/api/admin/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
        if (res?.ok) {
          const o = (await res.json()) as { id: number };
          router.push(`/admin/orders/${o.id}?created=1`);
          return;
        }
        if (res?.status === 401) router.replace("/admin/login");
        const err = res ? await apiErrors(res) : null;
        setBad(err?.fields ?? new Set());
        setMsg(err?.detail || "Could not create the order. Check the fields and try again.");
        setBusy(false);
      }}
    >
      <Field label="Customer name"><input name="name" required className={fieldCls} aria-invalid={bad.has("name")} /></Field>
      <Field label="Phone" hint="Nepali mobile numbers get +977 added."><input name="phone" type="tel" required className={fieldCls} aria-invalid={bad.has("phone")} /></Field>
      <Field label="Email (optional)"><input name="email" type="email" className={fieldCls} aria-invalid={bad.has("email")} /></Field>
      <Field label="Address (optional)"><input name="address" className={fieldCls} /></Field>
      <Field label="Service"><ServiceSelect name="service" required services={services} aria-invalid={bad.has("service")} /></Field>
      <Field label="Estimated completion (optional)" hint="Shown to the customer."><input name="estimatedCompletion" type="date" className={fieldCls} /></Field>
      <div className="sm:col-span-2"><Field label="Customer request (optional)"><textarea name="message" rows={3} className={`${fieldCls} py-2`} /></Field></div>
      <div className="sm:col-span-2"><Field label="Remark for the customer (optional)" hint="Visible on the public tracking page."><textarea name="publicRemark" rows={2} className={`${fieldCls} py-2`} /></Field></div>
      <div className="sm:col-span-2"><Field label="Internal notes (optional)" hint="Staff only. Never shown to the customer."><textarea name="internalNotes" rows={3} className={`${fieldCls} py-2`} /></Field></div>
      {msg && <p role="alert" className="rounded-xl bg-magenta-100 p-3 text-sm text-navy-800 sm:col-span-2">{msg}</p>}
      <div className="sm:col-span-2"><button disabled={busy} className="min-h-12 rounded-xl bg-purple-600 px-6 font-semibold text-white hover:bg-purple-700 disabled:opacity-60">{busy ? "Creating…" : "Create order and generate tracking code"}</button></div>
    </form>
  );
}
