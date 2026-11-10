"use client";

import { useEffect, useState } from "react";
import { Check, Save } from "lucide-react";
import { toast } from "@/lib/toast";
import { useProfile, useUpdateProfile } from "@/lib/queries";
import { Button, Card, Field } from "@/components/ui";

function initials(value: string) {
  return value.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();
}

function SettingRow({ label, value, children }: { label: string; value?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-xs font-medium text-forest/70 dark:text-white/65">{label}</p>
        {value && <p className="mt-1 text-sm font-semibold text-ink">{value}</p>}
      </div>
      {children}
    </div>
  );
}

const infoCardClass = "!bg-sage text-ink";
const profileInputClassName = "profile-input floating-input w-full min-h-11 rounded-xl border-0 bg-transparent px-3.5 py-3 text-sm text-ink placeholder:text-muted/70";

export function MemberProfilePage() {
  const { data: profile } = useProfile();
  const update = useUpdateProfile();
  const [name, setName] = useState("Ahmed Khan");
  const [phone, setPhone] = useState("+92 300 1234567");

  useEffect(() => {
    if (!profile) return;
    setName(profile.full_name);
    setPhone(profile.phone ?? "");
  }, [profile]);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (name.trim().length < 2) {
      toast.error("Enter your full name");
      return;
    }
    try {
      await update.mutateAsync({
        id: profile?.id ?? "member-ahmed",
        full_name: name.trim(),
        phone: phone.trim() || null,
        company_name: profile?.company_name ?? null,
        avatar_url: profile?.avatar_url ?? null,
      });
      toast.success("Profile settings updated");
    } catch {
      toast.error("We could not save your profile");
    }
  };

  const hasChanges = name !== (profile?.full_name ?? "Ahmed Khan")
    || phone !== (profile?.phone ?? "");

  return (
    <div className="mx-0 w-full max-w-6xl">
      <div className="mb-8">
        <h1 className="display text-[32px] font-extrabold leading-tight text-ink sm:text-[40px]">Profile settings</h1>
      </div>

      <div className="mb-8 flex items-center gap-3">
        <span className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-2xl bg-sage-pale text-sm font-extrabold text-forest">
          {profile?.avatar_url ? <img src={profile.avatar_url} alt="" className="h-full w-full object-cover" /> : initials(name)}
        </span>
        <div className="-space-y-0.5">
          <p className="text-sm font-bold leading-tight text-ink">{name}</p>
          <p className="text-xs leading-tight text-muted">{profile?.email ?? "ahmed@thecubicle.pk"}</p>
        </div>
      </div>

      <div className="space-y-8">
        <section>
          <h2 className="display mb-4 text-xl font-extrabold text-ink">Personal information</h2>
          <Card className={infoCardClass}>
            <form className="space-y-5" onSubmit={save}>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field className={profileInputClassName} label="Full name" value={name} onChange={(event) => setName(event.target.value)} />
                <Field className={profileInputClassName} label="Email address" value={profile?.email ?? "ahmed@thecubicle.pk"} disabled />
                <Field className={profileInputClassName} label="Phone number" value={phone} onChange={(event) => setPhone(event.target.value)} />
              </div>
              {hasChanges && <div className="flex justify-end"><Button type="submit" disabled={update.isPending}><Save size={16} className="mr-2" />{update.isPending ? "Saving…" : "Save Changes"}</Button></div>}
            </form>
          </Card>
        </section>

        <section>
          <h2 className="display mb-4 text-xl font-extrabold text-ink">Membership details</h2>
          <Card className={infoCardClass}>
            <SettingRow label="Membership type" value="Private office" />
            <SettingRow label="Office or workspace" value={profile?.office_label ?? "Office 7 · 7-person"} />
            <SettingRow label="Member since" value="January 2026" />
            <SettingRow label="Membership status" value={<span className="inline-flex items-center gap-2 text-forest"><Check size={15} />Active</span>} />
          </Card>
        </section>

      </div>

      <p className="mt-8 text-xs text-muted">Your account details are only visible to you and the workspace team.</p>
    </div>
  );
}
