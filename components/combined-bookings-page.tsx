"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Plus, X } from "lucide-react";
import { toast } from "@/lib/toast";
import { bookingSchema } from "@/lib/validations";
import { formatDate, todayIso } from "@/lib/utils";
import { getUserError, reportClientError } from "@/lib/user-errors";
import { useBookings, useCancelBooking, useCreateBooking, useRooms } from "@/lib/queries";
import type { Booking } from "@/lib/types";
import { Button, Modal, PageHeader, StatusBadge } from "@/components/ui";
import { DataTable } from "@/components/ui/table";
import { TableActionMenu } from "@/components/ui/table-action-menu";
import { BookingAvailabilityCard, BookingSelectField, isBookingRangeAvailable } from "@/components/booking-fields";
import { BookingsTableSkeleton } from "@/components/booking-loading-skeleton";

type BookingForm = {
  roomId: string;
  date: string;
  startTime: string;
  endTime: string;
  purpose: string;
  notes?: string;
};

const initialValues: BookingForm = {
  roomId: "",
  date: todayIso(),
  startTime: "",
  endTime: "",
  purpose: "",
  notes: "",
};

const bookingPurposes = [
  "Client meeting",
  "Team meeting",
  "Interview",
  "Workshop",
  "Presentation",
  "Focus work",
  "Other",
];

