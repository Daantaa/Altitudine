"use client";
import { useEffect } from "react";
// Keep native keyboard and focus behavior with Romanian validation prompts.
export function Validation() {
  useEffect(() => {
    function reset(e: Event) {
      const el = e.target;
      if (
        el instanceof HTMLInputElement ||
        el instanceof HTMLSelectElement ||
        el instanceof HTMLTextAreaElement
      )
        el.setCustomValidity("");
    }
    function invalid(e: Event) {
      const el = e.target;
      if (
        el instanceof HTMLInputElement ||
        el instanceof HTMLSelectElement ||
        el instanceof HTMLTextAreaElement
      ) {
        reset(e);
        if (!el.validity.valid)
          el.setCustomValidity(
            el.validity.valueMissing
              ? "Completați acest câmp."
              : el.type === "email"
                ? "Introduceți o adresă de e-mail validă."
                : "Verificați valoarea introdusă.",
          );
      }
    }
    document.addEventListener("invalid", invalid, true);
    document.addEventListener("input", reset, true);
    return () => {
      document.removeEventListener("invalid", invalid, true);
      document.removeEventListener("input", reset, true);
    };
  }, []);
  return null;
}
