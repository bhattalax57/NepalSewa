import type { Metadata } from "next";
import { Logo } from "@/components/Logo";
import { LoginForm } from "@/components/admin/LoginForm";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <Logo size={64} showSlogan />
        <h1 className="mt-6 font-display text-2xl font-bold text-navy-800">Staff sign in</h1>
        <LoginForm />
      </div>
    </main>
  );
}