export function CombinedBookingsPage() {
  const { data: bookings = [], isLoading } = useBookings();
  const { data: rooms = [], isLoading: roomsLoading } = useRooms();
  const create = useCreateBooking();
  const cancel = useCancelBooking();
  const [activeTab, setActiveTab] = useState<"Upcoming" | "History">("Upcoming");
  const [bookingOpen, setBookingOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [cancelId, setCancelId] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [isScrolling, setIsScrolling] = useState(false);
  const form = useForm<BookingForm>({ resolver: zodResolver(bookingSchema), defaultValues: initialValues });

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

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

  const upcoming = bookings
    .filter((booking) => ["pending", "confirmed"].includes(booking.status) && new Date(booking.end_at).getTime() > now)
    .sort((left, right) => new Date(left.start_at).getTime() - new Date(right.start_at).getTime());
  const history = bookings
    .filter((booking) => !["pending", "confirmed"].includes(booking.status) || new Date(booking.end_at).getTime() <= now)
    .sort((left, right) => new Date(right.start_at).getTime() - new Date(left.start_at).getTime());
  const visible = activeTab === "Upcoming" ? upcoming : history;
  const selectedRoom = rooms.find((room) => room.id === form.watch("roomId"));
  const bookingColumns = [
    {
      accessorKey: "room_id",
      header: "Room",
      cell: ({ row }: { row: { original: Booking } }) => <div className="booking-table-room"><span><strong>{row.original.room?.name ?? "Meeting room"}</strong><small>{row.original.room?.floor ?? "Workspace"}</small></span></div>,
    },
    {
      accessorKey: "start_at",
      header: "Date",
      cell: ({ row }: { row: { original: Booking } }) => {
        return <span className="booking-table-date-cell"><span className="booking-table-date">{formatDate(row.original.start_at)}</span></span>;
      },
    },
    {
      accessorKey: "end_at",
      header: "Time",
      cell: ({ row }: { row: { original: Booking } }) => <span className="booking-table-time-cell"><span className="booking-table-time">{formatTimeRange(row.original.start_at, row.original.end_at)}</span><small className="booking-table-duration">{formatDuration(row.original.start_at, row.original.end_at)}</small></span>,
    },
    {
      accessorKey: "purpose",
      header: "Purpose",
      cell: ({ row }: { row: { original: Booking } }) => <span className="booking-table-purpose" title={row.original.purpose}>{row.original.purpose}</span>,
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }: { row: { original: Booking } }) => <StatusBadge status={displayBookingStatus(row.original, now)} solid />,
    },
    {
      id: "actions",
      header: "Action",
      cell: ({ row }: { row: { original: Booking } }) => activeTab === "Upcoming" ? <div className="booking-table-actions"><TableActionMenu ariaLabel={`Actions for ${row.original.room?.name ?? "booking"}`} items={[{ label: "Cancel booking", icon: <X size={15} />, destructive: true, onSelect: () => setCancelId(row.original.id) }]} /></div> : <span className="booking-table-history-action">—</span>,
    },
  ];

  const openBooking = () => {
    form.reset(initialValues);
    setBookingOpen(true);
  };

  const closeBooking = () => {
    if (create.isPending) return;
    setBookingOpen(false);
    form.reset(initialValues);
  };

  const submit = form.handleSubmit(async (value) => {
    const room = rooms.find((item) => item.id === value.roomId);
    if (!room || !isBookingRangeAvailable(room, bookings, value.date, value.startTime, value.endTime)) {
      toast.error("That room is not available for the selected date and time.");
      return;
    }

    const clientRequestId = crypto.randomUUID();
    const booking: Booking = {
      id: clientRequestId,
      client_request_id: clientRequestId,
      room_id: value.roomId,
      user_id: "",
      start_at: new Date(`${value.date}T${value.startTime}:00`).toISOString(),
      end_at: new Date(`${value.date}T${value.endTime}:00`).toISOString(),
      purpose: value.purpose,
      notes: value.notes || null,
      status: "confirmed",
      room,
    };

    try {
      await create.mutateAsync(booking);
      toast.success("Room booked successfully");
      closeBooking();
    } catch (error) {
      reportClientError("combined-booking-create", error);
      toast.error(getUserError(error, "We could not book the room. Please try again."));
    }
  });

  const confirmCancel = async () => {
    if (!cancelId) return;
    try {
      await cancel.mutateAsync(cancelId);
      setCancelId(null);
      toast.success("Booking cancelled");
    } catch (error) {
      reportClientError("combined-booking-cancel", error);
      toast.error(getUserError(error, "We could not cancel the booking. Please try again."));
    }
  };

  return (
    <div className="booking-page">
      <PageHeader
        title="My bookings"
      />
      <Button className={`booking-page-book-button${isScrolling ? " is-scrolling" : ""}`} style={{ position: "fixed", inset: "auto 24px 24px auto", zIndex: 100 }} onClick={openBooking} aria-label="Book a room" disabled={roomsLoading || !rooms.length} leftIcon={<Plus size={18} strokeWidth={2.5} />}><span className="sr-only">Book a room</span></Button>

      {isLoading ? (
        <BookingsTableSkeleton />
      ) : (
        <>
          <div className="booking-table-tabs" role="group" aria-label="Booking view">
            {(["Upcoming", "History"] as const).map((tab) => <button key={tab} type="button" onClick={() => setActiveTab(tab)} className={activeTab === tab ? "is-active" : ""}>{tab} ({tab === "Upcoming" ? upcoming.length : history.length})</button>)}
          </div>
          <DataTable
            columns={bookingColumns}
            data={visible}
            className={`booking-data-table ${activeTab === "History" ? "booking-history-table" : "booking-upcoming-table"}`}
            pageSize={20}
            emptyMessage={activeTab === "Upcoming" ? "No upcoming bookings" : "No booking history"}
            emptySubtitle={activeTab === "Upcoming" ? "Book a room to see your upcoming reservations here." : "Completed and cancelled reservations will appear here."}
            onRowClick={setSelectedBooking}
          />
          <BookingMobileList
            bookings={visible}
            activeTab={activeTab}
            now={now}
            emptyMessage={activeTab === "Upcoming" ? "No upcoming bookings" : "No booking history"}
            emptySubtitle={activeTab === "Upcoming" ? "Book a room to see your upcoming reservations here." : "Completed and cancelled reservations will appear here."}
            onCancel={setCancelId}
            onOpen={setSelectedBooking}
          />
        </>
      )}

      <Modal open={Boolean(selectedBooking)} title="Booking details" onClose={() => setSelectedBooking(null)} size="md" className="glass-modal booking-modal booking-detail-modal" hideHeader>
        {selectedBooking ? <BookingDetails booking={selectedBooking} now={now} onCancel={() => { setCancelId(selectedBooking.id); setSelectedBooking(null); }} /> : null}
      </Modal>

      <Modal open={bookingOpen} title="Book a room" onClose={closeBooking} size="lg" className="glass-modal booking-modal">
        <form onSubmit={submit} className="booking-modal-fields space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <BookingSelectField
              label="Room"
              value={form.watch("roomId")}
              placeholder="Select a room"
              options={rooms.map((room) => ({
                value: room.id,
                searchText: `${room.name} ${room.floor} ${room.capacity}`,
                label: <span className="booking-room-option"><strong>{room.name}</strong><small>{room.capacity} People</small></span>,
              }))}
              error={form.formState.errors.roomId?.message}
              onChange={(value) => {
                form.setValue("roomId", value, { shouldDirty: true, shouldValidate: true });
                form.setValue("date", todayIso(), { shouldDirty: true, shouldValidate: true });
                form.setValue("startTime", "", { shouldDirty: true, shouldValidate: true });
                form.setValue("endTime", "", { shouldDirty: true, shouldValidate: true });
              }}
            />
            <BookingSelectField
              label="Purpose"
              value={form.watch("purpose")}
              placeholder="Select a purpose"
              options={bookingPurposes.map((purpose) => ({ value: purpose, label: purpose }))}
              error={form.formState.errors.purpose?.message}
              onChange={(value) => form.setValue("purpose", value, { shouldDirty: true, shouldValidate: true })}
            />
          </div>
          {selectedRoom ? <BookingAvailabilityCard
            room={selectedRoom}
            bookings={bookings}
            date={form.watch("date")}
            minDate={todayIso()}
            startTime={form.watch("startTime")}
            endTime={form.watch("endTime")}
            error={form.formState.errors.date?.message || form.formState.errors.startTime?.message || form.formState.errors.endTime?.message}
            onDateChange={(value) => form.setValue("date", value, { shouldDirty: true, shouldValidate: true })}
            onStartTimeChange={(value) => {
              form.setValue("startTime", value, { shouldDirty: true, shouldValidate: true });
              const currentEnd = form.getValues("endTime");
              if (currentEnd && currentEnd <= value) form.setValue("endTime", "", { shouldDirty: true, shouldValidate: true });
            }}
            onEndTimeChange={(value) => form.setValue("endTime", value, { shouldDirty: true, shouldValidate: true })}
          /> : <div className="booking-room-empty-state">Select a room to view available dates and times.</div>}
          <label className="booking-field"><span className="booking-field-label">Remarks (optional)</span><textarea className="booking-textarea" placeholder="Add setup, access, or guest notes" {...form.register("notes")} /></label>
          {!roomsLoading && !rooms.length && <p className="rounded-2xl bg-amber/10 px-4 py-3 text-sm font-semibold text-amber">No rooms are currently available for booking.</p>}
          <div className="booking-modal-actions flex justify-end gap-3 pt-2"><Button type="submit" className="booking-submit-button" disabled={create.isPending || !rooms.length}>{create.isPending ? "Booking…" : "Book"}</Button></div>
        </form>
      </Modal>

      <Modal open={Boolean(cancelId)} title="Cancel booking" onClose={() => setCancelId(null)} size="sm">
        <p className="text-sm leading-6 text-muted">Are you sure you want to cancel this reservation? The room will become available to other members.</p>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end"><Button type="button" variant="secondary" onClick={() => setCancelId(null)}>Keep booking</Button><Button type="button" variant="danger" onClick={confirmCancel} disabled={cancel.isPending}>{cancel.isPending ? "Cancelling…" : "Cancel booking"}</Button></div>
      </Modal>
    </div>
  );
}

