import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";
export const metadata = { title: "Create your team" };

export default async function RegisterCreatePage() {
  redirect("/register");
}
