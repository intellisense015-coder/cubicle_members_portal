"use client";

import { useState } from "react";
import { LockKeyhole, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui";

export default function AdminPinPage() {
  const [pin, setPin] = useState("");
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await fetch("/api/admin/pin", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ pin, remember }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "PIN verification failed.");
      window.location.replace("/admin/dashboard");
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "PIN verification failed.");
      setLoading(false);
    }
  };
  return <main className="flex min-h-screen items-center justify-center bg-[#123f36] p-4 sm:p-6"><section className="w-full max-w-[520px] rounded-[30px] border border-white/70 bg-white/35 p-8 shadow-[0_30px_100px_rgba(0,43,34,.28)] backdrop-blur-3xl sm:p-12"><div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-forest text-white"><ShieldCheck size={27} /></div><p className="mt-8 text-xs font-bold uppercase tracking-[.18em] text-forest">Admin verification</p><h1 className="display mt-3 text-4xl font-bold leading-tight text-ink">Enter your PIN</h1><p className="mt-3 text-sm leading-6 text-ink/80">A second verification step protects member records, billing, and access controls.</p><form className="mt-7 space-y-5" onSubmit={submit}><label className="block space-y-2"><span className="text-sm font-semibold text-ink">Six-digit admin PIN</span><span className="relative block"><LockKeyhole size={17} className="pointer-events-none absolute left-3.5 top-3.5 text-muted" /><input aria-label="Admin PIN" inputMode="numeric" autoComplete="one-time-code" maxLength={6} pattern="[0-9]{6}" value={pin} onChange={(event) => setPin(event.target.value.replace(/\D/g, "").slice(0, 6))} className="min-h-12 w-full rounded-2xl border border-line bg-white px-3.5 pl-11 text-lg tracking-[.35em] text-ink" placeholder="••••••" /></span></label>{error && <p role="alert" className="rounded-2xl bg-red/10 px-3.5 py-3 text-sm font-semibold text-red">{error}</p>}<label className="flex min-h-10 items-center gap-2 text-sm font-semibold text-ink"><input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} className="h-4 w-4 accent-forest" />Keep me verified on this device</label><Button type="submit" className="min-h-12 w-full" disabled={loading || pin.length !== 6}>{loading ? "Verifying…" : "Continue to admin panel"}</Button></form></section></main>;
}