function BookingMobileList({
  bookings,
  activeTab,
  now,
  emptyMessage,
  emptySubtitle,
  onCancel,
  onOpen,
}: {
  bookings: Booking[];
  activeTab: "Upcoming" | "History";
  now: number;
  emptyMessage: string;
  emptySubtitle: string;
  onCancel: (id: string) => void;
  onOpen: (booking: Booking) => void;
}) {
  return (
    <div className="booking-mobile-list">
      {bookings.length ? bookings.map((booking, index) => {
        return (
          <article key={booking.id} className="booking-mobile-card data-row-clickable" style={{ animationDelay: `${index * 160}ms` }} onClick={(event) => { if (!(event.target as Element).closest("button")) onOpen(booking); }} onKeyDown={(event) => { if (event.key === "Enter") onOpen(booking); }} tabIndex={0}>
            <div className="booking-mobile-card-topline">
              <div className="booking-mobile-room">
                <strong>{booking.room?.name ?? "Meeting room"}</strong>
                <small>{booking.room?.floor ?? "Workspace"}</small>
              </div>
              <StatusBadge status={displayBookingStatus(booking, now)} solid />
            </div>

            <div className="booking-mobile-datetime">
              <div className="booking-mobile-detail">
                <span className="booking-mobile-label">Date</span>
                <strong>{formatDate(booking.start_at)}</strong>
              </div>
              <div className="booking-mobile-detail">
                <span className="booking-mobile-label">Time</span>
                <strong>{formatTimeRange(booking.start_at, booking.end_at)}</strong>
              </div>
            </div>

            <div className="booking-mobile-meta">
              <span className="booking-mobile-duration">{formatDuration(booking.start_at, booking.end_at)}</span>
              <span className="booking-mobile-purpose">{booking.purpose}</span>
            </div>

            {activeTab === "Upcoming" && (
              <div className="booking-mobile-action">
                <TableActionMenu
                  ariaLabel={`Actions for ${booking.room?.name ?? "booking"}`}
                  items={[{ label: "View booking", onSelect: () => onOpen(booking) }, { label: "Cancel booking", icon: <X size={15} />, destructive: true, onSelect: () => onCancel(booking.id) }]}
                />
              </div>
            )}
          </article>
        );
      }) : (
        <div className="booking-mobile-empty">
          <img src="/empty-state-illustration.png" alt="" />
          <strong>{emptyMessage}</strong>
          <span>{emptySubtitle}</span>
        </div>
      )}
    </div>
  );
}

