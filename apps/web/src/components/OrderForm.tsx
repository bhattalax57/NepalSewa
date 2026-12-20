"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import type { Dictionary } from "@/lib/i18n-types";

type Option = { slug: string; label: string };
type Errors = Partial<Record<"name" | "phone" | "email" | "service" | "message", true>>;

export function OrderForm({ d, services, trackHref, whatsapp }: { d: Dictionary["order"]; services: Option[]; trackHref: string; whatsapp: string }) {
  const pre = useSearchParams().get("service");
  const [f, setF] = useState({ name: "", phone: "", email: "", service: pre && services.some((x) => x.slug === pre) ? pre : "", message: "", website: "" });
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [msg, setMsg] = useState("");
  const [code, setCode] = useState("");
  const [copied, setCopied] = useState(false);

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF((p) => ({ ...p, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    setErrors({});
    try {
      const res = await fetch("/api/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...f, email: f.email || null, message: f.message || null }) });
      const body = (await res.json().catch(() => ({}))) as { trackingCode?: string; fields?: { path: string }[] };
      if (res.ok && body.trackingCode) {
        setCode(body.trackingCode);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else if (res.status === 400) {
        setErrors(Object.fromEntries((body.fields ?? [{ path: "service" }]).map((x) => [x.path, true])));
        setMsg(d.errInvalid);
      } else setMsg(res.status === 429 ? d.errRate : d.errServer);
    } catch {
      setMsg(d.errServer);
    }
    setBusy(false);
  }

  if (code)
    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8" role="status">
        <h2 className="font-display text-2xl font-bold text-navy-800">{d.successTitle}</h2>
        <p className="mt-2 text-muted">{d.successText}</p>
        <div className="mt-6 rounded-2xl bg-navy-900 p-5 text-white">
          <p className="text-sm text-cyan-100">{d.yourCode}</p>
          <p className="mt-1 break-all font-mono text-3xl font-bold tracking-wider">{code}</p>
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" onClick={() => navigator.clipboard.writeText(code).then(() => setCopied(true), () => {})} className="min-h-12 rounded-xl border-2 border-navy-800 px-5 font-semibold text-navy-800">
            {copied ? d.copied : d.copy}
          </button>
          <Link href={`${trackHref}?code=${encodeURIComponent(code)}`} className="inline-flex min-h-12 items-center rounded-xl bg-purple-600 px-5 font-semibold text-white hover:bg-purple-700">{d.trackNow}</Link>
          <a href={`${whatsapp}?text=${encodeURIComponent(code)}`} target="_blank" rel="noopener" className="inline-flex min-h-12 items-center rounded-xl bg-[#25D366] px-5 font-semibold text-white">{d.whatsappNote}</a>
        </div>
        <button type="button" onClick={() => { setCode(""); setCopied(false); setF({ name: "", phone: "", email: "", service: "", message: "", website: "" }); }} className="mt-6 text-sm font-semibold text-purple-600 underline">{d.another}</button>
      </div>
    );

  const input = (k: keyof Errors) => `mt-1 block w-full min-h-12 rounded-xl border-2 bg-white px-4 text-base text-navy-800 outline-none focus:border-purple-600 ${errors[k] ? "border-red-600" : "border-slate-300"}`;
  return (
    <form onSubmit={submit} noValidate className="space-y-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block font-semibold text-navy-800">{d.name}<input required autoComplete="name" value={f.name} onChange={set("name")} className={input("name")} aria-invalid={!!errors.name} /></label>
        <label className="block font-semibold text-navy-800">{d.phone}<input required type="tel" autoComplete="tel" inputMode="tel" value={f.phone} onChange={set("phone")} placeholder="98XXXXXXXX" className={input("phone")} aria-invalid={!!errors.phone} /></label>
      </div>
      <label className="block font-semibold text-navy-800">{d.email}<input type="email" autoComplete="email" value={f.email} onChange={set("email")} className={input("email")} aria-invalid={!!errors.email} /></label>
      <label className="block font-semibold text-navy-800">{d.service}
        <select required value={f.service} onChange={set("service")} className={input("service")} aria-invalid={!!errors.service}>
          <option value="">{d.choose}</option>
          {services.map((s) => <option key={s.slug} value={s.slug}>{s.label}</option>)}
          <option value="other">{d.other}</option>
        </select>
      </label>
      <label className="block font-semibold text-navy-800">{d.message}
        <textarea rows={4} maxLength={2000} value={f.message} onChange={set("message")} className={`${input("message")} py-3`} aria-describedby="msg-hint" />
        <span id="msg-hint" className="mt-1 block text-sm font-normal text-muted">{d.messageHint}</span>
      </label>
      {/* Honeypot for bots; hidden from people and screen readers. */}
      <input tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.website} onChange={set("website")} name="website" className="absolute -left-[9999px] h-px w-px opacity-0" />
      {msg && <p className="rounded-xl bg-magenta-100 p-4 text-navy-800" role="alert">{msg}</p>}
      <button disabled={busy} className="min-h-14 w-full rounded-2xl bg-purple-600 px-8 text-lg font-semibold text-white hover:bg-purple-700 disabled:opacity-60 sm:w-auto">{busy ? d.sending : d.submit}</button>
    </form>
  );
}
