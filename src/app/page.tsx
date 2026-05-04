/**
 * Canonical entry: App Router requires a `page` at `/`. `redirect()` is reliable across dev,
 * production, and Turbopack; `next.config` redirects alone can 404 on `/` in some setups.
 */
import { redirect } from "next/navigation";

export default function HomePage() {
  redirect("/dashboard");
}
