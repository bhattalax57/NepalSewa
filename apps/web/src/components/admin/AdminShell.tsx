import Link from "next/link";
import { Logo } from "@/components/Logo";
import { LogoutButton } from "./LogoutButton";

export function AdminShell({ name, role, children }: { name: string; role: string; children: React.ReactNode }) {
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-4 px-4 py-3 sm:px-6">
          <Link href="/admin" aria-label="Admin dashboard"><Logo size={44} /></Link>
          <nav className="flex gap-1" aria-label="Admin">
            <Link href="/admin" className="rounded-lg px-3 py-2 font-medium text-navy-800 hover:bg-purple-100">Orders</Link>
            <Link href="/admin/orders/new" className="rounded-lg bg-purple-600 px-3 py-2 font-medium text-white hover:bg-purple-700">+ New order</Link>
          </nav>
          <div className="ml-auto flex items-center gap-3 text-sm">
            <span className="text-muted">{name} · {role.replace("_", " ")}</span>
            <LogoutButton />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">{children}</main>
    </>
  );
}
