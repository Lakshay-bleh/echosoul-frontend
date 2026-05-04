/**
 * Legacy /crisis URL — crisis content now lives under Resources → Crisis tab.
 */
import { redirect } from "next/navigation";

export default function CrisisPage() {
  redirect("/resources?tab=crisis");
}
