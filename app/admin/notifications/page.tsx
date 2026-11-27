import { redirect } from "next/navigation";

export default function AdminNotificationsRemoved() {
  redirect("/admin/dashboard");
}
