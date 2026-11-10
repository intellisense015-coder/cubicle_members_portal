"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, LockKeyhole } from "lucide-react";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui";

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [done, setDone] = useState(false);
  const submit = (event: React.FormEvent) => { event.preventDefault(); if (password.length < 8 || password !== confirmation) { toast.error(password.length < 8 ? "Use at least 8 characters." : "Passwords do not match."); return; } setDone(true); toast.success("Demo password updated"); };
  return <main className="flex min-h-screen items-center justify-center bg-canvas p-6"><section className="w-full max-w-md rounded-[28px] border border-white/75 bg-white/70 p-7 shadow-float backdrop-blur-xl sm:p-10"><Link href="/login" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-forest"><ArrowLeft size={16} /> Back to sign in</Link><h1 className="display mt-8 text-[32px] font-bold text-ink">Choose a new password</h1><p className="mt-2 text-sm leading-6 text-muted">Create a new password for this frontend demo.</p>{done ? <div className="mt-8 rounded-2xl bg-sage-pale p-4 text-sm leading-6 text-ink">Your demo password has been updated. You can now sign in again.</div> : <form onSubmit={submit} className="mt-8 space-y-5"><label className="block space-y-2"><span className="text-sm font-semibold text-ink">New password</span><span className="relative block"><LockKeyhole size={17} className="absolute left-3.5 top-3.5 text-muted" /><input required minLength={8} type="password" value={password} onChange={(event) => setPassword(event.target.value)} className="min-h-12 w-full rounded-2xl border border-line bg-white pl-11 pr-3.5 text-sm" /></span></label><label className="block space-y-2"><span className="text-sm font-semibold text-ink">Confirm password</span><input required minLength={8} type="password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} className="min-h-12 w-full rounded-2xl border border-line bg-white px-3.5 text-sm" /></label><Button type="submit" className="min-h-12 w-full">Update demo password</Button></form>}</section></main>;
}
