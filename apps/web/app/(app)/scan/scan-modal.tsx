"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";

import { ScannerPanel } from "./scanner-panel";

export default function ScanModal({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  // Into <body>, so the frosted sidebar it's opened from can't become its containing box.
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="scanner-title"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[rgba(31,38,34,.45)] p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <ScannerPanel onClose={onClose} />
    </div>,
    document.body,
  );
}
