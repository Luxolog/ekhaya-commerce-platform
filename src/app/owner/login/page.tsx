import { redirect } from "next/navigation";

export default function OwnerLoginPage() {
  redirect("/account/?role=owner");
}
