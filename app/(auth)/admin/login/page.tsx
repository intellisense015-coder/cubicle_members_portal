"use client";

import { useState } from "react";
import { Eye, EyeOff, LockKeyhole, Mail, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui";
import { setDemoAdminSession } from "@/lib/demo-auth";

export default function AdminLoginPage() {
  const [email, setEmail] = useState("admin@thecubicle.pk");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (!email.includes("@")) return setError("Enter a valid admin email address.");
    if (password.trim().length < 4) return setError("Enter a password with at least four characters.");
    setLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 300));
    setDemoAdminSession(remember);
    toast.success("Welcome to the admin workspace");
    window.location.replace("/admin/dashboard");
  };
  return <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#123f36] p-5"><div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(137,215,176,.25),transparent_35%),radial-gradient(circle_at_80%_80%,rgba(205,192,255,.25),transparent_35%)]" /><section className="relative w-full max-w-[480px] rounded-[30px] border border-white/70 bg-white/55 p-7 shadow-float backdrop-blur-3xl sm:p-10"><div className="mb-8"><div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-forest text-white"><ShieldCheck size={22} /></div><p className="mt-6 text-sm font-semibold text-forest">The Cubicle</p><h1 className="display mt-2 text-[36px] font-bold leading-tight text-ink">Admin workspace</h1><p className="mt-3 text-sm leading-6 text-muted">Development-only access for workspace operations.</p></div><form className="space-y-5" onSubmit={submit} noValidate><label className="block space-y-2"><span className="text-sm font-semibold text-ink">Admin email</span><span className="relative block"><Mail size={17} className="pointer-events-none absolute left-3.5 top-3.5 text-muted" /><input value={email} onChange={(event) => setEmail(event.target.value)} type="email" autoComplete="email" className="min-h-12 w-full rounded-2xl border border-line bg-white px-3.5 pl-11 text-sm text-ink" /></span></label><label className="block space-y-2"><span className="text-sm font-semibold text-ink">Password</span><span className="relative block"><LockKeyhole size={17} className="pointer-events-none absolute left-3.5 top-3.5 text-muted" /><input value={password} onChange={(event) => setPassword(event.target.value)} type={showPassword ? "text" : "password"} autoComplete="current-password" className="min-h-12 w-full rounded-2xl border border-line bg-white px-3.5 pl-11 pr-12 text-sm text-ink" placeholder="Enter your password" /><button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute right-2 top-1 flex h-10 w-10 items-center justify-center rounded-xl text-muted" aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></span></label>{error && <p role="alert" className="rounded-2xl bg-red/10 px-3.5 py-3 text-sm font-semibold text-red">{error}</p>}<label className="flex min-h-11 items-center gap-2 text-sm font-semibold text-ink"><input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} className="h-4 w-4 accent-forest" />Remember me</label><Button className="min-h-12 w-full" disabled={loading}>{loading ? "Signing in…" : "Sign in to admin workspace"}</Button></form><div className="mt-6 rounded-2xl border border-white/75 bg-white/70 px-4 py-3 text-xs leading-5 text-muted">Mock admin authentication is active until the real authentication service is connected.</div></section></main>;
}
