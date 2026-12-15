"use client";
import { useState } from "react";
import { Menu, X } from "lucide-react";
export default function MenuToggle({
  children,
}: {
  children: React.ReactNode;
}) {
  const [open, set] = useState(false);
  return (
    <div
      className="mobile"
      onKeyDown={(e) => {
        if (e.key === "Escape") set(false);
      }}
    >
      <button
        aria-label="Meniu"
        aria-expanded={open}
        onClick={() => set(!open)}
      >
        {open ? <X /> : <Menu />}
      </button>
      {open && <nav onClick={() => set(false)}>{children}</nav>}
    </div>
  );
}
