"use client";

import { useState } from "react";
import { BugReportDialog } from "@/components/bug-report-dialog";

export function BugReportFab() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-5 right-5 z-30 rounded-full border border-white/15 bg-slate-900/90 px-4 py-2.5 text-xs font-medium text-slate-200 shadow-lg backdrop-blur-sm transition hover:border-rose-400/40 hover:text-rose-100"
        aria-label="Report a bug"
      >
        Bug?
      </button>
      <BugReportDialog open={open} onClose={() => setOpen(false)} />
    </>
  );
}
