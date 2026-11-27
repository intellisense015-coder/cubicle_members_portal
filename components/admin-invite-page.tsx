"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { Check, LockKeyhole, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui";
import { acceptDemoAdminInvite, getDemoAdminInvite, type DemoAdminInvite } from "@/lib/admin-invitations";
import { toast } from "@/lib/toast";
import { createClient } from "@/lib/supabase/client";
import { demoMode } from "@/lib/config";

export default function AdminInvitePage() {
  const [invite, setInvite] = useState<DemoAdminInvite | null>(null);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (demoMode) { setInvite(getDemoAdminInvite()); return; }
    void createClient().auth.getUser().then(({ data }) => {
      if (!data.user) return;
      setInvite({ id: data.user.id, full_name: String(data.user.user_metadata?.full_name ?? "Administrator"), email: data.user.email ?? "", access: {} as DemoAdminInvite["access"], permissions: {} as DemoAdminInvite["permissions"], status: "pending", created_at: new Date().toISOString(), expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), password_set_at: null });
    });
  }, []);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (!invite || new Date(invite.expires_at).getTime() < Date.now()) return setError("This invitation has expired. Ask the workspace administrator to send a new one.");
    if (password.length < 8) return setError("Use at least eight characters for your password.");
    if (password !== confirmPassword) return setError("Passwords do not match.");
    if (demoMode) {
      if (!acceptDemoAdminInvite()) return setError("This invitation is no longer available.");
    } else {
      void createClient().auth.updateUser({ password }).then(async ({ error: updateError }) => {
        if (updateError) { setError("This invitation is no longer available."); return; }
        await createClient().auth.signOut();
        toast.success("Password set. Continue to sign in.");
        window.location.replace("/admin/login");
      });
      return;
    }
    toast.success("Password set. Continue to sign in.");
    window.location.replace("/admin/login");
  };

  if (!invite) return <main className="flex min-h-screen items-center justify-center bg-dark-forest p-4"><section className="glass-surface w-full max-w-lg rounded-[28px] p-8 text-center"><h1 className="display text-3xl font-bold text-ink">Invitation unavailable</h1><p className="mt-3 text-sm leading-6 text-muted">This secure onboarding session is missing or has expired.</p><Link href="/admin/login" className="mt-6 inline-flex text-sm font-bold text-forest">Go to admin login</Link></section></main>;

  return <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#123f36] p-4"><div className="absolute inset-0 bg-cover bg-center opacity-60" style={{ backgroundImage: "url('/the-cubicle-login.png')" }} /><section className="relative w-full max-w-lg rounded-[30px] border border-white/75 bg-white/45 p-7 shadow-[0_30px_100px_rgba(0,43,34,.28)] backdrop-blur-3xl sm:p-10"><div className="mb-8"><img src="/cubicle-logo-transparent.png" alt="The Cubicle" className="h-auto w-[170px] max-w-full" /><p className="mt-6 text-sm font-bold uppercase tracking-[.14em] text-forest/70">Employee invitation</p><h1 className="display mt-2 text-4xl font-bold leading-tight text-ink">Set up your access</h1><p className="mt-3 text-sm leading-6 text-ink">You have been invited as <span className="font-bold">{invite.full_name}</span>. Set a password to continue to the secure admin login.</p></div><div className="mb-5 flex items-center gap-3 rounded-2xl bg-white/70 p-4"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sage-pale text-forest"><ShieldCheck size={18} /></span><div><p className="text-sm font-bold text-ink">{invite.email}</p><p className="mt-0.5 text-xs text-muted">Invitation expires {new Date(invite.expires_at).toLocaleDateString()}</p></div></div><form className="space-y-4" onSubmit={submit}><label className="block space-y-1.5"><span className="text-xs font-bold text-ink/70">Password</span><span className="relative block"><LockKeyhole size={16} className="pointer-events-none absolute left-3.5 top-3.5 text-muted" /><input value={password} onChange={(event) => setPassword(event.target.value)} type="password" autoComplete="new-password" className="min-h-12 w-full rounded-2xl bg-white px-3.5 pl-11 text-sm text-ink" placeholder="At least 8 characters" /></span></label><label className="block space-y-1.5"><span className="text-xs font-bold text-ink/70">Confirm password</span><input value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} type="password" autoComplete="new-password" className="min-h-12 w-full rounded-2xl bg-white px-3.5 text-sm text-ink" placeholder="Re-enter your password" /></label>{error && <p role="alert" className="rounded-2xl bg-red/10 px-3.5 py-3 text-sm font-semibold text-red">{error}</p>}<Button type="submit" className="room-book-button mt-5 w-full"><Check size={16} className="mr-2" />Accept invitation</Button></form></section></main>;
}