function formatTime(value: string) {
  return new Date(value).toLocaleTimeString("en-PK", { hour: "2-digit", minute: "2-digit", hour12: true });
}

function formatTimeRange(start: string, end: string) {
  return `${formatTime(start)} to ${formatTime(end)}`;
}

function formatDuration(start: string, end: string) {
  const totalMinutes = Math.max(1, Math.round((new Date(end).getTime() - new Date(start).getTime()) / 60_000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const hourLabel = hours === 1 ? "1 hour" : `${hours} hours`;
  if (!hours) return `${minutes} mins`;
  if (!minutes) return hourLabel;
  return `${hourLabel} ${minutes} mins`;
}

function displayBookingStatus(booking: Booking, now: number) {
  if (booking.status === "confirmed" && new Date(booking.end_at).getTime() <= now) return "completed";
  if (booking.status === "pending") return "confirmed";
  return booking.status;
}

function roomImage(roomName?: string) {
  return roomName?.toLowerCase().includes("huddle") ? "/huddle-room.jpg" : "/meeting-room.jpg";
}

function BookingDetails({ booking, now, onCancel }: { booking: Booking; now: number; onCancel: () => void }) {
  return <div className="booking-detail-content">
    <div className="booking-detail-image"><img src={roomImage(booking.room?.name)} alt={`${booking.room?.name ?? "Meeting room"} workspace`} /></div>
    <div className="booking-detail-heading"><div><h3>{booking.room?.name ?? "Meeting room"}</h3><p>{booking.room?.floor ?? "Workspace"} · {booking.room?.capacity ?? "—"} people</p></div><StatusBadge status={displayBookingStatus(booking, now)} solid /></div>
    <div className="booking-detail-list">
      <div><span>Date</span><strong>{formatDate(booking.start_at)}</strong></div>
      <div><span>Time</span><strong>{formatTimeRange(booking.start_at, booking.end_at)}</strong></div>
      <div><span>Duration</span><strong>{formatDuration(booking.start_at, booking.end_at)}</strong></div>
      <div><span>Purpose</span><strong>{booking.purpose}</strong></div>
    </div>
    {booking.notes ? <div className="booking-detail-notes"><span>Notes</span><p>{booking.notes}</p></div> : null}
    {booking.status === "confirmed" && new Date(booking.end_at).getTime() > now ? <Button variant="danger" className="booking-detail-cancel" onClick={onCancel}>Cancel booking</Button> : null}
  </div>;
}
