"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

const MESSAGES: Record<number, string> = {
  401: "Email or password is incorrect.",
  423: "Too many wrong attempts. This account is locked for 15 minutes.",
  429: "Too many sign-in attempts from this connection. Try again in 15 minutes.",
};

export function LoginForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  return (
    <form
      className="mt-6 space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        setBusy(true);
        setMsg("");
        try {
          const res = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: fd.get("email"), password: fd.get("password") }) });
          if (res.ok) {
            router.replace("/admin");
            router.refresh();
            return;
          }
          setMsg(MESSAGES[res.status] ?? "Could not sign in. Please try again.");
        } catch {
          setMsg("Could not sign in. Please try again.");
        }
        setBusy(false);
      }}
    >
      <label className="block font-semibold text-navy-800">Email<input name="email" type="email" required autoComplete="username" className="mt-1 block min-h-12 w-full rounded-xl border-2 border-slate-300 px-4 text-base outline-none focus:border-purple-600" /></label>
      <label className="block font-semibold text-navy-800">Password<input name="password" type="password" required autoComplete="current-password" className="mt-1 block min-h-12 w-full rounded-xl border-2 border-slate-300 px-4 text-base outline-none focus:border-purple-600" /></label>
      {msg && <p role="alert" className="rounded-xl bg-magenta-100 p-3 text-navy-800">{msg}</p>}
      <button disabled={busy} className="min-h-12 w-full rounded-xl bg-purple-600 font-semibold text-white hover:bg-purple-700 disabled:opacity-60">{busy ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}
