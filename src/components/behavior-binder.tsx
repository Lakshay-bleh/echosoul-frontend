/**
 * Mounts once per session (in app shell). Boots the singleton behavior tracker
 * and re-attaches on route change so route_change events fire properly.
 */
"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { behavior } from "@/lib/behavior";

export function BehaviorBinder() {
  const pathname = usePathname();
  useEffect(() => {
    const t = behavior();
    t.bind();
    return () => {
      void t.flush();
    };
  }, []);
  useEffect(() => {
    behavior().push({
      eventType: "route_change",
      target: pathname,
      path: pathname,
    });
  }, [pathname]);
  return null;
}
