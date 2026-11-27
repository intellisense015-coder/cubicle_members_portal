"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, LockKeyhole } from "lucide-react";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import { demoMode } from "@/lib/config";

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [done, setDone] = useState(false);
  const submit = async (event: React.FormEvent) => { event.preventDefault(); if (password.length < 8 || password.length > 1024 || password !== confirmation) { toast.error(password.length < 8 ? "Use at least 8 characters." : "Passwords do not match."); return; } if (!demoMode) { const { error } = await createClient().auth.updateUser({ password }); if (error) { toast.error("We could not update your password. Please request a new link."); return; } await createClient().auth.signOut(); } setDone(true); toast.success("Password updated"); };
  return <main className="flex min-h-screen items-center justify-center bg-canvas p-6"><section className="w-full max-w-md rounded-[28px] border border-white/75 bg-white/70 p-7 shadow-float backdrop-blur-xl sm:p-10"><Link href="/login" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-forest"><ArrowLeft size={16} /> Back to sign in</Link><h1 className="display mt-8 text-[32px] font-bold text-ink">Choose a new password</h1><p className="mt-2 text-sm leading-6 text-muted">Use a strong password you have not used elsewhere.</p>{done ? <div className="mt-8 rounded-2xl bg-sage-pale p-4 text-sm leading-6 text-ink">Your password has been updated. You can sign in again.</div> : <form onSubmit={submit} className="mt-8 space-y-5"><label className="block space-y-2"><span className="text-sm font-semibold text-ink">New password</span><span className="relative block"><LockKeyhole size={17} className="absolute left-3.5 top-3.5 text-muted" /><input required minLength={8} maxLength={1024} autoComplete="new-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} className="min-h-12 w-full rounded-2xl border border-line bg-white pl-11 pr-3.5 text-sm" /></span></label><label className="block space-y-2"><span className="text-sm font-semibold text-ink">Confirm password</span><input required minLength={8} maxLength={1024} autoComplete="new-password" type="password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} className="min-h-12 w-full rounded-2xl border border-line bg-white px-3.5 text-sm" /></label><Button type="submit" className="min-h-12 w-full">Update password</Button></form>}</section></main>;
}
