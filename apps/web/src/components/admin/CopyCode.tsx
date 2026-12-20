"use client";
import { useState } from "react";

export function CopyCode({ code, className = "" }: { code: string; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      title="Copy tracking code"
      onClick={() => navigator.clipboard.writeText(code).then(() => { setDone(true); setTimeout(() => setDone(false), 1500); }, () => {})}
      className={`min-h-9 rounded-lg border border-slate-300 px-2.5 text-xs font-semibold text-navy-800 hover:border-purple-600 ${className}`}
    >
      {done ? "Copied" : "Copy"}
    </button>
  );
}
