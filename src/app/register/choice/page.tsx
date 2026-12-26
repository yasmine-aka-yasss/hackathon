import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";
export const metadata = { title: "Registration" };

export default async function RegisterChoicePage() {
  redirect("/register");
}
