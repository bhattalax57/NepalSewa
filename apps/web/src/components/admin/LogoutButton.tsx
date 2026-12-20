"use client";
import { useRouter } from "next/navigation";
export function LogoutButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      className="min-h-10 rounded-lg border border-slate-300 px-3 font-medium text-navy-800 hover:border-purple-600"
      onClick={async () => {
        await fetch("/api/admin/logout", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" }).catch(() => {});
        router.replace("/admin/login");
        router.refresh();
      }}
    >
      Sign out
    </button>
  );
}
