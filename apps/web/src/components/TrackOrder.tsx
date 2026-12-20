"use client";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

type State = { kind: "idle" | "loading" } | { kind: "error"; msg: string } | { kind: "ok"; data: Result };
import { STATUS_LABELS, isStopped, normaliseTrackingCode, timeline, type OrderStatus } from "@/lib/orders";
import type { Dictionary } from "@/lib/i18n-types";

type Result = {
  trackingCode: string;
  service: { en: string; ne: string | null };
  status: OrderStatus;
  publicRemark: string | null;
  estimatedCompletionAt: number | null;
  createdAt: number;
  updatedAt: number;
  history: { status: OrderStatus; remark: string | null; at: number }[];
};

async function fetchTrack(raw: string, d: Dictionary["track"]): Promise<State> {
  const c = normaliseTrackingCode(raw);
  try {
    const res = await fetch(`/api/track?code=${encodeURIComponent(c)}`, { cache: "no-store" });
    if (res.ok) {
      history.replaceState(null, "", `?code=${encodeURIComponent(c)}`);
      return { kind: "ok", data: (await res.json()) as Result };
    }
    return { kind: "error", msg: res.status === 404 ? d.notFound : res.status === 400 ? d.invalid : res.status === 429 ? d.rate : d.error };
  } catch {
    return { kind: "error", msg: d.error };
  }
}

export function TrackOrder({ d, lang, whatsapp }: { d: Dictionary["track"]; lang: "en" | "ne"; whatsapp: string }) {
  const initial = useSearchParams().get("code") ?? "";
  const [code, setCode] = useState(initial);
  const [state, setState] = useState<State>({ kind: initial ? "loading" : "idle" });
  const locale = lang === "ne" ? "ne-NP" : "en-GB";
  const when = (s: number, opts: Intl.DateTimeFormatOptions = { dateStyle: "medium", timeStyle: "short" }, tz = "Asia/Kathmandu") =>
    new Date(s * 1000).toLocaleString(locale, { ...opts, timeZone: tz });
  const label = (s: OrderStatus) => STATUS_LABELS[s][lang];

  const lookup = useCallback(async (raw: string) => setState(await fetchTrack(raw, d)), [d]);

  // Opened from a link with ?code=…: look it up once on load.
  useEffect(() => {
    if (!initial) return;
    let live = true;
    void fetchTrack(initial, d).then((s) => live && setState(s));
    return () => {
      live = false;
    };
  }, [initial, d]);

  return (
    <div>
      <form
        className="flex flex-col gap-3 sm:flex-row"
        onSubmit={(e) => {
          e.preventDefault();
          if (!code.trim()) return;
          setState({ kind: "loading" });
          void lookup(code);
        }}
      >
        <label htmlFor="tracking-code" className="sr-only">{d.label}</label>
        <input
          id="tracking-code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="NOS-2026-XXXXXXXX"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={40}
          required
          className="min-h-14 flex-1 rounded-2xl border-2 border-slate-300 bg-white px-5 font-mono text-lg font-semibold tracking-wider text-navy-800 uppercase outline-none focus:border-purple-600"
        />
        <button disabled={state.kind === "loading"} className="min-h-14 rounded-2xl bg-purple-600 px-8 font-semibold text-white hover:bg-purple-700 disabled:opacity-60">
          {state.kind === "loading" ? d.checking : d.button}
        </button>
      </form>

      <div aria-live="polite" className="mt-8">
        {state.kind === "error" && <p className="rounded-2xl border border-magenta-500/40 bg-magenta-100 p-5 text-navy-800">{state.msg}</p>}
        {state.kind === "ok" && <ResultCard r={state.data} d={d} lang={lang} when={when} label={label} whatsapp={whatsapp} />}
      </div>
    </div>
  );
}

