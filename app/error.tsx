"use client";

import { useEffect } from "react";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") {
      console.error("[portal-runtime]", error);
    }
  }, [error]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--background)] px-4 py-10">
      <section className="w-full max-w-lg rounded-[30px] border border-line bg-[var(--surface-solid)] p-8 text-center shadow-float">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-forest">Member portal</p>
        <h1 className="display mt-3 text-3xl font-extrabold text-ink">Something went wrong</h1>
        <p className="mt-3 text-sm leading-6 text-muted">We couldn&apos;t load this page. Please try again.</p>
        <button type="button" onClick={() => reset()} className="mt-7 rounded-2xl bg-forest px-5 py-3 text-sm font-bold text-white">
          Try again
        </button>
      </section>
    </main>
  );
}
