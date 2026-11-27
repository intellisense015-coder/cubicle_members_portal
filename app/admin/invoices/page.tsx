import { redirect } from "next/navigation";

export default function AdminInvoicesRemoved() {
  redirect("/admin/dashboard");
}
