"use client";

import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, MessageSquareQuote, Plus, Star } from "lucide-react";
import { toast } from "@/lib/toast";
import { useReviews, useSubmitReview } from "@/lib/queries";
import { reviewSchema } from "@/lib/validations";
import { AppTable } from "@/components/ui/app-table";
import { TableActionMenu } from "@/components/ui/table-action-menu";
import { BookingSelectField, FieldHint } from "@/components/booking-fields";
import { Button, Card, EmptyState, Modal, PageHeader, SkeletonLoader } from "@/components/ui";
import type { Review } from "@/lib/types";
import type { z } from "zod";

const categories = [
  "Workspace experience",
  "Meeting rooms",
  "Community",
  "Support team",
  "Billing",
  "Cleanliness",
  "Amenities",
  "Internet & technology",
  "Events & community",
  "Staff & service",
  "Other",
];
const PAGE_SIZE = 5;
type ReviewFormValues = z.infer<typeof reviewSchema>;

export function ReviewsPage() {
  const { data: reviews = [], isLoading } = useReviews();
  const submit = useSubmitReview();
  const [formOpen, setFormOpen] = useState(false);
  const [selectedReview, setSelectedReview] = useState<Review | null>(null);
  const [page, setPage] = useState(1);
  const [isScrolling, setIsScrolling] = useState(false);
  const form = useForm<ReviewFormValues>({
    resolver: zodResolver(reviewSchema),
    defaultValues: { rating: 0, title: "", body: "", category: categories[0] },
    mode: "onBlur",
  });

  const pageCount = Math.max(1, Math.ceil(reviews.length / PAGE_SIZE));
  const pageItems = reviews.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  useEffect(() => {
    setPage((currentPage) => Math.min(currentPage, pageCount));
  }, [pageCount]);

  useEffect(() => {
    let settleTimer: number | undefined;
    const handleScroll = () => {
      setIsScrolling(true);
      if (settleTimer) window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(() => setIsScrolling(false), 220);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (settleTimer) window.clearTimeout(settleTimer);
    };
  }, []);

  const reset = () => {
    form.reset({ rating: 0, title: "", body: "", category: categories[0] });
  };

  const closeForm = () => {
    setFormOpen(false);
    reset();
  };

  const submitReview = form.handleSubmit(async (values) => {
    try {
      await submit.mutateAsync(values);
      toast.success("Thank you — your review has been submitted");
      closeForm();
    } catch {
      toast.error("We could not submit your review. Please try again.");
    }
  });

  return <div>
    <PageHeader title="Reviews" />
    <Button className={`booking-page-book-button${isScrolling ? " is-scrolling" : ""}`} style={{ position: "fixed", inset: "auto 24px 24px auto", zIndex: 100 }} onClick={() => setFormOpen(true)} aria-label="Submit a review" leftIcon={<Plus size={18} strokeWidth={2.5} />}><span className="sr-only">Submit a review</span></Button>

    <Card className="table-card app-table-card">
      {isLoading ? <div className="space-y-3"><SkeletonLoader className="h-16" /><SkeletonLoader className="h-16" /><SkeletonLoader className="h-16" /></div> : !reviews.length ? <EmptyState title="No reviews yet" body="Use the plus button to share your experience with The Cubicle team." /> : <><div className="portal-desktop-table"><AppTable className="min-w-[820px]"><thead><tr><th>Date</th><th>Category</th><th>Review</th><th>Rating</th><th className="text-right">Actions</th></tr></thead><tbody>{pageItems.map((review) => <ReviewRow key={review.id} review={review} onOpen={() => setSelectedReview(review)} />)}</tbody></AppTable></div><div className="portal-mobile-records">{pageItems.map((review) => <article key={review.id} className="portal-mobile-record-card"><div className="portal-mobile-record-card__top"><div className="min-w-0"><p className="portal-mobile-record-card__title">{review.title}</p><p className="portal-mobile-record-card__muted">{review.category}</p></div></div><p className="portal-mobile-record-card__muted">{review.body}</p><div className="portal-mobile-record-card__meta"><span>{formatReviewDate(review.created_at)}</span><span>·</span><span className="text-amber">{"★".repeat(Math.max(0, Math.min(5, review.rating)))}</span></div><div className="portal-mobile-record-card__actions"><TableActionMenu ariaLabel={`Actions for ${review.title}`} items={[{ label: "View review", icon: <Eye size={15} />, onSelect: () => setSelectedReview(review) }]} /></div></article>)}</div><Pagination page={page} pageCount={pageCount} onPrevious={() => setPage((currentPage) => Math.max(1, currentPage - 1))} onNext={() => setPage((currentPage) => Math.min(pageCount, currentPage + 1))} /></>}
    </Card>

    <Modal open={formOpen} title="Submit a review" onClose={closeForm} size="lg" className="glass-modal booking-modal">
      <p className="-mt-2 mb-6 text-sm leading-6 text-muted">Share what is working well and where we can make your workspace experience better.</p>
      <form onSubmit={submitReview} className="booking-modal-fields space-y-4">
        <Controller control={form.control} name="rating" render={({ field, fieldState }) => <div className="booking-field"><span className="booking-field-label">Your rating</span><div className="flex gap-1" role="radiogroup" aria-label="Review rating">{[1, 2, 3, 4, 5].map((value) => <button key={value} type="button" role="radio" aria-checked={field.value === value} aria-label={`${value} out of 5 stars`} onClick={() => field.onChange(value)} className={`rounded-xl p-1 transition hover:scale-110 ${value <= field.value ? "text-amber" : "text-muted/30"}`}><Star size={28} fill="currentColor" /></button>)}</div><FieldHint error={fieldState.error?.message} /></div>} />
        <Controller control={form.control} name="category" render={({ field, fieldState }) => <BookingSelectField label="What is this about?" value={field.value} options={categories.map((item) => ({ value: item, label: item }))} placeholder="Select a category" searchable={false} onChange={field.onChange} error={fieldState.error?.message} />} />
        <label className="booking-field"><span className="booking-field-label">Review title</span><input className="booking-text-input" data-error={form.formState.errors.title ? "true" : undefined} placeholder="Give your review a title" {...form.register("title")} /><FieldHint error={form.formState.errors.title?.message} /></label>
        <label className="booking-field"><span className="booking-field-label">Your review</span><textarea className="booking-textarea" data-error={form.formState.errors.body ? "true" : undefined} placeholder="What did you enjoy, and what could be better?" {...form.register("body")} /><FieldHint error={form.formState.errors.body?.message} /></label>
        <div className="booking-modal-actions flex justify-end gap-3 pt-2"><Button type="submit" className="review-submit-button" disabled={submit.isPending}><MessageSquareQuote size={16} className="mr-2" />{submit.isPending ? "Submitting…" : "Submit review"}</Button></div>
      </form>
    </Modal>

    <Modal open={Boolean(selectedReview)} title={selectedReview?.title ?? "Review"} onClose={() => setSelectedReview(null)} size="md" className="glass-modal booking-modal">
      {selectedReview && <div className="space-y-5"><div className="flex items-center gap-1 text-amber" aria-label={`${selectedReview.rating} out of 5 stars`}>{[1, 2, 3, 4, 5].map((value) => <Star key={value} size={16} fill={value <= selectedReview.rating ? "currentColor" : "none"} />)}</div><p className="text-sm leading-7 text-muted">{selectedReview.body}</p><p className="text-xs font-semibold text-muted">{selectedReview.category} · {formatReviewDate(selectedReview.created_at)}</p></div>}
    </Modal>
  </div>;
}

