"use client";

import { useEffect, useState } from "react";
import { Save } from "lucide-react";
import { toast } from "sonner";
import { useSchedule, useUpdateSchedule } from "@/lib/queries";
import { todayIso } from "@/lib/utils";
import { scheduleSchema } from "@/lib/validations";
import { Button, Card, EmptyState, Field, PageHeader, SolidCard } from "@/components/ui";
import type { WorkingSchedule } from "@/lib/types";

const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export function MemberSchedulePage() {
  const { data } = useSchedule();
  const update = useUpdateSchedule();
  const [editing, setEditing] = useState(false);
  const [arrival, setArrival] = useState("09:00");
  const [leaving, setLeaving] = useState("18:00");
  const [effectiveFrom, setEffectiveFrom] = useState(todayIso());
  const [activeDays, setActiveDays] = useState<number[]>([]);

  useEffect(() => { if (data) { setArrival(data.arrival_time); setLeaving(data.departure_time); setEffectiveFrom(data.effective_from ?? todayIso()); setActiveDays(data.active_weekdays); } }, [data]);
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = scheduleSchema.safeParse({ arrivalTime: arrival, departureTime: leaving, effectiveFrom, activeWeekdays: activeDays });
    if (!parsed.success) { toast.error(parsed.error.issues[0]?.message ?? "Check your schedule details"); return; }
    const value: WorkingSchedule = { id: data?.id ?? `schedule-${Date.now()}`, user_id: data?.user_id ?? "member-ahmed", arrival_time: arrival, departure_time: leaving, effective_from: effectiveFrom, active_weekdays: activeDays };
    await update.mutateAsync(value); setEditing(false); toast.success("Schedule preferences saved");
  };

  return <div><PageHeader title="My schedule" description="Save the weekly rhythm you prefer for arriving and leaving The Cubicle." action={data && !editing ? <Button variant="secondary" onClick={() => setEditing(true)}>Edit preferences</Button> : undefined} />{!data && !editing ? <Card><EmptyState title="No schedule saved" body="Set your preferred arrival window and active weekdays to get started." action={<Button onClick={() => setEditing(true)}>Set preferences</Button>} /></Card> : <div className="grid gap-6 lg:grid-cols-[1.1fr_.9fr]"><Card><h2 className="display text-[24px] font-bold text-ink">Weekly preferences</h2><p className="mt-1 text-sm text-muted">Your saved preferences appear here immediately after saving.</p>{editing ? <form onSubmit={save} className="mt-6 space-y-5"><div className="grid gap-4 sm:grid-cols-2"><Field label="Arrival time" type="time" value={arrival} onChange={(event) => setArrival(event.target.value)} /><Field label="Leaving time" type="time" value={leaving} onChange={(event) => setLeaving(event.target.value)} /></div><Field label="Schedule starts" type="date" value={effectiveFrom} onChange={(event) => setEffectiveFrom(event.target.value)} /><div><p className="mb-3 text-sm font-semibold text-ink">Active weekdays</p><div className="grid gap-2 sm:grid-cols-4">{days.map((day, index) => <label key={day} className="flex cursor-pointer items-center gap-2 rounded-2xl border border-line bg-white px-3 py-3 text-sm font-semibold text-muted"><input type="checkbox" checked={activeDays.includes(index + 1)} onChange={() => setActiveDays((current) => current.includes(index + 1) ? current.filter((item) => item !== index + 1) : [...current, index + 1])} className="h-4 w-4 accent-forest" />{day}</label>)}</div></div><div className="flex gap-3"><Button disabled={update.isPending}><Save size={16} className="mr-2" />{update.isPending ? "Saving…" : "Save preferences"}</Button><Button type="button" variant="secondary" onClick={() => setEditing(false)}>Cancel</Button></div></form> : <div className="mt-6 grid gap-4 sm:grid-cols-2"><SolidCard className="bg-sage-pale"><p className="text-sm text-muted">Arrival time</p><p className="mt-2 text-2xl font-bold text-ink">{data?.arrival_time}</p></SolidCard><SolidCard className="bg-sage-pale"><p className="text-sm text-muted">Leaving time</p><p className="mt-2 text-2xl font-bold text-ink">{data?.departure_time}</p></SolidCard><SolidCard><p className="text-sm text-muted">Schedule starts</p><p className="mt-2 font-bold text-ink">{data?.effective_from ?? "Not set"}</p></SolidCard><SolidCard><p className="text-sm text-muted">Active weekdays</p><p className="mt-2 font-bold text-ink">{data?.active_weekdays.map((day) => days[day - 1]).join(", ")}</p></SolidCard></div>}</Card><Card><h2 className="display text-[24px] font-bold text-ink">Saved summary</h2><p className="mt-1 text-sm text-muted">Last updated preferences from your member account.</p>{data ? <div className="mt-6 rounded-[22px] bg-sage-pale p-5"><p className="text-3xl font-bold text-ink">{data.arrival_time} – {data.departure_time}</p><p className="mt-2 text-sm leading-6 text-muted">Applies from {data.effective_from ?? "today"} on {data.active_weekdays.length} selected days.</p></div> : <EmptyState title="Nothing saved yet" body="Your schedule summary will appear after you save preferences." />}</Card></div>}</div>;
}
