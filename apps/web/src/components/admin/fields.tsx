export const fieldCls = "mt-1 block w-full min-h-11 rounded-xl border-2 border-slate-300 bg-white px-3 text-base font-normal text-navy-800 outline-none focus:border-purple-600 aria-[invalid=true]:border-red-600";

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm font-semibold text-navy-800">
      {label}
      {children}
      {hint && <span className="mt-1 block text-xs font-normal text-muted">{hint}</span>}
    </label>
  );
}

export type ServiceOption = { slug: string; name: string; published: boolean };

export function ServiceSelect({ services, ...p }: { services: ServiceOption[] } & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select {...p} className={fieldCls}>
      <option value="">Choose a service</option>
      {services.map((s) => <option key={s.slug} value={s.slug}>{s.name}{s.published ? "" : " (not on website)"}</option>)}
      <option value="other">Other service</option>
    </select>
  );
}

/** Turns an API 400 body into a set of invalid field names. */
export async function apiErrors(res: Response) {
  const b = (await res.json().catch(() => ({}))) as { fields?: { path: string; message: string }[]; error?: string };
  return { fields: new Set((b.fields ?? []).map((f) => f.path)), error: b.error ?? "error", detail: b.fields?.map((f) => `${f.path}: ${f.message}`).join("; ") };
}

export const toDateInput = (s: number | null) => (s ? new Date(s * 1000).toISOString().slice(0, 10) : "");