function ReviewRow({ review, onOpen }: { review: Review; onOpen: () => void }) {
  return <tr><td>{formatReviewDate(review.created_at)}</td><td>{review.category}</td><td><div className="max-w-[340px]"><p className="truncate font-bold text-ink">{review.title}</p><p className="truncate text-xs text-muted">{review.body}</p></div></td><td><span className="inline-flex items-center gap-1 font-bold text-amber" aria-label={`${review.rating} out of 5 stars`}>{review.rating} <Star size={13} fill="currentColor" /></span></td><td><div className="flex justify-end"><TableActionMenu ariaLabel={`Actions for ${review.title}`} items={[{ label: "View review", icon: <Eye size={15} />, onSelect: onOpen }]} /></div></td></tr>;
}

function Pagination({ page, pageCount, onPrevious, onNext }: { page: number; pageCount: number; onPrevious: () => void; onNext: () => void }) {
  return <div className="mt-4 flex justify-end text-xs text-muted"><div className="flex items-center gap-2"><button type="button" onClick={onPrevious} disabled={page === 1} className="flex h-9 w-9 items-center justify-center rounded-xl bg-sage-pale text-forest disabled:cursor-not-allowed disabled:opacity-40" aria-label="Previous page">‹</button><span className="min-w-16 text-center font-semibold text-ink">Page {page} of {pageCount}</span><button type="button" onClick={onNext} disabled={page === pageCount} className="flex h-9 w-9 items-center justify-center rounded-xl bg-sage-pale text-forest disabled:cursor-not-allowed disabled:opacity-40" aria-label="Next page">›</button></div></div>;
}

function formatReviewDate(value: string) {
  return new Date(value).toLocaleDateString("en-PK", { day: "2-digit", month: "short", year: "numeric" });
}
