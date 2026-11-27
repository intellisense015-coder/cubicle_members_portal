"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { useProfile } from "@/lib/queries";
import { Card, Field } from "@/components/ui";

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
  const [name, setName] = useState("Member");
  const [phone, setPhone] = useState("");

  useEffect(() => {
    if (!profile) return;
    setName(profile.full_name);
    setPhone(profile.phone ?? "");
  }, [profile]);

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
          <p className="text-xs leading-tight text-muted">{profile?.email ?? "—"}</p>
        </div>
      </div>

      <div className="space-y-8">
        <section>
          <h2 className="display mb-4 text-xl font-extrabold text-ink">Personal information</h2>
          <Card className={infoCardClass}>
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field className={profileInputClassName} label="Full name" value={name} disabled />
                <Field className={profileInputClassName} label="Email address" value={profile?.email ?? "—"} disabled />
                <Field className={profileInputClassName} label="Phone number" value={phone} disabled />
              </div>
              <p className="text-xs leading-5 text-muted">These details are managed by the workspace team. Contact the team if anything needs to be corrected.</p>
            </div>
          </Card>
        </section>

        <section>
          <h2 className="display mb-4 text-xl font-extrabold text-ink">Membership details</h2>
          <Card className={infoCardClass}>
            <SettingRow label="Membership type" value="Private office" />
            <SettingRow label="Office or workspace" value={profile?.office_label ?? "—"} />
            <SettingRow label="Member since" value="January 2026" />
            <SettingRow label="Membership status" value={<span className="inline-flex items-center gap-2 text-forest"><Check size={15} />Active</span>} />
          </Card>
        </section>

      </div>

      <p className="mt-8 text-xs text-muted">Your account details are only visible to you and the workspace team.</p>
    </div>
  );
}
