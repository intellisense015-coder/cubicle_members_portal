"use client";

import { useState } from "react";
import { Check, Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui";
import { setDemoAdminSession } from "@/lib/demo-auth";
import { getDemoAdminInvite } from "@/lib/admin-invitations";
import { demoMode } from "@/lib/config";
import { getUserError, reportClientError } from "@/lib/user-errors";

export default function AdminLoginPage() {
  const [email, setEmail] = useState(() => getDemoAdminInvite()?.email ?? "admin@thecubicle.pk");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (!email.includes("@")) return setError("Enter a valid admin email address.");
    if (password.length < 8) return setError("Enter a valid password to continue.");
    setLoading(true);
    try {
      if (demoMode) {
        await new Promise((resolve) => setTimeout(resolve, 250));
        const demoAdminEmail = (getDemoAdminInvite()?.email ?? "admin@thecubicle.pk").trim().toLowerCase();
        if (email.trim().toLowerCase() !== demoAdminEmail) throw new Error("This email is not enabled for the admin workspace.");
        setDemoAdminSession(remember);
      } else {
        const response = await fetch("/api/auth/admin-login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, password }) });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error ?? "We couldn't sign you in. Please try again.");
      }
      toast.success("Welcome to the admin workspace");
      window.location.replace("/admin/pin");
    } catch (submitError) {
      reportClientError("admin-login", submitError);
      setError(getUserError(submitError, "We couldn't sign you in. Please try again."));
      setLoading(false);
    }
  };

  return <main className="relative min-h-screen overflow-hidden bg-[#123f36]"><div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: "url('/the-cubicle-login.png')" }} /><div className="absolute inset-0 bg-[#123f36]/30" /><div className="relative flex min-h-screen items-center justify-end p-4 sm:p-6 lg:p-8"><section className="w-full max-w-[560px] rounded-[30px] border border-white/75 bg-white/35 p-7 shadow-[0_30px_100px_rgba(0,43,34,.28)] backdrop-blur-3xl sm:p-10 lg:w-[38vw] lg:max-w-[720px] lg:p-12"><div className="mb-8"><img src="/cubicle-logo-transparent.png" alt="The Cubicle" className="h-auto w-[190px] max-w-full" /><h1 className="display mt-1 text-[42px] font-bold leading-tight text-ink sm:text-[48px]">Admin workspace</h1><p className="mt-3 max-w-md text-[15px] font-semibold leading-7 text-ink">Sign in to manage members, bookings, rooms, and workspace operations.</p></div><form className="space-y-5" onSubmit={submit} noValidate><label className="block space-y-2"><span className="text-sm font-semibold text-ink">Admin email</span><span className="relative block"><Mail size={17} className="pointer-events-none absolute left-3.5 top-3.5 text-muted" /><input aria-label="Admin email" value={email} onChange={(event) => setEmail(event.target.value)} type="email" autoComplete="email" className="min-h-12 w-full rounded-2xl border border-line bg-white px-3.5 pl-11 text-sm text-ink" /></span></label><label className="block space-y-2"><span className="text-sm font-semibold text-ink">Password</span><span className="relative block"><LockKeyhole size={17} className="pointer-events-none absolute left-3.5 top-3.5 text-muted" /><input aria-label="Password" value={password} onChange={(event) => setPassword(event.target.value)} type={showPassword ? "text" : "password"} autoComplete="current-password" className="min-h-12 w-full rounded-2xl border border-line bg-white px-3.5 pl-11 pr-12 text-sm text-ink" placeholder="Enter your password" /><button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute right-2 top-1 flex h-10 w-10 items-center justify-center rounded-xl text-muted" aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></span></label>{error && <p role="alert" className="rounded-2xl bg-red/10 px-3.5 py-3 text-sm font-semibold text-red">{error}</p>}<label className="flex min-h-11 items-center gap-2 text-sm font-semibold text-ink"><input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} className="h-4 w-4 accent-forest" />Remember me</label><Button type="submit" className="min-h-12 w-full" disabled={loading}>{loading ? "Signing in…" : "Sign in to admin workspace"}</Button></form>{demoMode && <div className="mt-6 flex items-start gap-2 rounded-2xl border border-white/75 bg-white/70 px-4 py-3 text-xs leading-5 text-muted"><Check size={15} className="mt-0.5 shrink-0 text-forest" />Mock admin authentication is active until the real authentication service is connected.</div>}</section></div></main>;
}
