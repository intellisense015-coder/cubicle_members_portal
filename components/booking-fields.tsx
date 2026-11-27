"use client";

import {
  useEffect,
  useLayoutEffect,
  useCallback,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import {
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
} from "lucide-react";
import type { Booking, Room } from "@/lib/types";
import WheelPicker, { type WheelColumn } from "@/components/ui/wheel-picker";

type BookingOption = { value: string; label: ReactNode; disabled?: boolean; searchText?: string };

type BookingFieldProps = {
  label: string;
  error?: string;
};

type BookingSelectFieldProps = BookingFieldProps & {
  value: string;
  options: BookingOption[];
  placeholder: string;
  onChange: (value: string) => void;
  searchable?: boolean;
  disabled?: boolean;
};

type BookingPickerProps = BookingFieldProps & {
  value: string;
  min?: string;
  onChange: (value: string) => void;
  disabled?: boolean;
};

type Position = { top: number; left: number; width: number };

function positionMenu(trigger: HTMLButtonElement, menu: HTMLDivElement | null, fallbackHeight: number): Position {
  const rect = trigger.getBoundingClientRect();
  const menuHeight = menu?.getBoundingClientRect().height || fallbackHeight;
  const menuWidth = menu?.getBoundingClientRect().width || rect.width;
  const opensAbove = rect.bottom + menuHeight + 8 > window.innerHeight && rect.top - menuHeight - 8 >= 16;

  return {
    top: opensAbove ? rect.top - menuHeight - 8 : rect.bottom + 8,
    left: Math.max(16, Math.min(rect.left, window.innerWidth - menuWidth - 16)),
    width: rect.width,
  };
}

export function FieldHint({ error }: { error?: string }) {
  return <span className={error ? "booking-field-hint" : "booking-field-hint booking-field-hint-empty"}>{error || " "}</span>;
}

export function BookingSelectField({
  label,
  value,
  options,
  placeholder,
  onChange,
  error,
  searchable = true,
  disabled,
}: BookingSelectFieldProps) {
  const [open, setOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [position, setPosition] = useState<Position>({ top: 0, left: 0, width: 0 });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const selected = options.find((option) => option.value === value);
  const filteredOptions = searchable && searchTerm.trim()
    ? options.filter((option) => (option.searchText ?? (typeof option.label === "string" ? option.label : "")).toLowerCase().includes(searchTerm.trim().toLowerCase()))
    : options;

  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return;
    setPosition(positionMenu(triggerRef.current, menuRef.current, Math.min(280, filteredOptions.length * 44 + 64)));
  }, [filteredOptions.length]);

  useLayoutEffect(() => {
    if (open) updatePosition();
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return undefined;
    const closeOnOutside = (event: MouseEvent) => {
      if (!triggerRef.current?.contains(event.target as Node) && !menuRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("mousedown", closeOnOutside);
    window.addEventListener("keydown", closeOnEscape);
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("mousedown", closeOnOutside);
      window.removeEventListener("keydown", closeOnEscape);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open, updatePosition]);

  const menu = open && typeof document !== "undefined"
    ? createPortal(
        <div ref={menuRef} className="booking-control-menu" style={position} role="listbox" aria-label={label}>
          {searchable ? (
            <input
              className="booking-control-search"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search..."
              aria-label={`Search ${label}`}
            />
          ) : null}
          {filteredOptions.length ? filteredOptions.map((option) => {
            const isSelected = option.value === value;
            return (
              <button
                key={option.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                disabled={option.disabled}
                className={`booking-control-option${isSelected ? " is-selected" : ""}`}
                onClick={() => {
                  onChange(option.value);
                  setOpen(false);
                  setSearchTerm("");
                }}
              >
                <span>{option.label}</span>
                <span className="booking-control-check">{isSelected ? <Check size={14} /> : null}</span>
              </button>
            );
          }) : <span className="booking-control-empty">No matches found</span>}
        </div>,
        document.body,
      )
    : null;

  return (
    <label className="booking-field">
      <span className="booking-field-label">{label}</span>
      <button
        ref={triggerRef}
        type="button"
        className={`booking-select-trigger${error ? " has-error" : ""}`}
        onClick={() => {
          setOpen((current) => !current);
          requestAnimationFrame(updatePosition);
        }}
        aria-expanded={open}
        aria-haspopup="listbox"
        disabled={disabled}
      >
        <span className={selected ? "" : "booking-placeholder"}>{selected?.label || placeholder}</span>
        <ChevronDown size={16} className={open ? "booking-chevron is-open" : "booking-chevron"} />
      </button>
      {menu}
      <FieldHint error={error} />
    </label>
  );
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function toDateValue(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function parseDateValue(value?: string) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatDateValue(value?: string) {
  const date = parseDateValue(value);
  return date ? date.toLocaleDateString("en-GB") : "dd/mm/yyyy";
}

export function BookingDateField({ label, value, min, onChange, error, disabled }: BookingPickerProps) {
  const [open, setOpen] = useState(false);
  const selectedDate = parseDateValue(value);
  const minimumDate = parseDateValue(min);
  const [viewMonth, setViewMonth] = useState(() => {
    const initial = selectedDate || minimumDate || new Date();
    return new Date(initial.getFullYear(), initial.getMonth(), 1);
  });
  const [position, setPosition] = useState<Position>({ top: 0, left: 0, width: 0 });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return;
    setPosition(positionMenu(triggerRef.current, menuRef.current, 340));
  }, []);

  useLayoutEffect(() => {
    if (open) updatePosition();
  }, [open, viewMonth, updatePosition]);

  useEffect(() => {
    const nextDate = parseDateValue(value);
    if (nextDate) setViewMonth(new Date(nextDate.getFullYear(), nextDate.getMonth(), 1));
  }, [value]);

  useEffect(() => {
    if (!open) return undefined;
    const closeOnOutside = (event: MouseEvent) => {
      if (!triggerRef.current?.contains(event.target as Node) && !menuRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("mousedown", closeOnOutside);
    window.addEventListener("keydown", closeOnEscape);
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("mousedown", closeOnOutside);
      window.removeEventListener("keydown", closeOnEscape);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open, updatePosition]);

  const year = viewMonth.getFullYear();
  const month = viewMonth.getMonth();
  const firstDayOffset = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const days = Array.from({ length: firstDayOffset + daysInMonth }, (_, index) => index < firstDayOffset ? null : index - firstDayOffset + 1);
  const monthLabel = viewMonth.toLocaleDateString("en-GB", { month: "long", year: "numeric" });

  const menu = open && typeof document !== "undefined"
    ? createPortal(
        <div ref={menuRef} className="booking-control-menu booking-date-menu" style={position} role="dialog" aria-label={label}>
          <div className="booking-picker-header">
            <button type="button" onClick={() => setViewMonth(new Date(year, month - 1, 1))} aria-label="Previous month"><ChevronLeft size={15} /></button>
            <strong>{monthLabel}</strong>
            <button type="button" onClick={() => setViewMonth(new Date(year, month + 1, 1))} aria-label="Next month"><ChevronRight size={15} /></button>
          </div>
          <div className="booking-date-weekdays">{["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((day) => <span key={day}>{day}</span>)}</div>
          <div className="booking-date-grid">
            {days.map((day, index) => {
              if (!day) return <span key={`empty-${index}`} />;
              const nextDate = new Date(year, month, day);
              const nextValue = toDateValue(nextDate);
              const isSelected = selectedDate && nextValue === toDateValue(selectedDate);
              const isDisabled = Boolean(min && nextValue < min);
              return <button key={nextValue} type="button" className={isSelected ? "is-selected" : ""} disabled={isDisabled} onClick={() => { onChange(nextValue); setOpen(false); }}>{day}</button>;
            })}
          </div>
        </div>,
        document.body,
      )
    : null;

  return (
    <label className="booking-field">
      <span className="booking-field-label">{label}</span>
      <button ref={triggerRef} type="button" className={`booking-picker-trigger${error ? " has-error" : ""}`} onClick={() => { setOpen((current) => !current); requestAnimationFrame(updatePosition); }} aria-expanded={open} aria-haspopup="dialog" disabled={disabled}>
        <span className={value ? "" : "booking-placeholder"}>{formatDateValue(value)}</span><CalendarDays size={16} />
      </button>
      {menu}
      <FieldHint error={error} />
    </label>
  );
}

function formatTimeValue(value?: string) {
  if (!value || !/^\d{2}:\d{2}$/.test(value)) return "--:-- --";
  const [hours, minutes] = value.split(":").map(Number);
  return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true });
}

export function BookingTimeField({ label, value, min, onChange, error, disabled }: BookingPickerProps) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<Position>({ top: 0, left: 0, width: 0 });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const options = Array.from({ length: 96 }, (_, index) => `${pad(Math.floor(index / 4))}:${pad((index % 4) * 15)}`);
  if (value && !options.includes(value)) options.push(value);
  if (min && !options.includes(min)) options.push(min);
  options.sort();

  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return;
    setPosition(positionMenu(triggerRef.current, menuRef.current, 256));
  }, []);

  useLayoutEffect(() => {
    if (open) updatePosition();
  }, [open, options.length, updatePosition]);

  useEffect(() => {
    if (!open) return undefined;
    const closeOnOutside = (event: MouseEvent) => {
      if (!triggerRef.current?.contains(event.target as Node) && !menuRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("mousedown", closeOnOutside);
    window.addEventListener("keydown", closeOnEscape);
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("mousedown", closeOnOutside);
      window.removeEventListener("keydown", closeOnEscape);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open, updatePosition]);

  const menu = open && typeof document !== "undefined"
    ? createPortal(
        <div ref={menuRef} className="booking-control-menu booking-time-menu" style={position} role="listbox" aria-label={label}>
          {options.map((option) => {
            const isSelected = value === option;
            const isDisabled = Boolean(min && option < min);
            return <button key={option} type="button" role="option" aria-selected={isSelected} className={`booking-control-option${isSelected ? " is-selected" : ""}`} disabled={isDisabled} onClick={() => { onChange(option); setOpen(false); }}>{formatTimeValue(option)}<span className="booking-control-check">{isSelected ? <Check size={14} /> : null}</span></button>;
          })}
        </div>,
        document.body,
      )
    : null;

  return (
    <label className="booking-field">
      <span className="booking-field-label">{label}</span>
      <button ref={triggerRef} type="button" className={`booking-picker-trigger${error ? " has-error" : ""}`} onClick={() => { setOpen((current) => !current); requestAnimationFrame(updatePosition); }} aria-expanded={open} aria-haspopup="listbox" disabled={disabled}>
        <span className={value ? "" : "booking-placeholder"}>{formatTimeValue(value)}</span><Clock3 size={16} />
      </button>
      {menu}
      <FieldHint error={error} />
    </label>
  );
}

type BookingTimeWheelFieldProps = BookingFieldProps & {
  value: string;
  options: string[];
  onChange: (value: string) => void;
  disabled?: boolean;
};

function wheelParts(value: string) {
  const [hours, minutes] = value.split(":").map(Number);
  const hour = hours % 12 || 12;
  return { hour: String(hour), minute: pad(minutes), period: hours >= 12 ? "pm" : "am" };
}

function timeFromWheelValue(value: Record<string, string>) {
  const hour = Number(value.hour) % 12;
  const minute = Number(value.minute);
  const hours = value.period === "pm" ? hour + 12 : hour;
  return `${pad(hours)}:${pad(minute)}`;
}

function nearestTimeOption(value: string, options: string[]) {
  if (!options.length) return "";
  if (options.includes(value)) return value;
  const target = timeToMinutes(value);
  return options.reduce((closest, option) => Math.abs(timeToMinutes(option) - target) < Math.abs(timeToMinutes(closest) - target) ? option : closest, options[0]);
}

function wheelColumns(options: string[]): WheelColumn[] {
  const hours = Array.from(new Set(options.map((option) => wheelParts(option).hour))).sort((a, b) => Number(a) - Number(b));
  const minutes = Array.from(new Set(options.map((option) => wheelParts(option).minute))).sort();
  const periods = Array.from(new Set(options.map((option) => wheelParts(option).period)));
  return [
    { id: "hour", label: "Hours", options: hours.map((option) => ({ value: option, label: option })), className: "w-16" },
    { id: "minute", label: "Minutes", options: minutes.map((option) => ({ value: option, label: option })), className: "w-16" },
    { id: "period", label: "AM or PM", options: periods.map((option) => ({ value: option, label: option.toUpperCase() })), className: "w-16" },
  ];
}

export function BookingTimeWheelField({ label, value, options, onChange, error, disabled }: BookingTimeWheelFieldProps) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<Position>({ top: 0, left: 0, width: 0 });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const columns = wheelColumns(options);
  const fallbackValue = options[0] || "09:00";
  const selectedValue = value || fallbackValue;
  const selectedParts = wheelParts(selectedValue);

  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return;
    setPosition(positionMenu(triggerRef.current, menuRef.current, 180));
  }, []);

  useLayoutEffect(() => {
    if (open) updatePosition();
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return undefined;
    const closeOnOutside = (event: MouseEvent) => {
      if (!triggerRef.current?.contains(event.target as Node) && !menuRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("mousedown", closeOnOutside);
    window.addEventListener("keydown", closeOnEscape);
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("mousedown", closeOnOutside);
      window.removeEventListener("keydown", closeOnEscape);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open, updatePosition]);

  const menu = open && options.length && typeof document !== "undefined"
    ? createPortal(
        <div ref={menuRef} className="booking-control-menu booking-wheel-menu" style={position} role="dialog" aria-label={label}>
          <WheelPicker
            columns={columns}
            value={selectedParts}
            label={`${label} picker`}
            className="booking-wheel-picker"
            onValueChange={(next) => onChange(nearestTimeOption(timeFromWheelValue(next), options))}
          />
        </div>,
        document.body,
      )
    : null;

  return (
    <label className="booking-field">
      <span className="booking-field-label">{label}</span>
      <button ref={triggerRef} type="button" className={`booking-picker-trigger booking-wheel-trigger${error ? " has-error" : ""}`} onClick={() => { setOpen((current) => !current); requestAnimationFrame(updatePosition); }} aria-expanded={open} aria-haspopup="dialog" disabled={disabled || !options.length}>
        <span className={value ? "" : "booking-placeholder"}>{value ? formatTimeValue(value) : "Select time"}</span><Clock3 size={16} />
      </button>
      {menu}
      <FieldHint error={error} />
    </label>
  );
}

type BookingAvailabilityCardProps = {
  room: Room;
  bookings: Booking[];
  date: string;
  minDate: string;
  startTime: string;
  endTime: string;
  error?: string;
  onDateChange: (value: string) => void;
  onStartTimeChange: (value: string) => void;
  onEndTimeChange: (value: string) => void;
};

const activeBookingStatuses = new Set(["pending", "confirmed"]);

function timeToMinutes(value: string) {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

function minutesToTime(value: number) {
  return `${pad(Math.floor(value / 60))}:${pad(value % 60)}`;
}

function addMinutes(value: string, minutes: number) {
  return minutesToTime(timeToMinutes(value) + minutes);
}

function overlapsBooking(bookings: Booking[], roomId: string, date: string, startTime: string, endTime: string) {
  const start = new Date(`${date}T${startTime}:00`).getTime();
  const end = new Date(`${date}T${endTime}:00`).getTime();
  return bookings.some((booking) => {
    if (booking.room_id !== roomId || !activeBookingStatuses.has(booking.status)) return false;
    const bookingStart = new Date(booking.start_at).getTime();
    const bookingEnd = new Date(booking.end_at).getTime();
    return start < bookingEnd && end > bookingStart;
  });
}

export function isBookingRangeAvailable(room: Room, bookings: Booking[], date: string, startTime: string, endTime: string) {
  if (!date || !startTime || !endTime || endTime <= startTime) return false;
  const start = timeToMinutes(startTime);
  const end = timeToMinutes(endTime);
  return start >= timeToMinutes(room.open_time)
    && end <= timeToMinutes(room.close_time)
    && end - start <= room.max_duration_minutes
    && !overlapsBooking(bookings, room.id, date, startTime, endTime);
}

function availableStartTimes(room: Room, bookings: Booking[], date: string, duration: number) {
  const open = timeToMinutes(room.open_time);
  const close = timeToMinutes(room.close_time);
  const options: string[] = [];
  for (let start = open; start + duration <= close; start += 15) {
    const startTime = minutesToTime(start);
    const endTime = minutesToTime(start + duration);
    if (!overlapsBooking(bookings, room.id, date, startTime, endTime)) options.push(startTime);
  }
  return options;
}

function availableTimeOptions(room: Room, bookings: Booking[], date: string, kind: "start" | "end", startTime?: string) {
  const open = timeToMinutes(room.open_time);
  const close = timeToMinutes(room.close_time);
  const options: string[] = [];
  const start = kind === "end" && startTime ? timeToMinutes(startTime) + 15 : open;
  const end = kind === "end" && startTime ? Math.min(close, timeToMinutes(startTime) + room.max_duration_minutes) : close - 15;

  for (let minutes = start; minutes <= end; minutes += 1) {
    const option = minutesToTime(minutes);
    if (kind === "start" ? !overlapsBooking(bookings, room.id, date, option, minutesToTime(minutes + 15)) : isBookingRangeAvailable(room, bookings, date, startTime || "", option)) options.push(option);
  }
  return options;
}

function monthDateValue(year: number, month: number, day: number) {
  return toDateValue(new Date(year, month, day));
}

export function BookingAvailabilityCard({
  room,
  bookings,
  date,
  minDate,
  startTime,
  endTime,
  error,
  onDateChange,
  onStartTimeChange,
  onEndTimeChange,
}: BookingAvailabilityCardProps) {
  const initialDate = parseDateValue(date) || parseDateValue(minDate) || new Date();
  const [viewMonth, setViewMonth] = useState(() => new Date(initialDate.getFullYear(), initialDate.getMonth(), 1));
  const year = viewMonth.getFullYear();
  const month = viewMonth.getMonth();
  const firstDayOffset = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const days = Array.from({ length: firstDayOffset + daysInMonth }, (_, index) => index < firstDayOffset ? null : index - firstDayOffset + 1);
  const monthLabel = viewMonth.toLocaleDateString("en-PK", { month: "long", year: "numeric" });
  const maxDate = toDateValue(new Date(new Date(`${minDate}T00:00:00`).getTime() + 1000 * 60 * 60 * 24 * 90));

  const chooseDate = (nextDate: string) => {
    onDateChange(nextDate);
  };

  return (
    <section className="booking-availability-card" aria-label={`${room.name} availability`}>
      <div className="booking-availability-layout">
        <div className="booking-calendar-panel">
          <div className="booking-time-input-row">
            <BookingTimeWheelField
              label="Start Time"
              value={startTime}
              options={availableTimeOptions(room, bookings, date, "start")}
              error={error?.includes("start") ? error : undefined}
              onChange={onStartTimeChange}
            />
            <BookingTimeWheelField
              label="End Time"
              value={endTime}
              options={availableTimeOptions(room, bookings, date, "end", startTime)}
              error={error?.includes("end") ? error : undefined}
              onChange={onEndTimeChange}
              disabled={!startTime}
            />
          </div>
          <div className="booking-picker-header">
            <strong>{monthLabel}</strong>
            <div className="booking-calendar-actions">
              <button type="button" onClick={() => setViewMonth(new Date(year, month - 1, 1))} aria-label="Previous month"><ChevronLeft size={15} /></button>
              <button type="button" onClick={() => setViewMonth(new Date(year, month + 1, 1))} aria-label="Next month"><ChevronRight size={15} /></button>
            </div>
          </div>
          <div className="booking-date-weekdays">{["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((day) => <span key={day}>{day}</span>)}</div>
          <div className="booking-date-grid">
            {days.map((day, index) => {
              if (!day) return <span key={`empty-${index}`} />;
              const nextValue = monthDateValue(year, month, day);
              const nextSlots = availableStartTimes(room, bookings, nextValue, 15);
              const disabled = nextValue < minDate || nextValue > maxDate || !nextSlots.length;
              return (
                <button
                  key={nextValue}
                  type="button"
                  className={`${nextValue === date ? "is-selected" : ""}${disabled ? " is-unavailable" : ""}`}
                  disabled={disabled}
                  onClick={() => chooseDate(nextValue)}
                  aria-label={`${nextValue}${disabled ? " unavailable" : " available"}`}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </div>

      </div>

      {error ? <p className="booking-availability-error">{error}</p> : null}
    </section>
  );
}
