"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Mail } from "lucide-react";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("ahmed@thecubicle.pk");
  const [sent, setSent] = useState(false);
  const submit = async (event: React.FormEvent) => { event.preventDefault(); if (!email.includes("@")) return; const response = await fetch("/api/auth/reset-request", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email }) }); if (!response.ok) { toast.error("Please try again later."); return; } setSent(true); toast.success("Check your email for the next steps"); };
  return <main className="flex min-h-screen items-center justify-center bg-canvas p-6"><section className="w-full max-w-md rounded-[28px] border border-white/75 bg-white/70 p-7 shadow-float backdrop-blur-xl sm:p-10"><Link href="/login" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-forest"><ArrowLeft size={16} /> Back to sign in</Link><h1 className="display mt-8 text-[32px] font-bold text-ink">Reset your password</h1><p className="mt-2 text-sm leading-6 text-muted">Enter your member email and we’ll send the next steps if an account matches.</p>{sent ? <div className="mt-8 rounded-2xl bg-sage-pale p-4 text-sm leading-6 text-ink">If an account matches that email, reset instructions will be sent shortly.</div> : <form onSubmit={submit} className="mt-8 space-y-5"><label className="block space-y-2"><span className="text-sm font-semibold text-ink">Email address</span><span className="relative block"><Mail size={17} className="absolute left-3.5 top-3.5 text-muted" /><input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="min-h-12 w-full rounded-2xl border border-line bg-white pl-11 pr-3.5 text-sm" /></span></label><Button type="submit" className="min-h-12 w-full">Send reset instructions</Button></form>}</section></main>;
}