function ResultCard({ r, d, lang, when, label, whatsapp }: { r: Result; d: Dictionary["track"]; lang: "en" | "ne"; when: (s: number, o?: Intl.DateTimeFormatOptions, tz?: string) => string; label: (s: OrderStatus) => string; whatsapp: string }) {
  const steps = timeline(r.status, r.history.map((h) => h.status));
  const stopped = isStopped(r.status);
  const badge = r.status === "completed" ? "bg-emerald-600 text-white" : stopped ? "bg-red-700 text-white" : r.status === "documents_required" || r.status === "on_hold" ? "bg-magenta-500 text-white" : "bg-cyan-400 text-navy-900";
  const facts = [
    [d.service, (lang === "ne" && r.service.ne) || r.service.en],
    [d.ordered, when(r.createdAt, { dateStyle: "medium" })],
    [d.updated, when(r.updatedAt)],
    ...(r.estimatedCompletionAt && r.status !== "completed" && !stopped ? [[d.estimated, when(r.estimatedCompletionAt, { dateStyle: "long" }, "UTC")]] : []),
  ];
  return (
    <article className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      <header className="flex flex-wrap items-center justify-between gap-4 bg-navy-900 px-6 py-5 text-white">
        <div>
          <p className="text-sm text-cyan-100">{d.label}</p>
          <p className="font-mono text-2xl font-bold tracking-wider">{r.trackingCode}</p>
        </div>
        <div className="sm:text-right">
          <p className="text-sm text-cyan-100">{d.status}</p>
          <span className={`mt-1 inline-block rounded-full px-4 py-1.5 font-semibold ${badge}`}>{label(r.status)}</span>
        </div>
      </header>

      <div className="space-y-8 p-6">
        {r.status === "completed" && <p className="rounded-2xl bg-emerald-50 p-4 font-medium text-emerald-900">{d.completed}</p>}
        {stopped && <p className="rounded-2xl bg-red-50 p-4 font-medium text-red-900">{d.stopped}</p>}

        <dl className="grid gap-4 sm:grid-cols-2">
          {facts.map(([k, v]) => (
            <div key={k} className="rounded-2xl bg-slate-50 p-4">
              <dt className="text-sm text-muted">{k}</dt>
              <dd className="mt-1 font-semibold text-navy-800">{v}</dd>
            </div>
          ))}
        </dl>

        {r.publicRemark && (
          <div className="rounded-2xl border-l-4 border-purple-600 bg-purple-100 p-5">
            <p className="text-sm font-semibold text-purple-700">{d.remark}</p>
            <p className="mt-1 whitespace-pre-line text-navy-800">{r.publicRemark}</p>
          </div>
        )}

        <section>
          <h2 className="font-display text-lg font-semibold text-navy-800">{d.progress}</h2>
          <ol className="mt-4 grid gap-3 sm:grid-cols-5">
            {steps.map((s, i) => (
              <li key={s.step} className="flex items-center gap-3 sm:flex-col sm:items-start sm:gap-2">
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                    s.state === "done" ? "bg-purple-600 text-white" : s.state === "current" ? "bg-cyan-400 text-navy-900 ring-4 ring-cyan-100" : s.state === "paused" ? "bg-magenta-500 text-white ring-4 ring-magenta-100" : "bg-slate-200 text-slate-500"
                  }`}
                  aria-hidden="true"
                >
                  {s.state === "done" ? "✓" : i + 1}
                </span>
                <span className={`text-sm ${s.state === "todo" ? "text-muted" : "font-semibold text-navy-800"}`}>
                  {label(s.step)}
                  {s.state === "paused" && <span className="block text-xs font-semibold text-magenta-600">{d.paused}: {label(r.status)}</span>}
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section>
          <h2 className="font-display text-lg font-semibold text-navy-800">{d.history}</h2>
          <ol className="mt-4 space-y-0 border-l-2 border-purple-100 pl-5">
            {[...r.history].reverse().map((h, i) => (
              <li key={i} className="relative pb-5 last:pb-0">
                <span className="absolute -left-[27px] top-1.5 h-3 w-3 rounded-full bg-purple-600" aria-hidden="true" />
                <p className="font-semibold text-navy-800">{label(h.status)}</p>
                <p className="text-sm text-muted">{when(h.at)}</p>
                {h.remark && <p className="mt-1 whitespace-pre-line text-sm text-navy-800">{h.remark}</p>}
              </li>
            ))}
          </ol>
        </section>

        <a href={`${whatsapp}?text=${encodeURIComponent(`${r.trackingCode}`)}`} target="_blank" rel="noopener" className="inline-flex min-h-12 items-center rounded-xl bg-[#25D366] px-5 font-semibold text-white hover:bg-[#1da851]">
          {d.help}
        </a>
      </div>
    </article>
  );
}
