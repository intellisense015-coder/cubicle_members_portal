"use client";

import { createClient } from "@/lib/supabase/client";
import { demoMode } from "@/lib/config";

export default function MemberAccessUnavailablePage() {
  async function signOut() {
    if (!demoMode) await createClient().auth.signOut();
    window.location.replace("/login");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--background)] px-4 py-10">
      <section className="w-full max-w-xl rounded-[30px] border border-line bg-[var(--surface-solid)] p-7 text-center shadow-float sm:p-10">
        <h1 className="display text-3xl font-extrabold text-ink">Member access unavailable</h1>
        <p className="mt-3 text-sm leading-6 text-muted">Please contact The Cubicle team to activate or restore your member portal access.</p>
        <button type="button" onClick={signOut} className="mt-7 rounded-2xl bg-forest px-5 py-3 text-sm font-bold text-white">Sign out</button>
      </section>
    </main>
  );
}
