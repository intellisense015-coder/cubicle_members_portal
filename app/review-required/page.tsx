"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { demoMode } from "@/lib/config";
import { getUserError, reportClientError } from "@/lib/user-errors";
import { submitDemoMemberReview } from "@/lib/admin-mock-service";

export default function ReviewRequiredPage() {
  const [rating, setRating] = useState(5);
  const [category, setCategory] = useState("Workspace experience");
  const [title, setTitle] = useState("");
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (title.trim().length < 3) {
      setError("Please add a short title for your review.");
      return;
    }
    if (feedback.trim().length < 10) {
      setError("Please enter at least 10 characters of feedback.");
      return;
    }

    setLoading(true);
    try {
      if (demoMode) {
        await submitDemoMemberReview({ rating, title: title.trim(), body: feedback.trim(), category });
      } else {
        const { error: submitError } = await createClient().rpc("submit_member_portal_review", {
          p_rating: rating,
          p_feedback: `[${category}] ${title.trim()}\n\n${feedback.trim()}`,
          p_period_start: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10),
        });
        if (submitError) throw submitError;
      }
      setSubmitted(true);
    } catch (submitError) {
      reportClientError("review-submit", submitError);
      setError(getUserError(submitError, "We could not submit your review. Please try again."));
    } finally {
      setLoading(false);
    }
  }

  async function signOut() {
    if (!demoMode) await createClient().auth.signOut();
    window.location.replace("/login");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--background)] px-4 py-10">
      <section className="w-full max-w-xl rounded-[30px] border border-line bg-[var(--surface-solid)] p-7 shadow-float sm:p-10">
        {!submitted ? (
          <>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-forest">Member access</p>
            <h1 className="display mt-3 text-3xl font-extrabold text-ink">Monthly review required</h1>
            <p className="mt-3 text-sm leading-6 text-muted">Please share your experience with The Cubicle. The team will review it and reopen your member portal.</p>
            <form onSubmit={submit} className="mt-7 space-y-5">
              <fieldset>
                <legend className="text-sm font-bold text-ink">Your rating</legend>
                <div className="mt-3 flex flex-wrap gap-2">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button key={value} type="button" onClick={() => setRating(value)} className={`rounded-full px-4 py-2 text-sm font-bold ${rating === value ? "bg-forest text-white" : "bg-sage-pale text-forest"}`} aria-pressed={rating === value}>
                      {value} / 5
                    </button>
                  ))}
                </div>
              </fieldset>
              <label className="block text-sm font-bold text-ink">
                What is this about?
                <select value={category} onChange={(event) => setCategory(event.target.value)} className="mt-2 min-h-12 w-full rounded-2xl border border-line bg-[var(--surface-muted)] px-4 text-sm font-normal text-ink outline-none focus:border-forest">
                  <option>Workspace experience</option>
                  <option>Meeting rooms</option>
                  <option>Community</option>
                  <option>Support team</option>
                  <option>Billing</option>
                </select>
              </label>
              <label className="block text-sm font-bold text-ink">
                Review title
                <input value={title} onChange={(event) => setTitle(event.target.value)} className="mt-2 min-h-12 w-full rounded-2xl border border-line bg-[var(--surface-muted)] px-4 text-sm font-normal text-ink outline-none focus:border-forest" placeholder="Give your review a title" maxLength={120} />
              </label>
              <label className="block text-sm font-bold text-ink">
                Feedback
                <textarea value={feedback} onChange={(event) => setFeedback(event.target.value)} className="mt-2 min-h-32 w-full rounded-2xl border border-line bg-[var(--surface-muted)] px-4 py-3 font-normal text-ink outline-none focus:border-forest" placeholder="Tell us how your workspace experience has been this month." maxLength={5000} />
              </label>
              {error ? <p role="alert" className="rounded-2xl bg-red/10 px-4 py-3 text-sm font-semibold text-red">{error}</p> : null}
              <button type="submit" disabled={loading} className="w-full rounded-2xl bg-forest px-4 py-3 text-sm font-bold text-white disabled:opacity-60">{loading ? "Submitting…" : "Submit review"}</button>
            </form>
          </>
        ) : (
          <>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-forest">Review submitted</p>
            <h1 className="display mt-3 text-3xl font-extrabold text-ink">Thank you for your feedback</h1>
            <p className="mt-3 text-sm leading-6 text-muted">Your review has been sent to the admin team. Your portal will reopen once the review is approved.</p>
          </>
        )}
        <button type="button" onClick={signOut} className="mt-6 text-sm font-bold text-muted hover:text-ink">Sign out</button>
      </section>
    </main>
  );
}
