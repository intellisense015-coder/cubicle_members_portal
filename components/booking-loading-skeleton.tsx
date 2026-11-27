function Block({ className }: { className: string }) {
  return <div className={`skeleton-shimmer ${className}`} aria-hidden="true" />;
}

export function BookingsTableSkeleton() {
  return (
    <section className="booking-loading-card table-card app-table-card" aria-label="Loading bookings" aria-busy="true">
      <div className="booking-skeleton-card-heading">
        <div className="space-y-2">
          <Block className="h-7 w-48" />
          <Block className="h-4 w-72 max-w-full" />
        </div>
        <div className="booking-skeleton-tabs">
          <Block className="h-10 w-28" />
          <Block className="h-10 w-24" />
        </div>
      </div>

      <div className="booking-skeleton-table">
        <div className="booking-skeleton-row booking-skeleton-header">
          {["w-16", "w-14", "w-14", "w-16", "w-14", "w-14"].map((width, index) => <Block key={index} className={`h-3 ${width}`} />)}
        </div>
        {[0, 1, 2].map((row) => (
          <div className="booking-skeleton-row" key={row}>
            <div className="space-y-2"><Block className="h-4 w-32" /><Block className="h-3 w-20" /></div>
            <Block className="h-4 w-24" />
            <Block className="h-4 w-28" />
            <Block className="h-4 w-32" />
            <Block className="h-7 w-20 rounded-full" />
            <Block className="h-9 w-10 rounded-xl" />
          </div>
        ))}
      </div>
    </section>
  );
}

export function BookingsPageSkeleton() {
  return (
    <div className="booking-page-skeleton" aria-label="Loading workspace" aria-busy="true">
      <div className="booking-skeleton-page-heading">
        <Block className="h-11 w-56 max-w-full" />
        <Block className="h-11 w-36 rounded-xl" />
      </div>
      <BookingsTableSkeleton />
    </div>
  );
}
