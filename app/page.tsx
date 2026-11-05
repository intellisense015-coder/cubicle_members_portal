import { redirect } from "next/navigation";
import { cookies } from "next/headers";

export default async function Home() {
  const cookieStore = await cookies();
  if (cookieStore.get("cubicle-demo-session")?.value === "1") redirect("/dashboard");
  redirect("/login");
}
