import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";
export const metadata = { title: "Join your team" };

export default async function RegisterJoinPage() {
  redirect("/register");
}
